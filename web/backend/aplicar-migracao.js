// Aplica migrate.sql usando a mesma conexão do aplicativo.
// Funciona com DB_NAME ou MYSQL_URL/DATABASE_URL (Railway, Render etc.).
const fs = require("fs");
const path = require("path");
const db = require("./node_connectionBD");

async function main() {
  const sqlBruto = fs.readFileSync(path.join(__dirname, "migrate.sql"), "utf8");
  const conexao = await db.promise().getConnection();

  try {
    // O nome real do banco vem da própria conexão (não de variáveis de ambiente).
    const [linhas] = await conexao.query("SELECT DATABASE() AS nome");
    const nomeBanco = linhas[0] && linhas[0].nome;
    console.log(`Banco: ${nomeBanco || "(desconhecido)"}`);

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
          .trim(),
      )
      .filter((parte) => parte.length > 0);

    let aplicados = 0;
    for (const comando of comandos) {
      if (/^USE\b/i.test(comando)) continue;
      // Uma única conexão garante que @sql/PREPARE/EXECUTE funcionem juntos.
      await conexao.query(comando);
      aplicados += 1;
    }

    const [colunas] = await conexao.query(
      `SELECT COLUMN_NAME FROM information_schema.COLUMNS
       WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'eventos'
         AND COLUMN_NAME IN ('criado_por_matricula', 'criado_por_nome', 'tipo_evento')`,
      [nomeBanco],
    );
    const [tabelas] = await conexao.query(
      `SELECT TABLE_NAME FROM information_schema.TABLES
       WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'solicitacoes_evento'`,
      [nomeBanco],
    );

    console.log(`Migração aplicada: ${aplicados} comandos executados.`);
    console.log(
      `Colunas em eventos: ${colunas.map((c) => c.COLUMN_NAME).join(", ") || "nenhuma"}`,
    );
    console.log(
      `Tabela solicitacoes_evento: ${tabelas.length ? "presente" : "AUSENTE"}`,
    );
  } finally {
    conexao.release();
    await new Promise((resolve) => db.end(resolve));
  }
}

main().catch((erro) => {
  console.error("Falha ao aplicar a migração:", erro.message);
  process.exitCode = 1;
});
