console.log("senhareset.js carregado com sucesso!");

// Restringe a entrada de matrícula apenas para números (8 a 14 dígitos)
document.addEventListener('DOMContentLoaded', () => {
    const inputMatricula = document.getElementById('matricula');
    if (inputMatricula) {
        inputMatricula.addEventListener('input', (e) => {
            e.target.value = e.target.value.replace(/\D/g, "").slice(0, 14);
        });
    }
});

function senha() {
    const inputSenha = document.getElementById('novaSenha');
    if (!inputSenha) return;

    const valor = inputSenha.value;
    const elEspecial = document.getElementById('simboloEspecial');
    const elMaiuscula = document.getElementById('letraMaiuscula');
    const elQuantidade = document.getElementById('quantidade');

    const temEspecial = /[!@#$%^&*(),.?":{}|<>]/;
    const temMaiuscula = /[A-Z]/;
    const temTamanhoMinimo = valor.length >= 8;

    if (elEspecial) elEspecial.classList.toggle('requisito-ok', temEspecial.test(valor));
    if (elMaiuscula) elMaiuscula.classList.toggle('requisito-ok', temMaiuscula.test(valor));
    if (elQuantidade) elQuantidade.classList.toggle('requisito-ok', temTamanhoMinimo);
}

function mostrarSenha(idInput, idOlho) {
    const input = document.getElementById(idInput);
    const olho = document.getElementById(idOlho);

    if (!input || !olho) return;
    if (input.type === 'password') {
        input.type = 'text';
        olho.textContent = '.';
    } else {
        input.type = 'password';
        olho.textContent = '◉';
    }
}

async function salvarSenha(event) {
    if (event) event.preventDefault(); 

    const inputMatricula = document.getElementById('matricula');
    const inputNova = document.getElementById('novaSenha');
    const inputConfirmar = document.getElementById('confirmarSenha');

    if (!inputMatricula || !inputNova || !inputConfirmar) {
        await Popup.alert("Erro no formulário: Campos de entrada não foram encontrados.");
        return;
    }

    const matricula = inputMatricula.value.trim();
    const novaSenha = inputNova.value;
    const confirmarSenha = inputConfirmar.value;

    if (!/^\d{8,14}$/.test(matricula)) {
        await Popup.alert("ERRO: A matrícula deve conter entre 8 e 14 dígitos numéricos.");
        return;
    }

    const temEspecial = /[!@#$%^&*(),.?":{}|<>]/;
    const temMaiuscula = /[A-Z]/;
    const temTamanhoMinimo = novaSenha.length >= 8;

    if (!temTamanhoMinimo) {
        await Popup.alert("ERRO: A senha precisa ter no mínimo 8 caracteres!");
        return;
    }

    if (!temMaiuscula.test(novaSenha)) {
        await Popup.alert("ERRO: A senha precisa ter pelo menos uma letra maiúscula (A - Z)!");
        return;
    }

    if (!temEspecial.test(novaSenha)) {
        await Popup.alert("ERRO: A senha precisa ter pelo menos um caractere especial (@ $ % !)!");
        return;
    }

    if (novaSenha !== confirmarSenha) {
        await Popup.alert("ERRO: As senhas não coincidem. Digite novamente.");
        return;
    }

    const botao = document.querySelector('.btn-salvar');
    const textoOriginal = botao ? botao.textContent : 'Salvar';
    if (botao) {
        botao.disabled = true;
        botao.textContent = 'Salvando...';
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);

    try {
        const response = await fetch('/reset-senha', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                matricula: matricula,
                novaSenha: novaSenha
            }),
            signal: controller.signal
        });

        const resultado = await response.json();

        if (response.ok && resultado.success) {
            await Popup.alert(resultado.message);
            window.location.href = '/';
        } else {
            await Popup.alert("Erro: " + (resultado.message || "Não foi possível redefinir a senha."));
        }
    } catch (error) {
        if (error.name === 'AbortError') {
            await Popup.alert("A operação demorou demais. Tente novamente.");
        } else {
            console.error("Erro na requisição:", error);
            await Popup.alert("Erro de comunicação com o servidor.");
        }
    } finally {
        clearTimeout(timer);
        if (botao) {
            botao.disabled = false;
            botao.textContent = textoOriginal;
        }
    }
}

function obterDestinoRetorno() {
    const logado = localStorage.getItem("matriculaLogada") || localStorage.getItem("matricula");
    const origem = localStorage.getItem("paginaOrigem");
    if (logado && origem) return origem;
    return "login.html";
}

// Dentro de salvarSenha(), no if (response.ok && resultado.success):
if (response.ok && resultado.success) {
    const destino = obterDestinoRetorno();
    await Popup.success(resultado.message, {
        titulo: "Senha atualizada!",
        okText: destino === "login.html" ? "Ir para o Login" : "Voltar ao Painel",
        redirectTo: destino,
    });
    return;
} else {
    await Popup.error(resultado.message || "Não foi possível redefinir a senha.");
}

// E no final do arquivo:
function voltarInicio() {
    window.location.href = obterDestinoRetorno();
}