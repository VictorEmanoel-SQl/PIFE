(function protegerRota() {
    // Aceita tanto 'matriculaLogada' quanto 'matricula' (consistente com o login.js)
    const matricula = localStorage.getItem("matriculaLogada") || localStorage.getItem("matricula");
    const tipo = localStorage.getItem("tipoUsuario"); // "participante" ou "organizador"
    const paginaAtual = window.location.pathname.split("/").pop() || "";

    // Se não estiver logado, manda para o login
    if (!matricula || !tipo) {
        window.location.replace("login.html");
        return;
    }

    // Telas exclusivas de organizador
    const telasOrganizador = ["organizador.html", "criareventos.html", "criaratividade.html"];
    if (telasOrganizador.includes(paginaAtual) && tipo !== "organizador") {
        window.location.replace("participante.html");
        return;
    }

    // Tela exclusiva de participante
    if (paginaAtual === "participante.html" && tipo !== "participante") {
        window.location.replace("organizador.html");
    }
})();