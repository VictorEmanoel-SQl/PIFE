// Diagnóstico da validação de presença.
// Uso: node web/backend/diagnosticar-presenca.js [idDoEvento]
// Rode no mesmo ambiente onde o site está publicado.
// Usa exatamente a mesma conexão do aplicativo (inclui MYSQL_URL/DATABASE_URL).

const db = require("./node_connectionBD");

const eventoId = process.argv[2] || "1";

async function testar(nome, sql, params = []) {
  console.log(`\n--- ${nome} ---`);
  console.log(sql.replace(/\s+/g, " ").trim(), params);
  try {
    const linhas = await db.queryAsync(sql, params);
    console.log("OK:", JSON.stringify(linhas, null, 2));
  } catch (erro) {
    console.log("ERRO:", erro.code || "", erro.message || erro);
  }
}

(async () => {
  await testar("tabelas", "SHOW TABLES LIKE 'inscricao'");
  await testar("colunas de inscricao", "SHOW COLUMNS FROM inscricao");
  await testar("colunas de participante", "SHOW COLUMNS FROM participante");
  await testar(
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
    "consulta simplificada",
    `SELECT id, participante_matricula, evento_id, atividade_id, status
     FROM inscricao WHERE evento_id = ? AND status = 'inscrito' ORDER BY id DESC`,
    [eventoId],
  );

  await new Promise((resolve) => db.end(resolve));
})().catch((erro) => {
  console.error("Erro ao diagnosticar:", erro.code || "", erro.message || erro);
  process.exitCode = 1;
});
