<<<<<<< HEAD
// ============================================================================
// cadastro.js — cadastro de participante/organizador
// Validação de senha/data, botão bloqueado durante o envio e timeout.
// ============================================================================

document.addEventListener("DOMContentLoaded", () => {
  const formCadastro = document.getElementById("formCadastro");
  if (!formCadastro) {
    console.error("Formulário de cadastro não encontrado na página.");
    return;
  }

  const btnSubmit = formCadastro.querySelector('button[type="submit"]');
  const textoOriginal = btnSubmit ? btnSubmit.textContent : "Cadastrar";

  async function processarCadastro() {
=======
const formCadastro = document.getElementById('formCadastro');

async function processarCadastro() {
>>>>>>> 1b9079c94cba0cd4a2c7874dd3ad2f8820fedc06
    const inputSenhaEl = document.getElementById("ocultar_senha");
    const inputConfirmarEl = document.getElementById("confirmar");
    const inputAnoEl = document.getElementById("ano");

<<<<<<< HEAD
    if (!inputSenhaEl || !inputConfirmarEl || !inputAnoEl) return;

    // Limpa erros anteriores antes de validar tudo de novo.
=======
    // Limpa erros anteriores antes de validar tudo de novo
>>>>>>> 1b9079c94cba0cd4a2c7874dd3ad2f8820fedc06
    inputSenhaEl.setCustomValidity("");
    inputConfirmarEl.setCustomValidity("");
    inputAnoEl.setCustomValidity("");

<<<<<<< HEAD
    const nome = document.getElementById("nome").value.trim();
    const email = document.getElementById("email").value.trim();
    const matricula = document.getElementById("matricula").value.trim();
    const senha = inputSenhaEl.value;
    const confirmarSenha = inputConfirmarEl.value;

    const diaVal = document.getElementById("dia").value.trim();
    const mesVal = document.getElementById("mes").value.trim();
    const anoVal = parseInt(inputAnoEl.value, 10);

    // Data no formato AAAA-MM-DD com zero à esquerda (MySQL DATE estrito).
    const data_nascimento = `${anoVal}-${mesVal.padStart(2, "0")}-${diaVal.padStart(2, "0")}`;

    if (!anoVal || anoVal > 2020) {
      inputAnoEl.setCustomValidity("O ano de nascimento não pode ser maior que 2020.");
      inputAnoEl.reportValidity();
      return;
    }

=======
    const nome = document.getElementById("nome").value;
    const email = document.getElementById("email").value;
    const matricula = document.getElementById("matricula").value;
    const senha = inputSenhaEl.value;
    const confirmarSenha = inputConfirmarEl.value;

    const diaVal = document.getElementById("dia").value;
    const mesVal = document.getElementById("mes").value;
    const anoVal = parseInt(inputAnoEl.value);
    
    // Montagem correta da data de nascimento
    const data_nascimento = `${anoVal}-${mesVal}-${diaVal}`;

    // 1. Validação do Ano de Nascimento (Não pode ser maior que 2020)
    if (anoVal > 2020) {
        inputAnoEl.setCustomValidity("O ano de nascimento não pode ser maior que 2020.");
        inputAnoEl.reportValidity();
        return;
    } else {
        inputAnoEl.setCustomValidity("");
    }

    // 2. Validação de segurança da senha
>>>>>>> 1b9079c94cba0cd4a2c7874dd3ad2f8820fedc06
    const regexMaiuscula = /[A-Z]/;
    const regexEspecial = /[!@#$%^&*(),.?":{}|<>]/;

    if (senha.length < 8) {
<<<<<<< HEAD
      inputSenhaEl.setCustomValidity("A senha deve conter no mínimo 8 caracteres.");
      inputSenhaEl.reportValidity();
      return;
    }
    if (!regexMaiuscula.test(senha)) {
      inputSenhaEl.setCustomValidity("A senha deve conter pelo menos uma letra maiúscula.");
      inputSenhaEl.reportValidity();
      return;
    }
    if (!regexEspecial.test(senha)) {
      inputSenhaEl.setCustomValidity("A senha deve conter pelo menos um caractere especial.");
      inputSenhaEl.reportValidity();
      return;
    }
    if (senha !== confirmarSenha) {
      inputConfirmarEl.setCustomValidity("As senhas não estão iguais");
      inputConfirmarEl.reportValidity();
      return;
    }

    const caminhoAtual = window.location.pathname;
    const endpoint =
      caminhoAtual.includes("Org") || caminhoAtual.toLowerCase().includes("organizador")
        ? "/cadastrar-organizador"
        : "/cadastrar-participante";

    if (btnSubmit) {
      btnSubmit.disabled = true;
      btnSubmit.textContent = "Cadastrando...";
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nome, email, matricula, senha, data_nascimento }),
        signal: controller.signal,
      });

      const resultado = await response.json();

      if (response.ok && resultado.success) {
        alert(resultado.message);
        window.location.href = "/";
      } else {
        alert("Erro: " + (resultado.message || "Não foi possível realizar o cadastro."));
      }
    } catch (error) {
      if (error.name === "AbortError") {
        alert("O cadastro demorou demais para responder. Tente novamente.");
      } else {
        console.error("Erro na requisição:", error);
        alert("Erro de comunicação com o servidor.");
      }
    } finally {
      clearTimeout(timer);
      if (btnSubmit) {
        btnSubmit.disabled = false;
        btnSubmit.textContent = textoOriginal;
      }
    }
  }

  formCadastro.addEventListener("submit", (event) => {
    event.preventDefault();
    processarCadastro();
  });
});
=======
        inputSenhaEl.setCustomValidity("A senha deve conter no mínimo 8 caracteres.");
        inputSenhaEl.reportValidity();
        return;
    }

    if (!regexMaiuscula.test(senha)) {
        inputSenhaEl.setCustomValidity("A senha deve conter pelo menos uma letra maiúscula.");
        inputSenhaEl.reportValidity();
        return;
    }

    if (!regexEspecial.test(senha)) {
        inputSenhaEl.setCustomValidity("A senha deve conter pelo menos um caractere especial (ex: @, #, $, !).");
        inputSenhaEl.reportValidity();
        return;
    }

    inputSenhaEl.setCustomValidity("");

    // 3. Validação se as senhas coincidem
    if (senha !== confirmarSenha) {
        inputConfirmarEl.setCustomValidity("As senhas não estão iguais");
        inputConfirmarEl.reportValidity();
        return;
    }

    inputConfirmarEl.setCustomValidity("");

    // 4. Identificação dinâmica da rota (Participante vs Organizador)
    const caminhoAtual = window.location.pathname;
    let endpoint = "/cadastrar-participante"; // Rota padrão

    if (caminhoAtual.includes("Org") || caminhoAtual.includes("organizador")) {
        endpoint = "/cadastrar-organizador";
    }

    try {
        const response = await fetch(endpoint, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                nome: nome,
                email: email,
                matricula: matricula,
                senha: senha,
                data_nascimento: data_nascimento
            }),
        });

        const resultado = await response.json();

        if (response.ok && resultado.success) {
            alert(resultado.message); 
            window.location.href = "/"; 
        } else {
            alert("Erro: " + (resultado.message || "Não foi possível realizar o cadastro."));
        }
    } catch (error) {
        console.error("Erro na requisição:", error);
        alert("Erro de comunicação com o servidor.");
    }
}

if (formCadastro) {
    formCadastro.addEventListener('submit', function(event) {
        event.preventDefault(); 
        processarCadastro();
    });
} else {
    console.error("Formulário de cadastro não encontrado na página.");
}
>>>>>>> 1b9079c94cba0cd4a2c7874dd3ad2f8820fedc06
