document.addEventListener("DOMContentLoaded", () => {
  const btnProximo = document.getElementById("btnProximo");
  const btnVoltar = document.getElementById("btnVoltar");

  if (btnProximo) {
    btnProximo.addEventListener("click", () => {
      const radioSelecionado = document.querySelector(
        'input[name="tipoUsuario"]:checked',
      );

      if (!radioSelecionado) {
        Popup.alert(
          "Por favor, selecione um tipo de usuário antes de continuar.",
        );
        return;
      }

      if (radioSelecionado.value === "participante") {
        window.location.href = "cadastroPart.html";
      } else if (radioSelecionado.value === "organizador") {
        window.location.href = "cadastroOrg.html";
      }
    });
  }

  if (btnVoltar) {
    btnVoltar.addEventListener("click", () => {
      window.location.href = "login.html";
    });
  }
});
