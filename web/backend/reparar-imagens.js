// ============================================================================
// reparar-imagens.js — diagnóstico dos caminhos de imagem de eventos antigos.
//
// Uso:
//   node web/backend/reparar-imagens.js        # só mostra o diagnóstico
//   node web/backend/reparar-imagens.js --fix  # corrige os caminhos no banco
//
// Para cada evento/solicitação, verifica se o arquivo indicado em imagem_evento
// existe em web/uploads. Se existir, o valor é normalizado para /uploads/arquivo.
// Se não existir, o evento precisa ter a imagem reenviada (ou o Cloudinary
// configurado): nenhum caminho no código consegue mostrar um arquivo ausente.
// ============================================================================

require("dotenv").config({ path: require("path").join(__dirname, "../../.env") });

const fs = require("fs");
const path = require("path");
const mysql = require("mysql2/promise");

const pastaUploads = path.join(__dirname, "../uploads");
const aplicarCorrecao = process.argv.includes("--fix");
const limparQuebradas = process.argv.includes("--limpar");

async function main() {
  const conexao = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_NAME,
  });

  for (const tabela of ["eventos", "solicitacoes_evento"]) {
    const [linhas] = await conexao.query(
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
            await conexao.query(
              `UPDATE ${tabela} SET imagem_evento = ? WHERE id = ?`,
              [correto, linha.id],
            );
          }
        }
      } else {
        console.log(`${prefixo}: ARQUIVO AUSENTE (${nomeArquivo}) -> ${texto}`);
        if (limparQuebradas) {
          await conexao.query(
            `UPDATE ${tabela} SET imagem_evento = NULL WHERE id = ?`,
            [linha.id],
          );
          console.log(`${prefixo}: imagem removida do banco (evita 404)`);
        }
      }
    }
  }

  await conexao.end();
  if (!aplicarCorrecao && !limparQuebradas) {
    console.log("\nPara corrigir caminhos: node web/backend/reparar-imagens.js --fix");
    console.log("Para limpar imagens quebradas: node web/backend/reparar-imagens.js --limpar");
  }
}

main().catch((erro) => {
  console.error("Erro:", erro.message);
  process.exitCode = 1;
});
