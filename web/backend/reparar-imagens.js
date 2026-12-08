// ============================================================================
// reparar-imagens.js — diagnóstico dos caminhos de imagem de eventos antigos.
//
// Uso:
//   node web/backend/reparar-imagens.js             # só diagnostica
//   node web/backend/reparar-imagens.js --fix       # corrige os caminhos
//   node web/backend/reparar-imagens.js --limpar    # remove caminhos quebrados
//
// Usa a mesma conexão do aplicativo, então funciona tanto com DB_HOST quanto
// com MYSQL_URL/DATABASE_URL ( Railway, Render etc. ).
// ============================================================================

const fs = require("fs");
const path = require("path");
const db = require("./node_connectionBD");

const pastaUploads = path.join(__dirname, "../uploads");
const aplicarCorrecao = process.argv.includes("--fix");
const limparQuebradas = process.argv.includes("--limpar");

async function main() {
  for (const tabela of ["eventos", "solicitacoes_evento"]) {
    const linhas = await db.queryAsync(
      `SELECT id, titulo, imagem_evento FROM ${tabela} ORDER BY id`,
    );

    console.log(`\n=== ${tabela} (${linhas.length} registros) ===`);
    for (const linha of linhas) {
      const prefixo = `[${tabela} #${linha.id}] ${linha.titulo || ""}`.trim();
      const valor = linha.imagem_evento;

      if (!valor || !String(valor).trim()) {
        console.log(`${prefixo}: sem imagem cadastrada`);
        continue;
      }

      const texto = String(valor).trim();
      if (/^(https?:)?\/\//i.test(texto) || texto.startsWith("data:")) {
        console.log(`${prefixo}: URL externa -> ${texto}`);
        continue;
      }

      const nomeArquivo = path.basename(texto);
      const candidatos = [
        path.join(pastaUploads, nomeArquivo),
        path.join(pastaUploads, "eventos", nomeArquivo),
      ];
      const encontrado = candidatos.find((caminho) => fs.existsSync(caminho));

      if (encontrado) {
        const relativo = path
          .relative(pastaUploads, encontrado)
          .split(path.sep)
          .join("/");
        const correto = `/uploads/${relativo}`;
        if (texto === correto) {
          console.log(`${prefixo}: OK -> ${correto}`);
        } else {
          console.log(`${prefixo}: corrigir ${texto} -> ${correto}`);
          if (aplicarCorrecao) {
            await db.queryAsync(
              `UPDATE ${tabela} SET imagem_evento = ? WHERE id = ?`,
              [correto, linha.id],
            );
          }
        }
      } else {
        console.log(`${prefixo}: ARQUIVO AUSENTE (${nomeArquivo}) -> ${texto}`);
        if (limparQuebradas) {
          await db.queryAsync(
            `UPDATE ${tabela} SET imagem_evento = NULL WHERE id = ?`,
            [linha.id],
          );
          console.log(`${prefixo}: imagem removida do banco (evita 404)`);
        }
      }
    }
  }

  await new Promise((resolve) => db.end(resolve));
  if (!aplicarCorrecao && !limparQuebradas) {
    console.log("\nPara corrigir caminhos: node web/backend/reparar-imagens.js --fix");
    console.log("Para limpar imagens quebradas: node web/backend/reparar-imagens.js --limpar");
  }
}

main().catch((erro) => {
  console.error("Erro:", erro.code || "", erro.message || erro);
  process.exitCode = 1;
});
