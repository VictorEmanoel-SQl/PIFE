// ============================================================================
// popup.js — sistema de pop-ups centralizados com suporte a redirecionamento
// ============================================================================

const Popup = (() => {
  let overlay = null;
  let resolverAtual = null;
  let modoAtual = "alert";
  let opcoesAtuais = {};

  const ICONES = {
    success: "✓",
    error: "!",
    alert: "!",
    confirm: "?",
  };

  const TITULOS_PADRAO = {
    success: "Sucesso!",
    error: "Erro",
    alert: "Atenção",
    confirm: "Confirmação",
  };

  function init() {
    if (overlay) return;

    overlay = document.createElement("div");
    overlay.className = "popup-overlay";
    overlay.setAttribute("role", "presentation");
    overlay.setAttribute("aria-hidden", "true");

    // Garantia inline para NUNCA cair no final da página mesmo com cache antigo de CSS
    Object.assign(overlay.style, {
      position: "fixed",
      inset: "0",
      width: "100vw",
      height: "100vh",
      zIndex: "999999",
      display: "none",
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: "rgba(0, 0, 0, 0.55)",
      padding: "20px",
    });

    overlay.innerHTML = `
      <div class="popup-modal" role="dialog" aria-modal="true" aria-labelledby="popup-titulo">
        <button type="button" class="popup-fechar" aria-label="Fechar">×</button>
        <div class="popup-icone" aria-hidden="true">!</div>
        <h3 id="popup-titulo">Atenção</h3>
        <div class="popup-mensagem"></div>
        <div class="popup-botoes"></div>
      </div>
    `;

    document.body.appendChild(overlay);

    const modal = overlay.querySelector(".popup-modal");
    const btnFechar = overlay.querySelector(".popup-fechar");

    // Clicar no X ou no fundo escuro fecha e resolve a Promise sem travar
    overlay.addEventListener("click", (ev) => {
      if (ev.target === overlay || ev.target === btnFechar) {
        finalizar(modoAtual === "confirm" ? false : true);
      }
    });

    // Se houver redirecionamento (ou clique no card habilitado), clicar no próprio pop-up também confirma e redireciona
    modal.addEventListener("click", (ev) => {
      if (
        modoAtual !== "confirm" &&
        (opcoesAtuais.redirectTo || opcoesAtuais.clicarNoCard) &&
        !ev.target.closest("button")
      ) {
        finalizar(true);
      }
    });

    document.addEventListener("keydown", (ev) => {
      if (!overlay || overlay.style.display !== "flex") return;
      if (ev.key === "Escape") {
        finalizar(modoAtual === "confirm" ? false : true);
      }
    });
  }

  function finalizar(valor) {
    if (!overlay) return;
    overlay.style.display = "none";
    overlay.classList.remove("popup-aberto");
    overlay.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";

    const callback = resolverAtual;
    const destino = opcoesAtuais.redirectTo;
    const deveRedirecionar = destino && (modoAtual !== "confirm" || valor === true);

    resolverAtual = null;
    opcoesAtuais = {};

    setTimeout(() => {
      if (callback) callback(valor);
      if (deveRedirecionar) {
        window.location.href = destino;
      }
    }, 40);
  }

  function montarBotoes(tipo, okText, cancelText) {
    const botoes = overlay.querySelector(".popup-botoes");
    botoes.innerHTML = "";

    if (tipo === "confirm") {
      const cancel = document.createElement("button");
      cancel.type = "button";
      cancel.className = "popup-btn popup-btn-cancel";
      cancel.textContent = cancelText || "Cancelar";
      cancel.addEventListener("click", () => finalizar(false));
      botoes.appendChild(cancel);
    }

    const ok = document.createElement("button");
    ok.type = "button";
    ok.className = "popup-btn popup-btn-ok";
    ok.textContent = okText || "Ok";
    ok.addEventListener("click", () => finalizar(true));
    botoes.appendChild(ok);
  }

  function mostrar(tipo, mensagem, opcoes = {}) {
    init();

    // Se havia um pop-up anterior aberto, encerra antes de abrir o novo
    if (resolverAtual) {
      const r = resolverAtual;
      resolverAtual = null;
      r(false);
    }

    modoAtual = tipo;
    opcoesAtuais = opcoes;

    const modal = overlay.querySelector(".popup-modal");
    const elIcone = overlay.querySelector(".popup-icone");
    const elTitulo = overlay.querySelector("#popup-titulo");
    const elMsg = overlay.querySelector(".popup-mensagem");

    elIcone.textContent = ICONES[tipo] || "!";
    elTitulo.textContent = opcoes.titulo || TITULOS_PADRAO[tipo] || "Atenção";
    elMsg.textContent = mensagem;

    overlay.className = `popup-overlay popup-aberto popup-${tipo}`;
    modal.classList.toggle(
      "popup-clicavel",
      Boolean(tipo !== "confirm" && (opcoes.redirectTo || opcoes.clicarNoCard))
    );

    montarBotoes(tipo, opcoes.okText, opcoes.cancelText);

    overlay.style.display = "flex";
    overlay.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";

    const btnOk = overlay.querySelector(".popup-btn-ok");
    if (btnOk) btnOk.focus();

    return new Promise((resolve) => {
      resolverAtual = resolve;
    });
  }

  return {
    alert(mensagem, opcoes = {}) {
      // Detecta automaticamente mensagens de erro caso chamem Popup.alert("Erro: ...")
      const texto = String(mensagem || "");
      const tipo = /^erro\b/i.test(texto) ? "error" : opcoes.tipo || "alert";
      return mostrar(tipo, mensagem, opcoes);
    },

    success(mensagem, opcoes = {}) {
      return mostrar("success", mensagem, opcoes);
    },

    error(mensagem, opcoes = {}) {
      return mostrar("error", mensagem, opcoes);
    },

    confirm(mensagem, opcoes = {}) {
      return mostrar("confirm", mensagem, opcoes);
    },

    close() {
      finalizar(false);
    },
  };
})();

window.Popup = Popup;