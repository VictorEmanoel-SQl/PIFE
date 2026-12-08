// ============================================================================
// imagem-comum.js — URL de imagem de evento usada por todos os painéis.
// Alguns eventos antigos têm no banco só o nome do arquivo (ex.: "abc.png"),
// outros têm "/uploads/abc.png" ou uma URL do Cloudinary. Normalizar aqui
// evita imagem quebrada no card mesmo quando a foto existe no servidor.
// ============================================================================

(function () {
  const PLACEHOLDER = "assets/fundo-800.webp";

  function urlImagemEvento(caminho) {
    if (!caminho) return PLACEHOLDER;
    const valor = String(caminho).trim();
    if (!valor) return PLACEHOLDER;

    // Já é absoluta (Cloudinary/data URL) ou caminho iniciado em "/".
    if (/^(https?:)?\/\//i.test(valor) || valor.startsWith("/") || valor.startsWith("data:")) {
      return valor;
    }

    const relativo = valor.replace(/^\.?\//, "");
    // Alguns registros guardam "uploads/arquivo.png" sem a barra inicial.
    if (/^uploads\//i.test(relativo)) return `/${relativo}`;
    return `/uploads/${relativo}`;
  }

  function aplicarImagemEvento(img, caminho) {
    if (!img) return;
    delete img.dataset.fallbackImagem;
    img.onerror = () => {
      if (img.dataset.fallbackImagem === "1") return;
      img.dataset.fallbackImagem = "1";
      img.src = PLACEHOLDER;
    };
    img.src = urlImagemEvento(caminho);
  }

  window.urlImagemEvento = urlImagemEvento;
  window.aplicarImagemEvento = aplicarImagemEvento;
})();
