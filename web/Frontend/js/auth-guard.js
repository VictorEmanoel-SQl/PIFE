(function protegerRota() {
    // Aceita tanto 'matriculaLogada' quanto 'matricula' (consistente com o login.js)
    const matricula = (localStorage.getItem("matriculaLogada") || localStorage.getItem("matricula") || "").trim();
    const tipo = (localStorage.getItem("tipoUsuario") || "").trim(); // "participante", "organizador" ou "admin"
    const paginaAtual = window.location.pathname.split("/").pop() || "";

    // Se não estiver logado, manda para o login
    if (!matricula || !tipo) {
        window.location.replace("login.html");
        return;
    }

    // Telas exclusivas de organizador ou admin
    const telasOrganizador = ["organizador.html", "criareventos.html", "criaratividade.html"];
    if (telasOrganizador.includes(paginaAtual)) {
        if (tipo === "organizador" || tipo === "admin") {
            // Está logado como organizador/admin: pode acessar
            return;
        }
        // Participante tentando acessar tela de organizador -> vai para sua própria tela
        window.location.replace("participante.html");
        return;
    }

    // Tela exclusiva de administrador
    if (paginaAtual === "adicionaradm.html" && tipo !== "admin") {
        window.location.replace("organizador.html");
        return;
    }

    // Tela exclusiva de participante
    if (paginaAtual === "participante.html" && tipo !== "participante") {
        window.location.replace("organizador.html");
    }
})();