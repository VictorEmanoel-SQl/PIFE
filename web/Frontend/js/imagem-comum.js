// ============================================================================
// imagem-comum.js — URL de imagem de evento usada por todos os painéis.
// O banco pode guardar "arquivo.png", "/uploads/arquivo.png",
// "uploads/arquivo.png" ou uma URL do Cloudinary. Em vez de escolher um único
// formato, tentamos as variações possíveis e só depois usamos o placeholder.
// ============================================================================

(function () {
  const PLACEHOLDER = "assets/fundo-800.webp";

  function candidatosImagem(caminho) {
    const opcoes = [];
    const add = (url) => {
      if (url && !opcoes.includes(url)) opcoes.push(url);
    };

    if (!caminho || !String(caminho).trim()) {
      add(PLACEHOLDER);
      return opcoes;
    }

    const valor = String(caminho).trim();

    if (/^(https?:)?\/\//i.test(valor) || valor.startsWith("data:")) {
      // Cloudinary ou data URL: só o valor original é válido.
      add(valor);
    } else if (valor.startsWith("/")) {
      add(valor);
      const semBarra = valor.replace(/^\/+/, "");
      if (/^uploads\//i.test(semBarra)) {
        const arquivo = semBarra.replace(/^uploads\//i, "");
        add(`uploads/${arquivo}`);
        add(arquivo);
      } else {
        add(semBarra);
        add(`uploads/${semBarra}`);
      }
    } else {
      const relativo = valor.replace(/^\.?\//, "");

      // Primeiro mantém exatamente como veio do banco: havia instalações em
      // subpasta onde "uploads/arquivo.png" funcionava e "/uploads/..." não.
      add(valor);
      add(relativo);
      add(`/${relativo}`);

      if (/^uploads\//i.test(relativo)) {
        const arquivo = relativo.replace(/^uploads\//i, "");
        add(`/uploads/${arquivo}`);
        add(`uploads/${arquivo}`);
        add(arquivo);
      } else {
        add(`/uploads/${relativo}`);
        add(`uploads/${relativo}`);
      }
    }

    add(PLACEHOLDER);
    return opcoes;
  }

  function urlImagemEvento(caminho) {
    return candidatosImagem(caminho)[0];
  }

  function aplicarImagemEvento(img, caminho) {
    if (!img) return;
    const opcoes = candidatosImagem(caminho);
    let indice = 0;

    img.onerror = () => {
      indice += 1;
      if (indice < opcoes.length) {
        img.src = opcoes[indice];
      } else if (caminho) {
        // Ajuda a diagnosticar instalações onde o arquivo realmente não existe.
        console.warn(
          "[imagem-comum] nenhuma URL carregou para:",
          caminho,
          opcoes,
        );
      }
    };
    img.src = opcoes[0];
  }

  window.urlImagemEvento = urlImagemEvento;
  window.aplicarImagemEvento = aplicarImagemEvento;
})();
