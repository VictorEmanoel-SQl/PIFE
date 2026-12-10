const express = require("express");
const fs = require("fs");
const path = require("path");
const router = express.Router();

const db = require("./node_connectionBD");
const { upload } = require("./upload");
const { salvarImagem, removerImagem, pastaLocal } = require("./cloudinary");
const { exigirLogin, exigirOrganizador, exigirAdmin } = require("./auth");
const { cacheEventos } = require("./utils/cache");
const { clausulaBusca, PAGINACAO } = require("./utils/consultas");
const { autenticar, gerarHash } = require("./services/autenticacao");

function queryWithTimeout(sql, params, timeoutMs = 5000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error("Timeout na consulta ao banco de dados")),
      timeoutMs,
    );
    db.query(sql, params, (err, results) => {
      clearTimeout(timer);
      if (err) return reject(err);
      resolve(results);
    });
  });
}

function enviarErro(res, status, mensagem, erro = null) {
  if (erro) console.error(mensagem, erro);
  return res.status(status).json({ success: false, message: mensagem });
}

function exigirParticipante(req, res, next) {
  if (!req.session || !req.session.usuario) {
    return res
      .status(401)
      .json({ success: false, message: "Você precisa estar logado." });
  }
  if (req.session.usuario.tipo !== "participante") {
    return res.status(403).json({
      success: false,
      message: "Acesso permitido apenas para participantes.",
    });
  }
  return next();
}

const TIPOS_EVENTO = ["Minicurso", "Palestra", "Reunião"];

// Inscrições: participantes e administradores podem se inscrever em qualquer evento.
function exigirInscricao(req, res, next) {
  if (!req.session || !req.session.usuario) {
    return res.status(401).json({
      success: false,
      message: "Você precisa estar logado.",
    });
  }
  const tipo = req.session.usuario.tipo;
  if (!["participante", "organizador", "admin"].includes(tipo)) {
    return res.status(403).json({
      success: false,
      message:
        "Acesso permitido apenas para participantes, organizadores e administradores.",
    });
  }
  return next();
}

function flagAtividades(valor) {
  return valor === true || valor === 1 || valor === "1" || valor === "true"
    ? 1
    : 0;
}

// Impede criar um evento que já terminou (a edição de eventos antigos continua
// permitida — o sistema apenas passa a saber que ele já ocorreu).
function eventoNoPassado(dataEvento) {
  if (!dataEvento) return false;
  const hoje = new Date().toLocaleDateString("sv-SE");
  return String(dataEvento).slice(0, 10) < hoje;
}

// Intervalo de duração de um evento/atividade, já tratando eventos que
// terminam depois da meia-noite.
function parteData(valor) {
  // mysql2 pode devolver Date (DATETIME/TIMESTAMP) ou string (DATE).
  if (valor instanceof Date) {
    return `${valor.getFullYear()}-${String(valor.getMonth() + 1).padStart(2, "0")}-${String(valor.getDate()).padStart(2, "0")}`;
  }
  return String(valor || "").slice(0, 10);
}

function parteHora(valor, padrao) {
  if (valor instanceof Date) {
    return `${String(valor.getHours()).padStart(2, "0")}:${String(valor.getMinutes()).padStart(2, "0")}`;
  }
  return String(valor || "").slice(0, 5) || padrao;
}

function intervaloHorario(data, inicio, fim) {
  const dia = parteData(data);
  if (!dia) return null;
  const horaInicio = parteHora(inicio, "00:00");
  const horaFim = parteHora(fim, "23:59");
  let inicioDate = new Date(`${dia}T${horaInicio}:00`);
  let fimDate = new Date(`${dia}T${horaFim}:00`);
  if (Number.isNaN(inicioDate.getTime()) || Number.isNaN(fimDate.getTime())) {
    return null;
  }
  if (fimDate <= inicioDate) fimDate.setDate(fimDate.getDate() + 1);
  return { inicio: inicioDate, fim: fimDate };
}

// Eventos antigos podem ter o caminho da imagem gravado de outro jeito.
// Se o arquivo existir em web/uploads, devolvemos sempre /uploads/<arquivo>.
function imagemEventoParaResposta(valor) {
  if (!valor) return null;
  const texto = String(valor).trim();
  if (!texto) return null;
  if (/^(https?:)?\/\//i.test(texto) || texto.startsWith("data:")) return texto;

  const nomeArquivo = path.basename(texto);
  if (!nomeArquivo || nomeArquivo === "." || nomeArquivo === "/") return texto;

  const candidatos = [
    path.join(pastaLocal, nomeArquivo),
    path.join(pastaLocal, "eventos", nomeArquivo),
  ];
  const encontrado = candidatos.find((caminho) => fs.existsSync(caminho));
  return encontrado
    ? `/uploads/${path.relative(pastaLocal, encontrado).split(path.sep).join("/")}`
    : null;
}

router.post("/cadastrar-participante", async (req, res) => {
  const { nome, email, senha, matricula, data_nascimento } = req.body;
  if (!nome || !email || !senha || !matricula || !data_nascimento) {
    return res
      .status(400)
      .json({ success: false, message: "Preencha todos os campos" });
  }
  try {
    const hash = await gerarHash(senha);
    db.query(
      "INSERT INTO participante (nome, email, senha, matricula, data_nascimento) VALUES (?, ?, ?, ?, ?)",
      [nome, email, hash, matricula, data_nascimento],
      (err) => {
        if (err) {
          console.error(err);
          if (err.code === "ER_DUP_ENTRY") {
            const campo = err.sqlMessage || "";
            if (campo.includes("matricula")) {
              return res.status(409).json({
                success: false,
                message: "Esta matrícula já está registada.",
              });
            }
            if (campo.includes("email")) {
              return res.status(409).json({
                success: false,
                message: "Este email já está registado.",
              });
            }
          }
          return res.status(500).json({
            success: false,
            message: "Erro na base de dados ao registar.",
          });
        }
        return res.status(201).json({
          success: true,
          message: "Cadastro de participante realizado com sucesso!",
        });
      },
    );
  } catch (error) {
    return enviarErro(res, 500, "Erro interno no servidor", error);
  }
});

router.post("/cadastrar-organizador", async (req, res) => {
  const { nome, email, senha, matricula, data_nascimento } = req.body;
  if (!nome || !email || !senha || !matricula || !data_nascimento) {
    return res
      .status(400)
      .json({ success: false, message: "Preencha todos os campos" });
  }
  try {
    const hash = await gerarHash(senha);
    db.query(
      `INSERT INTO administrador
        (nome, email, senha, matricula, data_nascimento, nivel, adm)
       VALUES (?, ?, ?, ?, ?, 'organizador', 0)`,
      [nome, email, hash, matricula, data_nascimento],
      (err) => {
        if (err) {
          console.error(err);
          if (err.code === "ER_DUP_ENTRY") {
            const campo = err.sqlMessage || "";
            if (campo.includes("matricula")) {
              return res.status(409).json({
                success: false,
                message: "Esta matrícula SIAPE já está registada.",
              });
            }
            if (campo.includes("email")) {
              return res.status(409).json({
                success: false,
                message: "Este email já está registado.",
              });
            }
          }
          return res.status(500).json({
            success: false,
            message: "Erro na base de dados ao registar.",
          });
        }
        return res.status(201).json({
          success: true,
          message: "Cadastro de organizador realizado com sucesso!",
        });
      },
    );
  } catch (error) {
    return enviarErro(res, 500, "Erro interno no servidor", error);
  }
});

router.post("/login", async (req, res) => {
  const { matricula, senha } = req.body;
  if (!matricula || !senha) {
    return res
      .status(400)
      .json({ success: false, message: "Preencha todos os campos" });
  }
  try {
    const usuario = await autenticar(matricula, senha);
    req.session.usuario = {
      matricula: usuario.matricula,
      tipo: usuario.tipo,
      nome: usuario.nome,
      foto_perfil: usuario.fotoPerfil,
    };
    return res.json({
      success: true,
      tipo: usuario.tipo,
      matricula: usuario.matricula,
      redirectTo: usuario.redirectTo,
    });
  } catch (error) {
    if (error && error.expor) {
      return enviarErro(res, error.status, error.message);
    }
    return enviarErro(
      res,
      503,
      "Serviço de login temporariamente indisponível",
      error,
    );
  }
});

router.post("/logout", (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res
        .status(500)
        .json({ success: false, message: "Erro ao encerrar sessão." });
    }
    res.clearCookie("connect.sid");
    return res.json({ success: true, message: "Sessão encerrada." });
  });
});

router.post(
  "/alterar-foto",
  exigirLogin,
  upload.single("foto"),
  async (req, res) => {
    const matricula = req.session.usuario.matricula;

    if (!req.file) {
      return res
        .status(400)
        .json({ success: false, message: "Selecione uma imagem." });
    }
    if (!matricula) {
      await removerImagem(null, req.file);
      return res.status(400).json({
        success: false,
        message: "Usuário não identificado. Faça login novamente.",
      });
    }

    try {
      const novaFoto = await salvarImagem(req.file, "perfis");
      const tabelas = ["participante", "administrador"];
      for (const tabela of tabelas) {
        const resultado = await queryWithTimeout(
          `UPDATE ${tabela} SET foto_perfil = ? WHERE matricula = ?`,
          [novaFoto, matricula],
        );
        if (resultado.affectedRows > 0) {
          req.session.usuario.foto_perfil = novaFoto;
          return res.json({
            success: true,
            message: "Foto de perfil atualizada com sucesso!",
            foto_perfil: novaFoto,
          });
        }
      }
      await removerImagem(novaFoto, req.file);
      return res
        .status(404)
        .json({ success: false, message: "Usuário não encontrado." });
    } catch (erro) {
      await removerImagem(null, req.file);
      return enviarErro(res, 500, "Erro ao atualizar foto.", erro);
    }
  },
);

router.get("/perfil", exigirLogin, async (req, res) => {
  const { matricula, tipo } = req.session.usuario;
  const tabela =
    tipo === "organizador" || tipo === "admin"
      ? "administrador"
      : "participante";
  try {
    const results = await queryWithTimeout(
      `SELECT matricula, nome, email, foto_perfil FROM ${tabela} WHERE matricula = ?`,
      [matricula],
    );
    if (!results.length) {
      return res
        .status(404)
        .json({ success: false, message: "Usuário não encontrado." });
    }
    const user = results[0];
    const foto = user.foto_perfil || req.session.usuario.foto_perfil || null;
    return res.json({
      success: true,
      usuario: {
        matricula: user.matricula,
        nome: user.nome,
        email: user.email,
        tipo,
        fotoPerfil: foto,
        foto_perfil: foto,
        fotoPerfilUrl: foto,
      },
    });
  } catch (error) {
    return enviarErro(res, 500, "Erro ao carregar o perfil", error);
  }
});

router.post(
  "/eventos",
  exigirOrganizador,
  upload.single("imagem"),
  async (req, res) => {
    const {
      titulo,
      palestrante: palestranteBody,
      categoria,
      tipo_evento,
      data_evento,
      hora_inicio,
      hora_fim,
      local_eventos,
      numero_vagas,
      com_atividades,
    } = req.body;

    const palestrante = palestranteBody || categoria;
    const comAtividades = flagAtividades(com_atividades);

    if (!TIPOS_EVENTO.includes(tipo_evento)) {
      if (req.file) await removerImagem(null, req.file);
      return res.status(400).json({
        success: false,
        message: "Escolha um tipo de evento: Minicurso, Palestra ou Reunião.",
      });
    }

    if (!req.file) {
      return res
        .status(400)
        .json({ success: false, message: "Envie a imagem do evento." });
    }

    const campos = [
      titulo,
      palestrante,
      tipo_evento,
      data_evento,
      hora_inicio,
      hora_fim,
      local_eventos,
      numero_vagas,
    ];
    const vagas = Number(numero_vagas);

    if (
      campos.some((valor) => !String(valor ?? "").trim()) ||
      !Number.isInteger(vagas) ||
      vagas < 1
    ) {
      await removerImagem(null, req.file);
      return res.status(400).json({
        success: false,
        message:
          "Preencha todos os campos e informe vagas como inteiro positivo.",
      });
    }

    if (eventoNoPassado(data_evento)) {
      await removerImagem(null, req.file);
      return res.status(400).json({
        success: false,
        message: "A data informada já passou. Escolha uma data futura.",
      });
    }

    try {
      const imagem_evento = await salvarImagem(req.file, "eventos");
      const usuario = req.session.usuario;
      const organizador = usuario.nome || "";

      if (usuario.tipo !== "admin") {
        const resultado = await queryWithTimeout(
          `INSERT INTO solicitacoes_evento (
           titulo, imagem_evento, palestrante, organizador, tipo_evento,
           data_evento, hora_inicio, hora_fim,
           local_eventos, numero_vagas, com_atividades,
           solicitante_matricula, solicitante_nome
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            titulo,
            imagem_evento,
            palestrante,
            organizador,
            tipo_evento,
            data_evento,
            hora_inicio,
            hora_fim,
            local_eventos,
            vagas,
            comAtividades,
            usuario.matricula,
            usuario.nome || "",
          ],
        );
        return res.status(201).json({
          success: true,
          solicitacao: true,
          id: resultado.insertId,
          message: "Solicitação enviada ao administrador para avaliação.",
        });
      }

      const resultado = await queryWithTimeout(
        `INSERT INTO eventos (
         titulo, imagem_evento, palestrante, organizador, tipo_evento,
         data_evento, hora_inicio, hora_fim,
         local_eventos, numero_vagas, com_atividades,
         criado_por_matricula, criado_por_nome
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          titulo,
          imagem_evento,
          palestrante,
          organizador,
          tipo_evento,
          data_evento,
          hora_inicio,
          hora_fim,
          local_eventos,
          vagas,
          comAtividades,
          usuario.matricula,
          usuario.nome || "",
        ],
      );

      cacheEventos.invalidarPrefixo("eventos:");
      return res.status(201).json({
        success: true,
        message: "Evento cadastrado com sucesso!",
        id: resultado.insertId,
        imagem_evento,
        com_atividades: comAtividades,
      });
    } catch (erro) {
      await removerImagem(null, req.file);
      return enviarErro(res, 500, "Erro ao salvar o evento no banco.", erro);
    }
  },
);

router.get("/eventos/:id", exigirLogin, async (req, res) => {
  try {
    const linhas = await queryWithTimeout(
      `SELECT id, titulo, imagem_evento, palestrante, organizador, tipo_evento,
              data_evento, hora_inicio, hora_fim,
              local_eventos, numero_vagas, com_atividades,
              criado_por_matricula, criado_por_nome, criado_em
       FROM eventos WHERE id = ? LIMIT 1`,
      [req.params.id],
    );
    if (!linhas.length) {
      return res
        .status(404)
        .json({ success: false, message: "Evento não encontrado." });
    }
    return res.json({
      success: true,
      evento: {
        ...linhas[0],
        imagem_evento: imagemEventoParaResposta(linhas[0].imagem_evento),
      },
    });
  } catch (erro) {
    return enviarErro(res, 500, "Erro ao buscar o evento", erro);
  }
});

router.put(
  "/eventos/:id",
  exigirOrganizador,
  upload.single("imagem"),
  async (req, res) => {
    const {
      titulo,
      palestrante: palestranteBody,
      categoria,
      tipo_evento,
      data_evento,
      hora_inicio,
      hora_fim,
      local_eventos,
      numero_vagas,
      com_atividades,
    } = req.body;

    const palestrante = palestranteBody || categoria;
    const comAtividades = flagAtividades(com_atividades);

    if (!TIPOS_EVENTO.includes(tipo_evento)) {
      if (req.file) await removerImagem(null, req.file);
      return res.status(400).json({
        success: false,
        message: "Escolha um tipo de evento: Minicurso, Palestra ou Reunião.",
      });
    }
    const vagas = Number(numero_vagas);

    const campos = [
      titulo,
      palestrante,
      tipo_evento,
      data_evento,
      hora_inicio,
      hora_fim,
      local_eventos,
      numero_vagas,
    ];
    if (
      campos.some((valor) => !String(valor ?? "").trim()) ||
      !Number.isInteger(vagas) ||
      vagas < 1
    ) {
      await removerImagem(null, req.file);
      return res.status(400).json({
        success: false,
        message:
          "Preencha todos os campos e informe vagas como inteiro positivo.",
      });
    }

    try {
      const linhas = await queryWithTimeout(
        "SELECT * FROM eventos WHERE id = ? LIMIT 1",
        [req.params.id],
      );
      if (!linhas.length) {
        await removerImagem(null, req.file);
        return res
          .status(404)
          .json({ success: false, message: "Evento não encontrado." });
      }

      const evento = linhas[0];
      const usuario = req.session.usuario;
      const organizador = usuario.nome || "";
      if (
        usuario.tipo !== "admin" &&
        (!evento.criado_por_matricula ||
          evento.criado_por_matricula !== usuario.matricula)
      ) {
        await removerImagem(null, req.file);
        return res.status(403).json({
          success: false,
          message: "Você não tem permissão para editar este evento.",
        });
      }

      let imagemFinal = evento.imagem_evento;
      if (req.file) {
        imagemFinal = await salvarImagem(req.file, "eventos");
      }

      await queryWithTimeout(
        `UPDATE eventos SET
         titulo = ?, imagem_evento = ?, palestrante = ?, organizador = ?, tipo_evento = ?,
         data_evento = ?, hora_inicio = ?, hora_fim = ?,
         local_eventos = ?, numero_vagas = ?, com_atividades = ?
       WHERE id = ?`,
        [
          titulo,
          imagemFinal,
          palestrante,
          organizador,
          tipo_evento,
          data_evento,
          hora_inicio,
          hora_fim,
          local_eventos,
          vagas,
          comAtividades,
          req.params.id,
        ],
      );

      if (req.file && evento.imagem_evento) {
        await removerImagem(evento.imagem_evento);
      }
      if (!comAtividades) {
        await queryWithTimeout("DELETE FROM atividades WHERE evento_id = ?", [
          req.params.id,
        ]);
      }

      cacheEventos.invalidarPrefixo("eventos:");
      return res.json({
        success: true,
        message: "Evento atualizado com sucesso!",
        id: Number(req.params.id),
        imagem_evento: imagemFinal,
        com_atividades: comAtividades,
      });
    } catch (erro) {
      await removerImagem(null, req.file);
      return enviarErro(res, 500, "Erro ao atualizar o evento", erro);
    }
  },
);

router.get("/solicitacoes-evento", exigirAdmin, async (req, res) => {
  try {
    const status = String(req.query.status || "pendente");
    const permitidos = ["pendente", "aprovada", "rejeitada", "todos"];
    const filtro = permitidos.includes(status) ? status : "pendente";
    const sql =
      filtro === "todos"
        ? "SELECT * FROM solicitacoes_evento ORDER BY criado_em DESC"
        : "SELECT * FROM solicitacoes_evento WHERE status = ? ORDER BY criado_em DESC";
    const linhas = await queryWithTimeout(
      sql,
      filtro === "todos" ? [] : [filtro],
    );
    return res.json({ success: true, solicitacoes: linhas });
  } catch (erro) {
    return enviarErro(res, 500, "Erro ao buscar solicitações", erro);
  }
});

router.post(
  "/solicitacoes-evento/:id/aprovar",
  exigirAdmin,
  async (req, res) => {
    try {
      const linhas = await queryWithTimeout(
        "SELECT * FROM solicitacoes_evento WHERE id = ? LIMIT 1",
        [req.params.id],
      );
      if (!linhas.length) {
        return res
          .status(404)
          .json({ success: false, message: "Solicitação não encontrada." });
      }
      const sol = linhas[0];
      if (sol.status !== "pendente") {
        return res.status(409).json({
          success: false,
          message: "Esta solicitação já foi avaliada.",
        });
      }

      const resultado = await queryWithTimeout(
        `INSERT INTO eventos (
         titulo, imagem_evento, palestrante, organizador, tipo_evento,
         data_evento, hora_inicio, hora_fim,
         local_eventos, numero_vagas, com_atividades,
         criado_por_matricula, criado_por_nome
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          sol.titulo,
          sol.imagem_evento,
          sol.palestrante,
          sol.organizador,
          sol.tipo_evento,
          sol.data_evento,
          sol.hora_inicio,
          sol.hora_fim,
          sol.local_eventos,
          sol.numero_vagas,
          sol.com_atividades || 0,
          sol.solicitante_matricula,
          sol.solicitante_nome || "",
        ],
      );

      await queryWithTimeout(
        `UPDATE solicitacoes_evento
       SET status = 'aprovada', avaliador_matricula = ?, avaliado_em = NOW()
       WHERE id = ?`,
        [req.session.usuario.matricula, req.params.id],
      );

      cacheEventos.invalidarPrefixo("eventos:");
      return res.status(201).json({
        success: true,
        id: resultado.insertId,
        message: "Solicitação aprovada. Evento criado com sucesso!",
      });
    } catch (erro) {
      return enviarErro(res, 500, "Erro ao aprovar a solicitação", erro);
    }
  },
);

router.post(
  "/solicitacoes-evento/:id/rejeitar",
  exigirAdmin,
  async (req, res) => {
    try {
      const linhas = await queryWithTimeout(
        "SELECT id, status, imagem_evento FROM solicitacoes_evento WHERE id = ? LIMIT 1",
        [req.params.id],
      );
      if (!linhas.length) {
        return res
          .status(404)
          .json({ success: false, message: "Solicitação não encontrada." });
      }
      if (linhas[0].status !== "pendente") {
        return res.status(409).json({
          success: false,
          message: "Esta solicitação já foi avaliada.",
        });
      }
      await removerImagem(linhas[0].imagem_evento);
      const justificativa = String(req.body.justificativa || "")
        .trim()
        .slice(0, 500);
      await queryWithTimeout(
        `UPDATE solicitacoes_evento
       SET status = 'rejeitada', justificativa = ?,
           avaliador_matricula = ?, avaliado_em = NOW()
       WHERE id = ?`,
        [justificativa, req.session.usuario.matricula, req.params.id],
      );
      return res.json({ success: true, message: "Solicitação rejeitada." });
    } catch (erro) {
      return enviarErro(res, 500, "Erro ao rejeitar a solicitação", erro);
    }
  },
);

router.post(
  "/atividades",
  exigirOrganizador,
  upload.none(),
  async (req, res) => {
    const {
      evento_id,
      titulo,
      palestrante,
      organizador,
      data_atividade,
      hora_inicio,
      hora_fim,
      local_atividade,
      numero_vagas,
    } = req.body;

    if (
      !evento_id ||
      !titulo ||
      !palestrante ||
      !organizador ||
      !data_atividade ||
      !hora_inicio ||
      !hora_fim ||
      !local_atividade ||
      !numero_vagas
    ) {
      return res.status(400).json({
        success: false,
        message: "Preencha todos os campos da atividade.",
      });
    }

    const vagas = Number(numero_vagas);
    if (!Number.isInteger(vagas) || vagas < 1) {
      return res.status(400).json({
        success: false,
        message: "Informe um número de vagas válido.",
      });
    }

    try {
      const evento = await queryWithTimeout(
        "SELECT com_atividades FROM eventos WHERE id = ? LIMIT 1",
        [evento_id],
      );
      if (!evento.length) {
        return res
          .status(404)
          .json({ success: false, message: "Evento não encontrado." });
      }
      if (!evento[0].com_atividades) {
        return res.status(400).json({
          success: false,
          message: "Este evento não possui atividades internas.",
        });
      }

      const resultado = await queryWithTimeout(
        `INSERT INTO atividades (
         evento_id, titulo, palestrante, organizador,
         data_atividade, hora_inicio, hora_fim,
         local_atividade, numero_vagas
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          evento_id,
          titulo,
          palestrante,
          organizador,
          data_atividade,
          hora_inicio,
          hora_fim,
          local_atividade,
          vagas,
        ],
      );
      return res.status(201).json({
        success: true,
        message: "Atividade cadastrada com sucesso!",
        id: resultado.insertId,
      });
    } catch (erro) {
      return enviarErro(res, 500, "Erro ao salvar a atividade no banco.", erro);
    }
  },
);

router.get("/eventos/:id/atividades", exigirLogin, async (req, res) => {
  try {
    const evento = await queryWithTimeout(
      "SELECT com_atividades FROM eventos WHERE id = ? LIMIT 1",
      [req.params.id],
    );
    if (!evento.length) {
      return res
        .status(404)
        .json({ success: false, message: "Evento não encontrado." });
    }
    if (!evento[0].com_atividades) {
      return res.json({ success: true, atividades: [] });
    }
    const linhas = await queryWithTimeout(
      `SELECT id, evento_id, titulo, palestrante, organizador, data_atividade,
              hora_inicio, hora_fim, local_atividade, numero_vagas
       FROM atividades
       WHERE evento_id = ?
       ORDER BY data_atividade, hora_inicio`,
      [req.params.id],
    );
    return res.json({ success: true, atividades: linhas });
  } catch (erro) {
    return enviarErro(res, 500, "Erro ao buscar atividades", erro);
  }
});

router.post("/inscricoes", exigirInscricao, async (req, res) => {
  const { evento_id, atividade_id } = req.body;
  if (!evento_id) {
    return res
      .status(400)
      .json({ success: false, message: "Informe o evento." });
  }
  const matricula = req.session.usuario.matricula;

  try {
    const evento = await queryWithTimeout(
      `SELECT id, data_evento, hora_inicio, hora_fim, criado_por_matricula
       FROM eventos WHERE id = ? LIMIT 1`,
      [evento_id],
    );
    if (!evento.length) {
      return res
        .status(404)
        .json({ success: false, message: "Evento não encontrado." });
    }

    // Organizador/admin podem se inscrever em eventos de outros, mas não nos seus.
    const matriculaLogada = String(req.session.usuario.matricula || "").trim();
    const criadorEvento = String(evento[0].criado_por_matricula || "").trim();
    if (
      (req.session.usuario.tipo === "organizador" ||
        req.session.usuario.tipo === "admin") &&
      matriculaLogada &&
      criadorEvento &&
      matriculaLogada === criadorEvento
    ) {
      return res.status(403).json({
        success: false,
        message: "Você não pode se inscrever em eventos que criou.",
      });
    }

    let atividadeId = null;
    let intervaloNovo = intervaloHorario(
      evento[0].data_evento,
      evento[0].hora_inicio,
      evento[0].hora_fim,
    );
    let nomeAlvo = "evento";

    if (atividade_id) {
      const atividade = await queryWithTimeout(
        `SELECT id, data_atividade, hora_inicio, hora_fim
         FROM atividades WHERE id = ? AND evento_id = ? LIMIT 1`,
        [atividade_id, evento_id],
      );
      if (!atividade.length) {
        return res.status(404).json({
          success: false,
          message: "Atividade não encontrada neste evento.",
        });
      }
      atividadeId = Number(atividade_id);
      intervaloNovo = intervaloHorario(
        atividade[0].data_atividade,
        atividade[0].hora_inicio,
        atividade[0].hora_fim,
      );
      nomeAlvo = "atividade";
    }

    if (!intervaloNovo) {
      return res
        .status(400)
        .json({ success: false, message: "Data ou horário inválidos." });
    }
    if (intervaloNovo.fim.getTime() < Date.now()) {
      return res.status(400).json({
        success: false,
        message: `Este ${nomeAlvo} já foi encerrado. Não é possível se inscrever.`,
      });
    }

    // Não permite duas inscrições em datas/horários que se sobrepõem.
    const inscricoes = await queryWithTimeout(
      `SELECT i.evento_id, i.atividade_id,
              e.data_evento, e.hora_inicio AS inicio_evento, e.hora_fim AS fim_evento,
              a.data_atividade, a.hora_inicio AS inicio_atividade, a.hora_fim AS fim_atividade
       FROM inscricao i
       JOIN eventos e ON e.id = i.evento_id
       LEFT JOIN atividades a ON a.id = i.atividade_id
       WHERE i.participante_matricula = ? AND i.status = 'inscrito'`,
      [matricula],
    );

    for (const inscricao of inscricoes) {
      // Inscrição no evento e em uma atividade desse mesmo evento é permitida:
      // a atividade acontece dentro do evento.
      const mesmoEvento = Number(inscricao.evento_id) === Number(evento_id);
      const umEventoUmaAtividade =
        (inscricao.atividade_id === null || inscricao.atividade_id === undefined) !==
        (atividadeId === null);
      if (mesmoEvento && umEventoUmaAtividade) continue;

      const intervaloExistente = inscricao.atividade_id
        ? intervaloHorario(
            inscricao.data_atividade,
            inscricao.inicio_atividade,
            inscricao.fim_atividade,
          )
        : intervaloHorario(
            inscricao.data_evento,
            inscricao.inicio_evento,
            inscricao.fim_evento,
          );
      if (
        intervaloExistente &&
        intervaloNovo.inicio < intervaloExistente.fim &&
        intervaloNovo.fim > intervaloExistente.inicio
      ) {
        return res.status(409).json({
          success: false,
          message:
            "Você já está inscrito em outro evento ou atividade neste mesmo horário. Escolha outro horário.",
        });
      }
    }

    await queryWithTimeout(
      `INSERT INTO inscricao
         (participante_matricula, evento_id, atividade_id, status)
       VALUES (?, ?, ?, 'inscrito')
       ON DUPLICATE KEY UPDATE status = 'inscrito'`,
      [matricula, Number(evento_id), atividadeId],
    );

    return res.status(201).json({
      success: true,
      inscrito: true,
      message: atividadeId
        ? "Inscrição na atividade realizada com sucesso!"
        : "Inscrição realizada com sucesso!",
    });
  } catch (erro) {
    return enviarErro(res, 500, "Erro ao realizar inscrição", erro);
  }
});

router.delete("/inscricoes", exigirInscricao, async (req, res) => {
  const { evento_id, atividade_id } = req.body;
  if (!evento_id) {
    return res
      .status(400)
      .json({ success: false, message: "Informe o evento." });
  }
  const matricula = req.session.usuario.matricula;
  try {
    if (atividade_id) {
      await queryWithTimeout(
        `UPDATE inscricao SET status = 'cancelado'
         WHERE participante_matricula = ? AND evento_id = ? AND atividade_id = ?`,
        [matricula, Number(evento_id), Number(atividade_id)],
      );
    } else {
      await queryWithTimeout(
        `UPDATE inscricao SET status = 'cancelado'
         WHERE participante_matricula = ? AND evento_id = ? AND atividade_id IS NULL`,
        [matricula, Number(evento_id)],
      );
    }
    return res.json({
      success: true,
      inscrito: false,
      message: "Inscrição cancelada com sucesso!",
    });
  } catch (erro) {
    return enviarErro(res, 500, "Erro ao cancelar inscrição", erro);
  }
});

router.get("/inscricoes/me", exigirInscricao, async (req, res) => {
  const matricula = req.session.usuario.matricula;
  try {
    const linhas = await queryWithTimeout(
      `SELECT evento_id, atividade_id, status, criado_em
       FROM inscricao
       WHERE participante_matricula = ? AND status = 'inscrito'
       ORDER BY criado_em DESC`,
      [matricula],
    );
    const inscricoes = linhas.map((linha) => ({
      evento_id: Number(linha.evento_id),
      atividade_id:
        linha.atividade_id === null || linha.atividade_id === undefined
          ? null
          : Number(linha.atividade_id),
      status: linha.status,
      criado_em: linha.criado_em,
    }));
    return res.json({ success: true, inscricoes });
  } catch (erro) {
    return enviarErro(res, 500, "Erro ao buscar suas inscrições", erro);
  }
});

// Inscritos reais do evento para a tela de validação de presença.
router.get("/eventos/:id/inscricoes", exigirOrganizador, async (req, res) => {
  try {
    if (req.session.usuario.tipo !== "admin") {
      const dono = await queryWithTimeout(
        "SELECT criado_por_matricula FROM eventos WHERE id = ? LIMIT 1",
        [req.params.id],
      );
      if (
        !dono.length ||
        String(dono[0].criado_por_matricula || "") !==
          String(req.session.usuario.matricula)
      ) {
        return res.status(403).json({
          success: false,
          message: "Você só pode validar presença dos eventos que criou.",
        });
      }
    }

    let linhas;
    try {
      linhas = await queryWithTimeout(
        `SELECT i.id, i.evento_id, i.atividade_id, i.status, i.criado_em, i.presenca,
                COALESCE(p.matricula, adm.matricula, i.participante_matricula) AS matricula,
                COALESCE(p.nome, adm.nome, i.participante_matricula) AS nome,
                COALESCE(p.email, adm.email, '') AS email
         FROM inscricao i
         LEFT JOIN participante p ON p.matricula = i.participante_matricula
         LEFT JOIN administrador adm ON adm.matricula = i.participante_matricula
         WHERE i.evento_id = ? AND i.status = 'inscrito'
         ORDER BY i.criado_em DESC`,
        [req.params.id],
      );
    } catch (erro) {
      // Bancos mais antigos podem não ter alguma coluna usada no JOIN.
      console.warn(
        "[inscricoes] consulta completa falhou, tentando consulta simplificada:",
        erro.message,
      );
      const inscricoes = await queryWithTimeout(
        `SELECT id, participante_matricula, evento_id, atividade_id, status, presenca
         FROM inscricao
         WHERE evento_id = ? AND status = 'inscrito'
         ORDER BY id DESC`,
        [req.params.id],
      );
      const matriculas = [
        ...new Set(inscricoes.map((item) => item.participante_matricula)),
      ];
      let usuarios = [];
      if (matriculas.length) {
        const marcadores = matriculas.map(() => "?").join(",");
        usuarios = await queryWithTimeout(
          `SELECT matricula, nome, email FROM participante
           WHERE matricula IN (${marcadores})
           UNION ALL
           SELECT matricula, nome, email FROM administrador
           WHERE matricula IN (${marcadores})`,
          [...matriculas, ...matriculas],
        );
      }
      const porMatricula = new Map(
        usuarios.map((usuario) => [String(usuario.matricula), usuario]),
      );
      linhas = inscricoes.map((item) => ({
        ...item,
        ...(porMatricula.get(String(item.participante_matricula)) || {
          nome: item.participante_matricula,
          email: "",
        }),
        criado_em: null,
        presenca: item.presenca || "pendente",
      }));
    }

    return res.json({
      success: true,
      participantes: linhas.map((linha) => ({
        id: Number(linha.id),
        evento_id: Number(linha.evento_id),
        atividade_id:
          linha.atividade_id === null || linha.atividade_id === undefined
            ? null
            : Number(linha.atividade_id),
        matricula: linha.matricula,
        nome: linha.nome,
        email: linha.email,
        status: linha.status,
        presenca: linha.presenca,
        criado_em: linha.criado_em,
      })),
    });
  } catch (erro) {
    console.error("Erro ao carregar inscrições do evento:", erro);
    return res.status(500).json({
      success: false,
      message: "Erro ao carregar inscrições do evento",
      detalhe: erro.message || String(erro),
      code: erro.code || null,
    });
  }
});

// ---------- Relatórios ----------
router.get("/relatorios/eventos", exigirOrganizador, async (req, res) => {
  try {
    const busca = String(req.query.busca || "").trim().slice(0, 100);
    const inicio = String(req.query.inicio || "").slice(0, 10);
    const fim = String(req.query.fim || "").slice(0, 10);

    const condicoes = [];
    const params = [];
    // Organizador só vê os eventos que ele criou; admin vê todos.
    if (req.session.usuario.tipo !== "admin") {
      condicoes.push("e.criado_por_matricula = ?");
      params.push(req.session.usuario.matricula);
    }
    if (busca) {
      condicoes.push("(e.titulo LIKE ? OR e.organizador LIKE ?)");
      params.push(`%${busca}%`, `%${busca}%`);
    }
    if (inicio) {
      condicoes.push("e.data_evento >= ?");
      params.push(inicio);
    }
    if (fim) {
      condicoes.push("e.data_evento <= ?");
      params.push(fim);
    }
    const where = condicoes.length ? `WHERE ${condicoes.join(" AND ")}` : "";

    const linhas = await queryWithTimeout(
      `SELECT e.id, e.titulo, e.data_evento, e.hora_inicio, e.hora_fim,
              e.numero_vagas, e.organizador, e.criado_por_nome,
              (SELECT COUNT(*) FROM inscricao i
                WHERE i.evento_id = e.id AND i.status = 'inscrito') AS inscritos,
              (SELECT COUNT(*) FROM inscricao i
                WHERE i.evento_id = e.id AND i.status = 'inscrito'
                  AND i.presenca = 'presente') AS presentes
       FROM eventos e ${where}
       ORDER BY e.data_evento DESC, e.hora_inicio DESC`,
      params,
    );

    return res.json({
      success: true,
      eventos: linhas.map((linha) => ({
        ...linha,
        id: Number(linha.id),
        numero_vagas: Number(linha.numero_vagas),
        inscritos: Number(linha.inscritos),
        presentes: Number(linha.presentes),
      })),
    });
  } catch (erro) {
    return enviarErro(res, 500, "Erro ao gerar relatório de eventos", erro);
  }
});

router.get("/relatorios/usuarios", exigirAdmin, async (req, res) => {
  try {
    const linhas = await queryWithTimeout(
      `SELECT nome, matricula, email,
              CASE WHEN nivel = 'admin' OR adm = 1 THEN 'Administrador' ELSE 'Organizador' END AS tipo
       FROM administrador
       UNION ALL
       SELECT nome, matricula, email, 'Participante' AS tipo FROM participante
       ORDER BY nome`,
      [],
    );
    return res.json({ success: true, usuarios: linhas });
  } catch (erro) {
    return enviarErro(res, 500, "Erro ao gerar relatório de usuários", erro);
  }
});

// Atualiza a presença de uma inscrição (usado pela validação de presença).
router.patch(
  "/inscricoes/:id/presenca",
  exigirOrganizador,
  async (req, res) => {
    const presenca = String(req.body.presenca || "");
    if (!["pendente", "presente", "ausente"].includes(presenca)) {
      return res
        .status(400)
        .json({ success: false, message: "Situação de presença inválida." });
    }

    try {
      const [inscricoes] = await queryWithTimeout(
        `SELECT i.id, e.criado_por_matricula
         FROM inscricao i JOIN eventos e ON e.id = i.evento_id
         WHERE i.id = ? LIMIT 1`,
        [req.params.id],
      );
      if (!inscricoes.length) {
        return res
          .status(404)
          .json({ success: false, message: "Inscrição não encontrada." });
      }
      if (
        req.session.usuario.tipo !== "admin" &&
        String(inscricoes[0].criado_por_matricula || "") !==
          String(req.session.usuario.matricula)
      ) {
        return res.status(403).json({
          success: false,
          message: "Você só pode validar presença dos eventos que criou.",
        });
      }

      await queryWithTimeout(
        "UPDATE inscricao SET presenca = ? WHERE id = ?",
        [presenca, req.params.id],
      );
      return res.json({ success: true, presenca });
    } catch (erro) {
      return enviarErro(res, 500, "Erro ao atualizar presença", erro);
    }
  },
);

router.get("/eventos", async (req, res) => {
  try {
    const page = PAGINACAO.pagina(req.query.page);
    const limit = PAGINACAO.limite(12, 50)(req.query.limit);
    const offset = (page - 1) * limit;
    const busca = String(req.query.busca || "")
      .trim()
      .slice(0, 100);
    const meus = req.query.meus === "1";

    if (meus && !(req.session && req.session.usuario)) {
      return res
        .status(401)
        .json({ success: false, message: "Faça login para ver seus eventos." });
    }

    const matriculaLogada = meus ? req.session.usuario.matricula : "";
    const cacheKey = `eventos:${page}:${limit}:${busca}:${meus ? matriculaLogada : "todos"}`;
    const cached = meus ? null : cacheEventos.get(cacheKey);
    if (cached) return res.json(cached);

    const filtro = clausulaBusca(busca, [
      "titulo",
      "palestrante",
      "organizador",
      "local_eventos",
    ]);
    const filtroMeus = meus ? " AND criado_por_matricula = ?" : "";
    const paramsBase = meus
      ? [...filtro.params, matriculaLogada]
      : [...filtro.params];

    const [totalResult, rows] = await Promise.all([
      queryWithTimeout(
        `SELECT COUNT(*) AS total FROM eventos WHERE 1=1${filtro.sql}${filtroMeus}`,
        paramsBase,
      ),
      queryWithTimeout(
        `SELECT id, titulo, imagem_evento, palestrante, organizador, tipo_evento,
                criado_por_matricula, data_evento, hora_inicio, hora_fim,
                local_eventos, numero_vagas, com_atividades
         FROM eventos
         WHERE 1=1${filtro.sql}${filtroMeus}
         ORDER BY ${meus ? "criado_em DESC" : "data_evento DESC, hora_inicio DESC"}
         LIMIT ? OFFSET ?`,
        [...paramsBase, limit, offset],
      ),
    ]);

    const total = totalResult[0].total;
    const totalPages = Math.ceil(total / limit);
    const resposta = {
      success: true,
      eventos: rows.map((ev) => ({
        ...ev,
        imagem_evento: imagemEventoParaResposta(ev.imagem_evento),
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
    };
    if (!meus) cacheEventos.set(cacheKey, resposta);
    return res.json(resposta);
  } catch (erro) {
    return enviarErro(res, 500, "Erro ao buscar eventos", erro);
  }
});

router.post("/reset-senha", async (req, res) => {
  const { matricula, novaSenha } = req.body;
  if (!matricula || !novaSenha) {
    return res
      .status(400)
      .json({ success: false, message: "Preencha todos os campos." });
  }
  try {
    const hash = await gerarHash(novaSenha);
    for (const tabela of ["participante", "administrador"]) {
      const resultado = await queryWithTimeout(
        `UPDATE ${tabela} SET senha = ? WHERE matricula = ?`,
        [hash, matricula],
      );
      if (resultado.affectedRows > 0) {
        return res.json({
          success: true,
          message: "Senha redefinida com sucesso!",
        });
      }
    }
    return res.status(404).json({
      success: false,
      message: "Matrícula não encontrada no sistema.",
    });
  } catch (erro) {
    return enviarErro(res, 500, "Erro interno no servidor", erro);
  }
});

router.get("/administradores", exigirAdmin, async (req, res) => {
  try {
    const linhas = await queryWithTimeout(
      "SELECT id, nome, email, matricula, nivel, adm, criado_em FROM administrador ORDER BY adm DESC, nome ASC",
    );
    return res.json({ success: true, administradores: linhas });
  } catch (erro) {
    return enviarErro(res, 500, "Erro ao listar administradores", erro);
  }
});

router.post("/administradores", exigirAdmin, async (req, res) => {
  const { nome, email, senha, matricula, data_nascimento, nivel } = req.body;
  if (!nome || !email || !senha || !matricula || !data_nascimento) {
    return res
      .status(400)
      .json({ success: false, message: "Preencha todos os campos." });
  }
  const ehAdmin = nivel === "admin";
  try {
    const hash = await gerarHash(senha);
    const resultado = await queryWithTimeout(
      `INSERT INTO administrador
         (nome, email, senha, matricula, data_nascimento, nivel, adm)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        nome,
        email,
        hash,
        matricula,
        data_nascimento,
        ehAdmin ? "admin" : "organizador",
        ehAdmin ? 1 : 0,
      ],
    );
    return res.status(201).json({
      success: true,
      message: "Administrador cadastrado com sucesso!",
      id: resultado.insertId,
    });
  } catch (erro) {
    if (erro && erro.code === "ER_DUP_ENTRY") {
      const campo = erro.sqlMessage || "";
      const mensagem = campo.includes("matricula")
        ? "Esta matrícula já está cadastrada."
        : campo.includes("email")
          ? "Este email já está cadastrado."
          : "Registro duplicado.";
      return res.status(409).json({ success: false, message: mensagem });
    }
    return enviarErro(res, 500, "Erro ao cadastrar administrador", erro);
  }
});

router.patch("/administradores/:id/promover", exigirAdmin, async (req, res) => {
  try {
    const resultado = await queryWithTimeout(
      "UPDATE administrador SET nivel = 'admin', adm = 1 WHERE id = ? AND nivel = 'organizador'",
      [req.params.id],
    );
    if (resultado.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Organizador não encontrado ou já é admin.",
      });
    }
    return res.json({
      success: true,
      message: "Organizador promovido a administrador com sucesso!",
    });
  } catch (erro) {
    return enviarErro(res, 500, "Erro ao promover administrador", erro);
  }
});

router.delete("/eventos/:id", exigirOrganizador, async (req, res) => {
  try {
    const linhas = await queryWithTimeout(
      "SELECT id, imagem_evento, criado_por_matricula FROM eventos WHERE id = ? LIMIT 1",
      [req.params.id],
    );
    if (!linhas.length) {
      return res
        .status(404)
        .json({ success: false, message: "Evento não encontrado." });
    }
    const evento = linhas[0];
    const usuario = req.session.usuario;
    if (
      usuario.tipo !== "admin" &&
      (!evento.criado_por_matricula ||
        evento.criado_por_matricula !== usuario.matricula)
    ) {
      return res.status(403).json({
        success: false,
        message: "Você não tem permissão para cancelar este evento.",
      });
    }
    await queryWithTimeout("DELETE FROM eventos WHERE id = ?", [req.params.id]);
    await removerImagem(evento.imagem_evento);
    cacheEventos.invalidarPrefixo("eventos:");
    return res.json({ success: true, message: "Evento excluído com sucesso!" });
  } catch (erro) {
    return enviarErro(res, 500, "Erro ao excluir evento", erro);
  }
});

router.delete("/atividades/:id", exigirOrganizador, async (req, res) => {
  try {
    const linhas = await queryWithTimeout(
      `SELECT a.id, e.criado_por_matricula
       FROM atividades a JOIN eventos e ON e.id = a.evento_id
       WHERE a.id = ? LIMIT 1`,
      [req.params.id],
    );
    if (!linhas.length) {
      return res
        .status(404)
        .json({ success: false, message: "Atividade não encontrada." });
    }
    const usuario = req.session.usuario;
    if (
      usuario.tipo !== "admin" &&
      (!linhas[0].criado_por_matricula ||
        linhas[0].criado_por_matricula !== usuario.matricula)
    ) {
      return res.status(403).json({
        success: false,
        message: "Você não tem permissão para cancelar esta atividade.",
      });
    }
    await queryWithTimeout("DELETE FROM atividades WHERE id = ?", [
      req.params.id,
    ]);
    return res.json({
      success: true,
      message: "Atividade excluída com sucesso!",
    });
  } catch (erro) {
    return enviarErro(res, 500, "Erro ao excluir atividade", erro);
  }
});

module.exports = router;
