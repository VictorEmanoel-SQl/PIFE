// ============================================================================
// auth-guard.js — proteção de rotas + validação da sessão real no servidor
// ============================================================================

(function protegerRota() {
  const CHAVES_AUTH = [
    "tipoUsuario",
    "matricula",
    "matriculaLogada",
    "fotoPerfil",
    "paginaOrigem",
  ];

  function limparDadosLocais() {
    CHAVES_AUTH.forEach((chave) => localStorage.removeItem(chave));
  }

  function bloquearAcesso(motivo) {
    if (motivo === "login_necessario") {
      limparDadosLocais();
    }
    window.location.replace(`login.html?aviso=${encodeURIComponent(motivo)}`);
  }

  function perfilPodeAcessar(pagina, tipo) {
    const permissoes = {
      "organizador.html": ["organizador", "admin"],
      "criareventos.html": ["organizador", "admin"],
      "criaratividade.html": ["organizador", "admin"],
      "adicionaradm.html": ["admin"],
      "index.html": ["admin"],
      "participante.html": ["participante"],
      "alterarfoto.html": ["participante", "organizador", "admin"],
    };

    const permitidos = permissoes[pagina];
    if (!permitidos) return true;
    return permitidos.includes(tipo);
  }

  const paginaAtual = window.location.pathname.split("/").pop() || "";

  const matriculaLocal = (
    localStorage.getItem("matriculaLogada") ||
    localStorage.getItem("matricula") ||
    ""
  ).trim();
  const tipoLocal = (localStorage.getItem("tipoUsuario") || "").trim();

  if (!matriculaLocal || !tipoLocal) {
    bloquearAcesso("login_necessario");
    return;
  }

  if (!perfilPodeAcessar(paginaAtual, tipoLocal)) {
    bloquearAcesso("acesso_negado");
    return;
  }

  async function validarSessaoServidor() {
    try {
      const resp = await fetch("/sessao", {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      });

      if (!resp.ok) {
        bloquearAcesso("login_necessario");
        return;
      }

      const dados = await resp.json();
      if (!dados.autenticado || !dados.usuario || !dados.usuario.tipo) {
        bloquearAcesso("login_necessario");
        return;
      }

      localStorage.setItem("tipoUsuario", dados.usuario.tipo);
      localStorage.setItem("matricula", dados.usuario.matricula);
      localStorage.setItem("matriculaLogada", dados.usuario.matricula);

      if (!perfilPodeAcessar(paginaAtual, dados.usuario.tipo)) {
        bloquearAcesso("acesso_negado");
      }
    } catch (erro) {
      console.error("Falha ao verificar sessão:", erro);
    }
  }

  validarSessaoServidor();

  window.addEventListener("pageshow", (evento) => {
    if (evento.persisted) validarSessaoServidor();
  });
})();