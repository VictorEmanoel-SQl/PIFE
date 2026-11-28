// Autenticação unificada: consulta as duas tabelas em paralelo, com timeout
// individual, e roda o bcrypt em worker threads (fora da thread principal).

const db = require("../node_connectionBD");
const bcryptLento = require("../security/interpretadorlento");
const { comTimeoutResultado } = require("../utils/tempo");
const { erros } = require("../utils/erros");

const COLUNAS_LOGIN = "matricula, senha, nome, foto_perfil";

const TABELAS = {
  participante: {
    tabela: "participante",
    tipo: "participante",
    redirectTo: "/participante.html",
    colunas: "matricula, senha, nome, foto_perfil",
  },
  administrador: {
    tabela: "administrador",
    tipo: "organizador", // padrão; será sobrescrito pelo nivel do banco quando for 'admin'
    redirectTo: "/organizador.html",
    colunas: "matricula, senha, nome, foto_perfil, nivel",
  },
};

const TIMEOUT_LOGIN_MS = Number(process.env.LOGIN_TIMEOUT_MS) || 4000;

/**
 * Autentica por matrícula + senha nas duas tabelas em paralelo.
 * @returns {Promise<{matricula, nome, tipo, redirectTo, fotoPerfil}>}
 * @throws ErroApp 401 (credenciais), 503/504 (infraestrutura)
 */
async function autenticar(matricula, senha) {
  const matriculaNormalizada = String(matricula).trim();
  const senhaTexto = String(senha);

  const consultas = Object.entries(TABELAS).map(([chave, config]) => {
    const sql = `SELECT ${config.colunas} FROM ${config.tabela} WHERE matricula = ? LIMIT 1`;
    return {
      chave,
      config,
      promessa: comTimeoutResultado(
        db.queryAsync(sql, [matriculaNormalizada]),
        TIMEOUT_LOGIN_MS,
      ),
    };
  });

  const resultados = await Promise.all(consultas.map((c) => c.promessa));

  const candidatos = [];
  let primeiraFalhaInfra = null;

  resultados.forEach((resultado, indice) => {
    if (resultado.ok) {
      const linha = resultado.valor && resultado.valor[0];
      if (linha && linha.senha) {
        candidatos.push({ linha, config: consultas[indice].config });
      }
      return;
    }
    const erro = resultado.erro;
    if (
      erro &&
      (erro.name === "ErroApp" ||
        erro.code === "ECONNREFUSED" ||
        erro.code === "ETIMEDOUT" ||
        erro.code === "PROTOCOL_SEQUENCE_TIMEOUT")
    ) {
      primeiraFalhaInfra = primeiraFalhaInfra || erro;
    } else {
      console.error(`[login] Falha ao consultar ${consultas[indice].config.tabela}:`, erro && erro.code);
    }
  });

  if (candidatos.length === 0) {
    if (primeiraFalhaInfra) throw primeiraFalhaInfra;
    throw novaCredencialInvalida();
  }

  const verificacoes = await Promise.all(
    candidatos.map(async ({ linha, config }) => {
      try {
        const senhaValida = await bcryptLento.comparar(senhaTexto, linha.senha);
        return senhaValida ? { linha, config } : null;
      } catch (erro) {
        console.error(`[login] Hash inválido em ${config.tabela} para ${linha.matricula}`);
        return null;
      }
    }),
  );

  const valido = verificacoes.find(Boolean);
  if (!valido) throw novaCredencialInvalida();

  // Para administradores, usa o nível gravado no banco ('admin' ou 'organizador')
  const tipoUsuario =
    valido.config.tabela === "administrador" && valido.linha.nivel
      ? valido.linha.nivel
      : valido.config.tipo;

  return {
    matricula: valido.linha.matricula,
    nome: valido.linha.nome,
    tipo: tipoUsuario,
    redirectTo: valido.config.redirectTo,
    fotoPerfil: valido.linha.foto_perfil || null,
  };
}

function novaCredencialInvalida() {
  const erro = erros.naoAutenticado("Usuário ou senha incorretos.");
  erro.codigo = "CREDENCIAIS_INVALIDAS";
  return erro;
}

/** Gera hash de senha fora da thread principal. */
async function gerarHash(senha) {
  const texto = String(senha);
  if (texto.length < 8) {
    throw erros.requisicaoInvalida("A senha deve ter pelo menos 8 caracteres.", "SENHA_CURTA");
  }
  return bcryptLento.hash(texto, 10);
}

module.exports = { autenticar, gerarHash, novaCredencialInvalida };
