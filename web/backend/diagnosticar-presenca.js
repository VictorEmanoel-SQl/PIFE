// Diagnóstico da validação de presença.
// Uso: node web/backend/diagnosticar-presenca.js [idDoEvento]
// Rode no mesmo ambiente onde o site está publicado (mesmo .env/banco).

require("dotenv").config({ path: require("path").join(__dirname, "../../.env") });
const mysql = require("mysql2/promise");

const eventoId = process.argv[2] || "1";

async function testar(conexao, nome, sql, params = []) {
  console.log(`\n--- ${nome} ---`);
  console.log(sql.replace(/\s+/g, " ").trim(), params);
  try {
    const [linhas] = await conexao.query(sql, params);
    console.log("OK:", JSON.stringify(linhas, null, 2));
  } catch (erro) {
    console.log("ERRO:", erro.code, erro.message);
  }
}

(async () => {
  const conexao = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_NAME,
  });

  await testar(conexao, "tabelas", "SHOW TABLES LIKE 'inscricao'");
  await testar(conexao, "colunas de inscricao", "SHOW COLUMNS FROM inscricao");
  await testar(conexao, "colunas de participante", "SHOW COLUMNS FROM participante");
  await testar(
    conexao,
    "consulta com JOIN",
    `SELECT i.id, i.evento_id, i.atividade_id, i.status, i.criado_em,
            p.matricula, p.nome, p.email
     FROM inscricao i
     JOIN participante p ON p.matricula = i.participante_matricula
     WHERE i.evento_id = ? AND i.status = 'inscrito'
     ORDER BY i.criado_em DESC`,
    [eventoId],
  );
  await testar(
    conexao,
    "consulta simplificada",
    `SELECT id, participante_matricula, evento_id, atividade_id, status
     FROM inscricao WHERE evento_id = ? AND status = 'inscrito' ORDER BY id DESC`,
    [eventoId],
  );

  await conexao.end();
})().catch((erro) => {
  console.error("Erro ao conectar:", erro.message);
  process.exitCode = 1;
});
