// ============================================================================
// alterarfoto.js — alteração da foto de perfil
// Preview com revogação de URL, validação, cancelamento da requisição anterior
// e estado de carregamento no botão Salvar.
// ============================================================================

const LIMITE_IMAGEM_MB = 2;
let controllerFoto = null;

document.addEventListener("DOMContentLoaded", () => {
  const inputFoto = document.getElementById("fotoPerfil");
  const previewFoto = document.getElementById("previewFoto");
  const iconePadrao = document.getElementById("iconeUsuarioPadrao");

  if (inputFoto && previewFoto) {
    inputFoto.addEventListener("change", () => {
      const arquivo = inputFoto.files[0];
      if (!arquivo) return;

      if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(arquivo.type)) {
        Popup.alert("Use uma imagem JPG, PNG, WEBP ou GIF.");
        inputFoto.value = "";
        return;
      }
      if (arquivo.size > LIMITE_IMAGEM_MB * 1024 * 1024) {
        Popup.alert(`A imagem deve ter no máximo ${LIMITE_IMAGEM_MB} MB.`);
        inputFoto.value = "";
        return;
      }

      // Cancela um upload anterior ainda pendente ao selecionar outra foto.
      if (controllerFoto) controllerFoto.abort();

      if (previewFoto.src.startsWith("blob:")) URL.revokeObjectURL(previewFoto.src);
      previewFoto.src = URL.createObjectURL(arquivo);
      previewFoto.style.display = "block";
      if (iconePadrao) iconePadrao.style.display = "none";
    });
  }
});

async function salvarFoto(event) {
  if (event) event.preventDefault();

  const inputFoto = document.getElementById("fotoPerfil");
  if (!inputFoto || !inputFoto.files.length) {
    await Popup.alert("Por favor, selecione uma imagem para a foto de perfil.");
    return;
  }

  const botao = document.querySelector("button.salvar");
  const textoOriginal = botao ? botao.textContent : "Salvar";

  const formData = new FormData();
  formData.append("foto", inputFoto.files[0]);

  // A matrícula vem da sessão no backend; o valor abaixo é apenas informativo.
  const matricula =
    localStorage.getItem("matriculaLogada") || localStorage.getItem("matricula");
  if (matricula) formData.append("matricula", matricula);

  if (controllerFoto) controllerFoto.abort();
  controllerFoto = new AbortController();
  const timer = setTimeout(() => controllerFoto.abort(), 10000);

  if (botao) {
    botao.disabled = true;
    botao.textContent = "Salvando...";
  }

  try {
    const response = await fetch("/alterar-foto", {
      method: "POST",
      credentials: "include", // ENVIA O COOKIE DE SESSÃO
      body: formData,
      signal: controllerFoto.signal,
    });

    const resultado = await response.json();

    if (!response.ok || !resultado.success) {
      throw new Error(resultado.message || "Não foi possível alterar a foto.");
    }

    if (resultado.foto_perfil) {
      localStorage.setItem("fotoPerfil", resultado.foto_perfil);
    }
    await Popup.alert(resultado.message || "Foto de perfil alterada com sucesso!");
    const paginaOrigem = localStorage.getItem("paginaOrigem") || "participante.html";
    window.location.href = paginaOrigem;
  } catch (error) {
    if (error.name === "AbortError") {
      await Popup.alert("O envio demorou demais. Tente novamente.");
    } else {
      console.error("Erro na requisição:", error);
      await Popup.alert(`Erro: ${error.message}`);
    }
  } finally {
    clearTimeout(timer);
    controllerFoto = null;
    if (botao) {
      botao.disabled = false;
      botao.textContent = textoOriginal;
    }
  }
}

    const tipo = localStorage.getItem("tipoUsuario");
    const destinoPadrao = tipo === "organizador" || tipo === "admin" ? "organizador.html" : "participante.html";
    const paginaOrigem = localStorage.getItem("paginaOrigem") || destinoPadrao;

    await Popup.success(resultado.message || "Foto de perfil alterada com sucesso!", {
      titulo: "Foto atualizada!",
      okText: "Voltar ao Painel",
      redirectTo: paginaOrigem,
    });

function voltarInicio() {
  // Retorna exatamente para a conta de origem, nunca para o login.
  const paginaOrigem = localStorage.getItem("paginaOrigem") || "participante.html";
  window.location.href = paginaOrigem;
}
