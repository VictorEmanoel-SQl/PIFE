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
      "administrador.html": ["admin"],
      "criareventos.html": ["organizador", "admin"],
      "criaratividade.html": ["organizador", "admin"],
      "editareventos.html": ["organizador", "admin"],
      "detalhes-evento-admin.html": ["organizador", "admin"],
      "validacao-presenca.html": ["organizador", "admin"],
      "adicionaradm.html": ["admin"],
      "participante.html": ["participante"],
      "evento-atividades.html": ["participante", "organizador", "admin"],
      "detalhes-evento.html": ["participante", "organizador", "admin"],
      "alterarfoto.html": ["participante", "organizador", "admin"],
      "certificados.html": ["participante", "organizador", "admin"],
      "certificado.html": ["participante", "organizador", "admin"],
      "relatorios.html": ["organizador", "admin"],
    };

    const permitidos = permissoes[pagina];
    if (!permitidos) return true;
    return permitidos.includes(tipo);
  }

  const paginaAtual = window.location.pathname.split("/").pop() || "";

  // Não decidir pelo localStorage: ele pode estar desatualizado depois de
  // outro login (participante/admin) no mesmo navegador. A sessão do servidor
  // é a fonte da verdade.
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

  // Página inicial de cada perfil (usada pelo botão Voltar e pelo perfil).
  window.paginaPainel = function () {
    const tipo = localStorage.getItem("tipoUsuario");
    if (tipo === "admin") return "administrador.html";
    if (tipo === "organizador") return "organizador.html";
    return "participante.html";
  };

  validarSessaoServidor();

  window.addEventListener("pageshow", (evento) => {
    if (evento.persisted) validarSessaoServidor();
  });
})();