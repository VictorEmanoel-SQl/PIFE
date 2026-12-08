// ============================================================================
// perfil-comum.js — foto e menu de perfil nas telas de evento do participante
// Carregar depois de popup.js. Não depende de participante.js (que só existe
// no dashboard e também carrega/eventos/pesquisa).
// ============================================================================

async function carregarPerfil() {
  try {
    const resposta = await fetch("/perfil", {
      credentials: "include",
      cache: "no-store",
    });
    if (!resposta.ok) return;

    const dados = await resposta.json();
    if (!dados.success || !dados.usuario) return;

    const foto = dados.usuario.fotoPerfil || dados.usuario.foto_perfil;
    const img = document.getElementById("fotoPerfilCabecalho");
    const icone = document.getElementById("iconeUsuarioPadraoCabecalho");

    if (!foto) {
      if (img) img.style.display = "none";
      if (icone) icone.style.display = "";
      return;
    }

    if (img) {
      // Se a foto antiga não existir mais, volta ao ícone padrão.
      img.onerror = () => {
        img.style.display = "none";
        if (icone) icone.style.display = "";
      };
      img.src = foto;
      img.style.display = "block";
    }
    if (icone) icone.style.display = "none";
  } catch (erro) {
    console.warn("Não foi possível carregar o perfil:", erro);
  }
}

function abrirPerfil() {
  // Mantém o retorno ao dashboard: se registrar a página de evento aqui,
  // o botão "Voltar" usaria a própria página como destino (loop).
  localStorage.setItem("paginaOrigem", "participante.html");
  const modal = document.getElementById("modalPerfil");
  if (modal) modal.style.display = "flex";
}

// Alias mantido por versões anteriores do HTML.
function abrirPerfilModal() {
  abrirPerfil();
}

function fecharPerfil() {
  const modal = document.getElementById("modalPerfil");
  if (modal) modal.style.display = "none";
}

function fecharPerfilFora(event) {
  if (event.target.id === "modalPerfil") fecharPerfil();
}

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") fecharPerfil();
});

async function sair() {
  if (window.Popup && !(await Popup.confirm("Deseja realmente sair?"))) return;
  try {
    await fetch("/logout", { method: "POST", credentials: "include" });
  } catch (erro) {
    console.warn("Erro ao encerrar sessão:", erro);
  }
  [
    "tipoUsuario",
    "matricula",
    "matriculaLogada",
    "fotoPerfil",
    "paginaOrigem",
  ].forEach((chave) => localStorage.removeItem(chave));
  window.location.href = "login.html";
}

document.addEventListener("DOMContentLoaded", carregarPerfil);
