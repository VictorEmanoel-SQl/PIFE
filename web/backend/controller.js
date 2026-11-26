<<<<<<< HEAD
const express = require("express");
const fs = require("fs");
const router = express.Router();

const db = require("./node_connectionBD");
const { upload } = require("./upload");
const { exigirLogin, exigirOrganizador } = require("./auth");
const { cacheEventos } = require("./utils/cache");
const { clausulaBusca, PAGINACAO } = require("./utils/consultas");
const { autenticar, gerarHash } = require("./services/autenticacao");

// ============================================================================
// WRAPPER DE QUERY COM TIMEOUT (evita requisições pendentes para sempre)
// ============================================================================
function queryWithTimeout(sql, params, timeoutMs = 5000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error("Timeout na consulta ao banco de dados"));
    }, timeoutMs);

    db.query(sql, params, (err, results) => {
      clearTimeout(timer);
      if (err) return reject(err);
      resolve(results);
    });
  });
}

// ============================================================================
// RESPOSTA PADRONIZADA DE ERRO
// ============================================================================
function enviarErro(res, status, mensagem, erro = null) {
  if (erro) console.error(mensagem, erro);
  return res.status(status).json({ success: false, message: mensagem });
}
=======
const express = require('express');
const bcrypt = require('bcrypt');
const multer = require('multer');
const fs = require('fs');
const router = express.Router();

const db = require('./node_connectionBD');
const { upload } = require('./upload');
>>>>>>> 1b9079c94cba0cd4a2c7874dd3ad2f8820fedc06

// ==========================
// CADASTRO DE PARTICIPANTE
// ==========================
<<<<<<< HEAD
router.post("/cadastrar-participante", async (req, res) => {
  const { nome, email, senha, matricula, data_nascimento } = req.body;

  if (!nome || !email || !senha || !matricula || !data_nascimento) {
    return res
      .status(400)
      .json({ success: false, message: "Preencha todos os campos" });
  }

  try {
    const hash = await gerarHash(senha);
    const sql =
      "INSERT INTO participante (nome, email, senha, matricula, data_nascimento) VALUES (?, ?, ?, ?, ?)";

    db.query(
      sql,
      [nome, email, hash, matricula, data_nascimento],
      (err, result) => {
        if (err) {
          console.error(err);
          if (err.code === "ER_DUP_ENTRY") {
            if (err.sqlMessage && err.sqlMessage.includes("matricula")) {
              return res
                .status(409)
                .json({
                  success: false,
                  message: "Esta matrícula já está registada.",
                });
            }
            if (err.sqlMessage && err.sqlMessage.includes("email")) {
              return res
                .status(409)
                .json({
                  success: false,
                  message: "Este email já está registado.",
                });
            }
          }
          return res
            .status(500)
            .json({
              success: false,
              message: "Erro na base de dados ao registar.",
            });
        }
        return res
          .status(201)
          .json({
            success: true,
            message: "Cadastro de participante realizado com sucesso!",
          });
      },
    );
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ success: false, message: "Erro interno no servidor" });
  }
=======
router.post('/cadastrar-participante', async (req, res) => {
    const { nome, email, senha, matricula, data_nascimento } = req.body;

    if (!nome || !email || !senha || !matricula || !data_nascimento) {
        return res.status(400).json({ success: false, message: "Preencha todos os campos" });
    }

    try {
        const hash = await bcrypt.hash(senha, 10);
        const sql = "INSERT INTO participante (nome, email, senha, matricula, data_nascimento) VALUES (?, ?, ?, ?, ?)";
        
        db.query(sql, [nome, email, hash, matricula, data_nascimento], (err, result) => {
            if (err) {
                console.error(err);
                if (err.code === 'ER_DUP_ENTRY') {
                    if (err.sqlMessage && err.sqlMessage.includes('matricula')) {
                        return res.status(409).json({ success: false, message: "Esta matrícula já está registada." });
                    }
                    if (err.sqlMessage && err.sqlMessage.includes('email')) {
                        return res.status(409).json({ success: false, message: "Este email já está registado." });
                    }
                }
                return res.status(500).json({ success: false, message: "Erro na base de dados ao registar." });
            }
            return res.status(201).json({ success: true, message: "Cadastro de participante realizado com sucesso!" });
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Erro interno no servidor" });
    }
>>>>>>> 1b9079c94cba0cd4a2c7874dd3ad2f8820fedc06
});

// ==========================
// CADASTRO DE ORGANIZADOR
// ==========================
<<<<<<< HEAD
router.post("/cadastrar-organizador", async (req, res) => {
  const { nome, email, senha, matricula, data_nascimento } = req.body;

  if (!nome || !email || !senha || !matricula || !data_nascimento) {
    return res
      .status(400)
      .json({ success: false, message: "Preencha todos os campos" });
  }

  try {
    const hash = await gerarHash(senha);
    const sql =
      "INSERT INTO administrador (nome, email, senha, matricula, data_nascimento) VALUES (?, ?, ?, ?, ?)";

    db.query(
      sql,
      [nome, email, hash, matricula, data_nascimento],
      (err, result) => {
        if (err) {
          console.error(err);
          if (err.code === "ER_DUP_ENTRY") {
            if (err.sqlMessage && err.sqlMessage.includes("matricula")) {
              return res
                .status(409)
                .json({
                  success: false,
                  message: "Esta matrícula SIAPE já está registada.",
                });
            }
            if (err.sqlMessage && err.sqlMessage.includes("email")) {
              return res
                .status(409)
                .json({
                  success: false,
                  message: "Este email já está registado.",
                });
            }
          }
          return res
            .status(500)
            .json({
              success: false,
              message: "Erro na base de dados ao registar.",
            });
        }
        return res
          .status(201)
          .json({
            success: true,
            message: "Cadastro de organizador realizado com sucesso!",
          });
      },
    );
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ success: false, message: "Erro interno no servidor" });
  }
});

// ==========================
// LOGIN UNIFICADO (serviço com consultas paralelas + bcrypt em worker)
// ==========================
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
    return enviarErro(res, 503, "Serviço de login temporariamente indisponível", error);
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

router.post("/alterar-foto", exigirLogin, upload.single("foto"), (req, res) => {
  const matricula = req.session.usuario.matricula; 

  function removerNovaImagem() {
    if (req.file) {
      fs.unlink(req.file.path, (erro) => {
        if (erro) console.error("Erro ao remover imagem:", erro);
      });
    }
  }

  if (!req.file) {
    return res
      .status(400)
      .json({ success: false, message: "Selecione uma imagem." });
  }

  if (!matricula) {
    removerNovaImagem();
    return res
      .status(400)
      .json({
        success: false,
        message: "Usuário não identificado. Faça login novamente.",
      });
  }

  const novaFoto = `/uploads/${req.file.filename}`;

  // Tenta atualizar em 'participante' e, se não achar, em 'administrador'
  db.query(
    "UPDATE participante SET foto_perfil = ? WHERE matricula = ?",
    [novaFoto, matricula],
    (errPart, resultPart) => {
      if (errPart) {
        console.error(errPart);
        removerNovaImagem();
        return res
          .status(500)
          .json({ success: false, message: "Erro ao atualizar foto." });
      }

      if (resultPart.affectedRows > 0) {
        return res.json({
          success: true,
          message: "Foto de perfil atualizada com sucesso!",
          foto_perfil: novaFoto,
        });
      }

      db.query(
        "UPDATE administrador SET foto_perfil = ? WHERE matricula = ?",
        [novaFoto, matricula],
        (errOrg, resultOrg) => {
          if (errOrg) {
            console.error(errOrg);
            removerNovaImagem();
            return res
              .status(500)
              .json({ success: false, message: "Erro ao atualizar foto." });
          }

          if (resultOrg.affectedRows === 0) {
            removerNovaImagem();
            return res
              .status(404)
              .json({ success: false, message: "Usuário não encontrado." });
          }

          return res.json({
            success: true,
            message: "Foto de perfil atualizada com sucesso!",
            foto_perfil: novaFoto,
          });
        },
      );
    },
  );
});

router.get("/perfil", exigirLogin, async (req, res) => {
  const { matricula, tipo } = req.session.usuario;
  const tabela = tipo === "organizador" ? "administrador" : "participante";

  try {
    const results = await queryWithTimeout(
      `SELECT matricula, nome, email, foto_perfil FROM ${tabela} WHERE matricula = ?`,
      [matricula],
    );

    if (results.length === 0) {
      return res.status(404).json({ success: false, message: "Usuário não encontrado." });
    }

    const user = results[0];
    const foto = user.foto_perfil || null;

    return res.json({
      success: true,
      usuario: {
        matricula: user.matricula,
        nome: user.nome,
        email: user.email,
        tipo,
        fotoPerfil: foto,
        // aliases mantidos para compatibilidade com código antigo
        foto_perfil: foto,
        fotoPerfilUrl: foto,
      },
    });
  } catch (error) {
    return enviarErro(res, 500, "Erro ao carregar o perfil", error);
  }
=======
router.post('/cadastrar-organizador', async (req, res) => {
    const { nome, email, senha, matricula, data_nascimento } = req.body;

    if (!nome || !email || !senha || !matricula || !data_nascimento) {
        return res.status(400).json({ success: false, message: "Preencha todos os campos" });
    }

    try {
        const hash = await bcrypt.hash(senha, 10);
        const sql = "INSERT INTO administrador (nome, email, senha, matricula, data_nascimento) VALUES (?, ?, ?, ?, ?)";
        
        db.query(sql, [nome, email, hash, matricula, data_nascimento], (err, result) => {
            if (err) {
                console.error(err);
                if (err.code === 'ER_DUP_ENTRY') {
                    if (err.sqlMessage && err.sqlMessage.includes('matricula')) {
                        return res.status(409).json({ success: false, message: "Esta matrícula SIAPE já está registada." });
                    }
                    if (err.sqlMessage && err.sqlMessage.includes('email')) {
                        return res.status(409).json({ success: false, message: "Este email já está registado." });
                    }
                }
                return res.status(500).json({ success: false, message: "Erro na base de dados ao registar." });
            }
            return res.status(201).json({ success: true, message: "Cadastro de organizador realizado com sucesso!" });
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Erro interno no servidor" });
    }
});

// ==========================
// LOGIN UNIFICADO (Consulta ambas as tabelas)
// ==========================
router.post('/login', async (req, res) => {
    const { matricula, senha } = req.body;

    if (!matricula || !senha) {
        return res.status(400).json({ success: false, message: "Preencha todos os campos" });
    }

    try {
        // Tenta buscar na tabela 'participante'
        const sqlParticipante = "SELECT * FROM participante WHERE matricula = ?";
        
        db.query(sqlParticipante, [matricula], async (err, resultsPart) => {
            if (err) {
                console.error(err);
                return res.status(500).json({ success: false, message: "Erro no banco de dados" });
            }

            if (resultsPart.length > 0) {
                const user = resultsPart[0];
                const senhaValida = await bcrypt.compare(senha, user.senha);
                if (senhaValida) {
                    return res.json({ 
                        success: true, 
                        tipo: 'participante', 
                        redirectTo: "/participante.html" 
                    });
                } else {
                    return res.status(401).json({ success: false, message: "Usuário ou senha incorretos" });
                }
            }

            // Se não encontrou em participante, busca na tabela 'administrador' (organizador)
            const sqlOrganizador = "SELECT * FROM administrador WHERE matricula = ?";
            db.query(sqlOrganizador, [matricula], async (err, resultsOrg) => {
                if (err) {
                    console.error(err);
                    return res.status(500).json({ success: false, message: "Erro no banco de dados" });
                }

                if (resultsOrg.length === 0) {
                    return res.status(401).json({ success: false, message: "Usuário ou senha incorretos" });
                }

                const user = resultsOrg[0];
                const senhaValida = await bcrypt.compare(senha, user.senha);

                if (senhaValida) {
                    return res.json({ success: true, tipo: 'organizador', redirectTo: "/organizador.html" });
                } else {
                    return res.status(401).json({ success: false, message: "Usuário ou senha incorretos" });
                }
            });
        });

    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Erro interno no servidor" });
    }
>>>>>>> 1b9079c94cba0cd4a2c7874dd3ad2f8820fedc06
});

// ==========================
// CADASTRO DE EVENTO COM IMAGEM
// ==========================
<<<<<<< HEAD
router.post("/eventos", exigirOrganizador, upload.single("imagem"), (req, res) => {
  const {
    titulo,
    categoria,
    organizador,
    data_evento,
    hora_inicio,
    hora_fim,
    local_eventos,
    numero_vagas,
    descricao,
  } = req.body;

  function removerImagem() {
    if (req.file) {
      fs.unlink(req.file.path, (erro) => {
        if (erro) console.error("Erro ao remover imagem:", erro);
      });
    }
  }

  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: "Envie a imagem do evento.",
    });
  }

  const campos = [
    titulo,
    categoria,
    organizador,
    data_evento,
    hora_inicio,
    hora_fim,
    local_eventos,
    numero_vagas,
    descricao,
  ];

  const vagas = Number(numero_vagas);

  if (
    campos.some((valor) => !String(valor ?? "").trim()) ||
    !Number.isInteger(vagas) ||
    vagas < 1
  ) {
    removerImagem();

    return res.status(400).json({
      success: false,
      message:
        "Preencha todos os campos e informe vagas como inteiro positivo.",
    });
  }

  const imagem_evento = `/uploads/${req.file.filename}`;

  const sql = `
=======
router.post('/eventos', upload.single('imagem'), (req, res) => {
    const {
        titulo,
        categoria,
        organizador,
        data_evento,
        hora_inicio,
        hora_fim,
        local_eventos,
        numero_vagas,
        descricao
    } = req.body;

    function removerImagem() {
        if (req.file) {
            fs.unlink(req.file.path, (erro) => {
                if (erro) console.error('Erro ao remover imagem:', erro);
            });
        }
    }

    if (!req.file) {
        return res.status(400).json({
            success: false,
            message: 'Envie a imagem do evento.'
        });
    }

    const campos = [
        titulo, categoria, organizador, data_evento,
        hora_inicio, hora_fim, local_eventos,
        numero_vagas, descricao
    ];

    const vagas = Number(numero_vagas);

    if (
        campos.some(valor => !String(valor ?? '').trim()) ||
        !Number.isInteger(vagas) ||
        vagas < 1
    ) {
        removerImagem();

        return res.status(400).json({
            success: false,
            message: 'Preencha todos os campos e informe vagas como inteiro positivo.'
        });
    }

    const imagem_evento = `/uploads/${req.file.filename}`;

    const sql = `
>>>>>>> 1b9079c94cba0cd4a2c7874dd3ad2f8820fedc06
        INSERT INTO eventos (
            titulo, imagem_evento, categoria, organizador,
            data_evento, hora_inicio, hora_fim,
            local_eventos, numero_vagas, descricao
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

<<<<<<< HEAD
  const valores = [
    titulo,
    imagem_evento,
    categoria,
    organizador,
    data_evento,
    hora_inicio,
    hora_fim,
    local_eventos,
    vagas,
    descricao,
  ];

  db.query(sql, valores, (err, result) => {
    if (err) {
      console.error(err);
      removerImagem();

      return res.status(500).json({
        success: false,
        message: "Erro ao salvar o evento no banco.",
      });
    }

    // O novo evento deve aparecer imediatamente na listagem.
    cacheEventos.invalidarPrefixo("eventos:");

    return res.status(201).json({
      success: true,
      message: "Evento cadastrado com sucesso!",
      id: result.insertId,
      imagem_evento,
    });
  });
=======
    const valores = [
        titulo, imagem_evento, categoria, organizador,
        data_evento, hora_inicio, hora_fim,
        local_eventos, vagas, descricao
    ];

    db.query(sql, valores, (err, result) => {
        if (err) {
            console.error(err);
            removerImagem();

            return res.status(500).json({
                success: false,
                message: 'Erro ao salvar o evento no banco.'
            });
        }

        return res.status(201).json({
            success: true,
            message: 'Evento cadastrado com sucesso!',
            id: result.insertId,
            imagem_evento
        });
    });
>>>>>>> 1b9079c94cba0cd4a2c7874dd3ad2f8820fedc06
});

// ==========================
// CADASTRO DE ATIVIDADE VINCULADA A UM EVENTO
// ==========================
<<<<<<< HEAD
router.post("/atividades", exigirOrganizador, (req, res) => {
  const {
    evento_id,
    titulo,
    categoria,
    organizador,
    data_atividade,
    hora_inicio,
    hora_fim,
    local_atividade,
    numero_vagas,
    descricao,
  } = req.body;

  if (
    !evento_id ||
    !titulo ||
    !categoria ||
    !organizador ||
    !data_atividade ||
    !hora_inicio ||
    !hora_fim ||
    !local_atividade ||
    !numero_vagas ||
    !descricao
  ) {
    return res
      .status(400)
      .json({
        success: false,
        message: "Preencha todos os campos da atividade.",
      });
  }

  const vagas = Number(numero_vagas);
  if (!Number.isInteger(vagas) || vagas < 1) {
    return res
      .status(400)
      .json({ success: false, message: "Informe um número de vagas válido." });
  }

  const sql = `
=======
router.post('/atividades', (req, res) => {
    const {
        evento_id,
        titulo,
        categoria,
        organizador,
        data_atividade,
        hora_inicio,
        hora_fim,
        local_atividade,
        numero_vagas,
        descricao
    } = req.body;

    if (!evento_id || !titulo || !categoria || !organizador || !data_atividade || !hora_inicio || !hora_fim || !local_atividade || !numero_vagas || !descricao) {
        return res.status(400).json({ success: false, message: 'Preencha todos os campos da atividade.' });
    }

    const vagas = Number(numero_vagas);
    if (!Number.isInteger(vagas) || vagas < 1) {
        return res.status(400).json({ success: false, message: 'Informe um número de vagas válido.' });
    }

    const sql = `
>>>>>>> 1b9079c94cba0cd4a2c7874dd3ad2f8820fedc06
        INSERT INTO atividades (
            evento_id, titulo, categoria, organizador,
            data_atividade, hora_inicio, hora_fim,
            local_atividade, numero_vagas, descricao
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

<<<<<<< HEAD
  const valores = [
    evento_id,
    titulo,
    categoria,
    organizador,
    data_atividade,
    hora_inicio,
    hora_fim,
    local_atividade,
    vagas,
    descricao,
  ];

  db.query(sql, valores, (err, result) => {
    if (err) {
      console.error(err);
      return res
        .status(500)
        .json({
          success: false,
          message: "Erro ao salvar a atividade no banco.",
        });
    }

    return res.status(201).json({
      success: true,
      message: "Atividade cadastrada com sucesso!",
      id: result.insertId,
    });
  });
});

// Listar atividades de um evento específico
router.get("/eventos/:id/atividades", exigirLogin, (req, res) => {
  const eventoId = req.params.id;
  const sql = `
    SELECT id, evento_id, titulo, categoria, organizador, data_atividade,
           hora_inicio, hora_fim, local_atividade, numero_vagas, descricao
    FROM atividades
    WHERE evento_id = ?
    ORDER BY data_atividade, hora_inicio`;

  db.query(sql, [eventoId], (err, rows) => {
    if (err) {
      console.error(err);
      return res
        .status(500)
        .json({ success: false, message: "Erro ao buscar atividades." });
    }
    return res.json({ success: true, atividades: rows });
  });
});

// ==========================
// LISTAGEM DE EVENTOS (com paginação, cache e colunas explícitas)
// ==========================
router.get("/eventos", async (req, res) => {
  try {
    const page = PAGINACAO.pagina(req.query.page);
    const limit = PAGINACAO.limite(12, 50)(req.query.limit);
    const offset = (page - 1) * limit;
    const busca = String(req.query.busca || "").trim().slice(0, 100);

    const cacheKey = `eventos:${page}:${limit}:${busca}`;
    const cached = cacheEventos.get(cacheKey);
    if (cached) return res.json(cached);

    const filtro = clausulaBusca(busca, [
      "titulo",
      "categoria",
      "organizador",
      "local_eventos",
    ]);

    const sqlCount = `SELECT COUNT(*) AS total FROM eventos WHERE 1=1${filtro.sql}`;
    const sqlData = `
=======
    const valores = [
        evento_id, titulo, categoria, organizador,
        data_atividade, hora_inicio, hora_fim,
        local_atividade, vagas, descricao
    ];

    db.query(sql, valores, (err, result) => {
        if (err) {
            console.error(err);
            return res.status(500).json({ success: false, message: 'Erro ao salvar a atividade no banco.' });
        }

        return res.status(201).json({
            success: true,
            message: 'Atividade cadastrada com sucesso!',
            id: result.insertId
        });
    });
});

// Listar atividades de um evento específico
router.get('/eventos/:id/atividades', (req, res) => {
    const eventoId = req.params.id;
    const sql = 'SELECT * FROM atividades WHERE evento_id = ? ORDER BY data_atividade, hora_inicio';

    db.query(sql, [eventoId], (err, rows) => {
        if (err) {
            console.error(err);
            return res.status(500).json({ success: false, message: 'Erro ao buscar atividades.' });
        }
        return res.json({ success: true, atividades: rows });
    });
});

// ==========================
// LISTAGEM DE EVENTOS
// ==========================
router.get('/eventos', (req, res) => {
    const sql = `
>>>>>>> 1b9079c94cba0cd4a2c7874dd3ad2f8820fedc06
        SELECT id, titulo, imagem_evento, categoria, organizador,
               data_evento, hora_inicio, hora_fim,
               local_eventos, numero_vagas, descricao
        FROM eventos
<<<<<<< HEAD
        WHERE 1=1${filtro.sql}
        ORDER BY data_evento DESC, hora_inicio DESC
        LIMIT ? OFFSET ?
    `;

    const [totalResult, rows] = await Promise.all([
      queryWithTimeout(sqlCount, filtro.params),
      queryWithTimeout(sqlData, [...filtro.params, limit, offset]),
    ]);

    const total = totalResult[0].total;
    const totalPages = Math.ceil(total / limit);

    const resposta = {
      success: true,
      eventos: rows,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
    };

    cacheEventos.set(cacheKey, resposta);
    return res.json(resposta);
  } catch (error) {
    return enviarErro(res, 500, "Erro ao buscar eventos", error);
  }
=======
        ORDER BY data_evento DESC, hora_inicio DESC
    `;

    db.query(sql, (err, rows) => {
        if (err) {
            console.error(err);

            return res.status(500).json({
                success: false,
                message: 'Erro ao buscar eventos.'
            });
        }

        return res.json({
            success: true,
            eventos: rows
        });
    });
>>>>>>> 1b9079c94cba0cd4a2c7874dd3ad2f8820fedc06
});

// ==========================
// REDEFINIÇÃO DE SENHA (Sequencial)
// ==========================
<<<<<<< HEAD
router.post("/reset-senha", async (req, res) => {
  const { matricula, novaSenha } = req.body;

  if (!matricula || !novaSenha) {
    return res
      .status(400)
      .json({ success: false, message: "Preencha todos os campos." });
  }

  try {
    const hash = await gerarHash(novaSenha);

    // 1. Tenta atualizar na tabela 'participante' primeiro
    const sqlParticipante =
      "UPDATE participante SET senha = ? WHERE matricula = ?";

    db.query(sqlParticipante, [hash, matricula], (err, resultPart) => {
      if (err) {
        console.error(err);
        return res
          .status(500)
          .json({ success: false, message: "Erro no banco de dados." });
      }

      // Se encontrou e atualizou em participante, encerra com sucesso
      if (resultPart.affectedRows > 0) {
        return res.json({
          success: true,
          message: "Senha redefinida com sucesso!",
        });
      }

      // 2. Se não encontrou em participante, tenta na tabela 'administrador' (organizador)
      const sqlOrganizador =
        "UPDATE administrador SET senha = ? WHERE matricula = ?";

      db.query(sqlOrganizador, [hash, matricula], (err, resultOrg) => {
        if (err) {
          console.error(err);
          return res
            .status(500)
            .json({ success: false, message: "Erro no banco de dados." });
        }

        if (resultOrg.affectedRows === 0) {
          return res
            .status(404)
            .json({
              success: false,
              message: "Matrícula não encontrada no sistema.",
            });
        }

        return res.json({
          success: true,
          message: "Senha redefinida com sucesso!",
        });
      });
    });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ success: false, message: "Erro interno no servidor." });
  }
});

// Os erros são tratados pelo middleware padronizado em middlewares/erros.js,
// registrado por último em server.js.

module.exports = router;
=======
router.post('/reset-senha', async (req, res) => {
    const { matricula, novaSenha } = req.body;

    if (!matricula || !novaSenha) {
        return res.status(400).json({ success: false, message: "Preencha todos os campos." });
    }

    try {
        const hash = await bcrypt.hash(novaSenha, 10);

        // 1. Tenta atualizar na tabela 'participante' primeiro
        const sqlParticipante = "UPDATE participante SET senha = ? WHERE matricula = ?";

        db.query(sqlParticipante, [hash, matricula], (err, resultPart) => {
            if (err) {
                console.error(err);
                return res.status(500).json({ success: false, message: "Erro no banco de dados." });
            }

            // Se encontrou e atualizou em participante, encerra com sucesso
            if (resultPart.affectedRows > 0) {
                return res.json({ success: true, message: "Senha redefinida com sucesso!" });
            }

            // 2. Se não encontrou em participante, tenta na tabela 'administrador' (organizador)
            const sqlOrganizador = "UPDATE administrador SET senha = ? WHERE matricula = ?";

            db.query(sqlOrganizador, [hash, matricula], (err, resultOrg) => {
                if (err) {
                    console.error(err);
                    return res.status(500).json({ success: false, message: "Erro no banco de dados." });
                }

                if (resultOrg.affectedRows === 0) {
                    return res.status(404).json({ success: false, message: "Matrícula não encontrada no sistema." });
                }

                return res.json({ success: true, message: "Senha redefinida com sucesso!" });
            });
        });

    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Erro interno no servidor." });
    }
});

router.use((err, req, res, next) => {
    if (err instanceof multer.MulterError) {
        return res.status(400).json({
            success: false,
            message: err.code === 'LIMIT_FILE_SIZE'
                ? 'A imagem deve ter no máximo 5 MB.'
                : 'Erro no upload: ' + err.message
        });
    }

    if (err.code === 'FORMATO_IMAGEM_INVALIDO') {
        return res.status(400).json({
            success: false,
            message: err.message
        });
    }

    return next(err);
});

module.exports = router;
>>>>>>> 1b9079c94cba0cd4a2c7874dd3ad2f8820fedc06
