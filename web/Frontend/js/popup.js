// ============================================================================
// popup.js — sistema de pop-ups/modais para substituir alert() e confirm()
// Retorna Promises, não bloqueia a thread de renderização e é acessível.
// ============================================================================

const Popup = (() => {
  let overlay = null;
  let resolveAlert = null;
  let resolveConfirm = null;

  const HTML = `
    <div class="popup-overlay" role="presentation" aria-hidden="true">
      <div class="popup-modal" role="dialog" aria-modal="true" aria-labelledby="popup-titulo">
        <h3 id="popup-titulo">Atenção</h3>
        <div class="popup-mensagem"></div>
        <div class="popup-botoes"></div>
        <button class="popup-fechar" aria-label="Fechar">×</button>
      </div>
    </div>
  `;

  function init() {
    if (overlay) return;
    overlay = document.createElement("div");
    overlay.innerHTML = HTML;
    document.body.appendChild(overlay);

    const btnFechar = overlay.querySelector(".popup-fechar");
    const botoes = overlay.querySelector(".popup-botoes");

    overlay.addEventListener("click", (ev) => {
      if (ev.target === overlay || ev.target === btnFechar) fechar();
    });

    document.addEventListener("keydown", (ev) => {
      if (overlay && overlay.style.display === "flex" && ev.key === "Escape") {
        fechar();
      }
    });

    overlay._botoes = botoes;
  }

  function fechar() {
    if (!overlay) return;
    overlay.style.display = "none";
    overlay.setAttribute("aria-hidden", "true");
  }

  function resolverEReset(tipo, valor) {
    fechar();
    // Pequeno atraso para garantir que o DOM atualize antes de qualquer navegação
    setTimeout(() => {
      if (tipo === "alert" && resolveAlert) {
        const r = resolveAlert;
        resolveAlert = null;
        r();
      }
      if (tipo === "confirm" && resolveConfirm) {
        const r = resolveConfirm;
        resolveConfirm = null;
        r(valor);
      }
    }, 50);
  }

  function montarBotoes(tipo, okText, cancelText) {
    const botoes = overlay._botoes;
    botoes.innerHTML = "";

    const ok = document.createElement("button");
    ok.type = "button";
    ok.className = "popup-btn popup-btn-ok";
    ok.textContent = okText || "Ok";
    ok.addEventListener("click", () => {
      resolverEReset(tipo === "alert" ? "alert" : "confirm", tipo === "confirm" ? true : undefined);
    });
    botoes.appendChild(ok);

    if (tipo === "confirm") {
      const cancel = document.createElement("button");
      cancel.type = "button";
      cancel.className = "popup-btn popup-btn-cancel";
      cancel.textContent = cancelText || "Cancelar";
      cancel.addEventListener("click", () => {
        resolverEReset("confirm", false);
      });
      botoes.appendChild(cancel);
    }
  }

  function mostrar(tipo, mensagem, { titulo, okText, cancelText } = {}) {
    init();
    const elTitulo = overlay.querySelector("#popup-titulo");
    const elMsg = overlay.querySelector(".popup-mensagem");
    elTitulo.textContent = titulo || (tipo === "confirm" ? "Confirmação" : "Atenção");
    elMsg.textContent = mensagem;
    overlay.className = "popup-overlay popup-" + tipo;
    montarBotoes(tipo, okText, cancelText);
    overlay.style.display = "flex";
    overlay.setAttribute("aria-hidden", "false");

    const primeiroBotao = overlay.querySelector(".popup-btn");
    if (primeiroBotao) primeiroBotao.focus();

    return new Promise((resolve) => {
      if (tipo === "alert") resolveAlert = resolve;
      else resolveConfirm = resolve;
    });
  }

  return {
    alert(mensagem, opcoes = {}) {
      return mostrar("alert", mensagem, opcoes);
    },

    confirm(mensagem, opcoes = {}) {
      return mostrar("confirm", mensagem, opcoes);
    },

    close() {
      fechar();
    },
  };
})();

window.Popup = Popup;
