const formCadastro = document.getElementById('formCadastro');

async function processarCadastro() {
    const inputSenhaEl = document.getElementById("ocultar_senha");
    const inputConfirmarEl = document.getElementById("confirmar");
    const inputAnoEl = document.getElementById("ano");

    // Limpa erros anteriores antes de validar tudo de novo
    inputSenhaEl.setCustomValidity("");
    inputConfirmarEl.setCustomValidity("");
    inputAnoEl.setCustomValidity("");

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
    const regexMaiuscula = /[A-Z]/;
    const regexEspecial = /[!@#$%^&*(),.?":{}|<>]/;

    if (senha.length < 8) {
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