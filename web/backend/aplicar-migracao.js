// Usa a mesma conexão do aplicativo: funciona com DB_HOST ou MYSQL_URL.
const fs = require("fs");
const path = require("path");
const db = require("./node_connectionBD");

function nomeBancoAtual() {
  if (process.env.DB_NAME) return process.env.DB_NAME;

  const url =
    process.env.MYSQL_URL ||
    process.env.MYSQL_PUBLIC_URL ||
    process.env.DATABASE_URL ||
    process.env.DB_URL;
  if (url) {
    const partes = /^mysql:\/\/([^:]+):([^@]+)@([^:/]+)(?::(\d+))?\/([^?]+)/i.exec(url);
    if (partes) return decodeURIComponent(partes[5]);
  }
  return "LDS";
}

async function main() {
  const nomeBanco = nomeBancoAtual();
  console.log(`Banco: ${nomeBanco}`);
  const sqlBruto = fs.readFileSync(path.join(__dirname, "migrate.sql"), "utf8");

  const sql = sqlBruto
    .replace(/USE LDS;/gi, `USE \`${nomeBanco}\`;`)
    .replace(/TABLE_SCHEMA = 'LDS'/gi, `TABLE_SCHEMA = '${nomeBanco}'`);

  const comandos = sql
    .split(";")
    .map((parte) =>
      parte
        .split(/\r?\n/)
        .filter((linha) => !linha.trim().startsWith("--"))
        .join("\n")
        .trim()
    )
    .filter((parte) => parte.length > 0);

  try {
    // O pool já está conectado ao banco correto (DB_NAME ou MYSQL_URL).
    // Não executamos CREATE/USE: isso trocaria a conexão de um pool e os
    // comandos seguintes poderiam cair em outro banco.
    let aplicados = 0;
    for (const comando of comandos) {
      if (/^USE\b/i.test(comando)) continue;
      await db.queryAsync(comando);
      aplicados += 1;
    }

    const colunas = await db.queryAsync(
      `SELECT COLUMN_NAME FROM information_schema.COLUMNS
       WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'eventos'
         AND COLUMN_NAME IN ('criado_por_matricula', 'criado_por_nome')`,
      [nomeBanco]
    );
    const tabelas = await db.queryAsync(
      `SELECT TABLE_NAME FROM information_schema.TABLES
       WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'solicitacoes_evento'`,
      [nomeBanco]
    );

    console.log(`Migração aplicada: ${aplicados} comandos executados.`);
    console.log(`Colunas em eventos: ${colunas.map((c) => c.COLUMN_NAME).join(", ") || "nenhuma"}`);
    console.log(`Tabela solicitacoes_evento: ${tabelas.length ? "presente" : "AUSENTE"}`);
  } finally {
    await new Promise((resolve) => db.end(resolve));
  }
}

main().catch((erro) => {
  console.error("Falha ao aplicar a migração:", erro.message);
  process.exitCode = 1;
});
