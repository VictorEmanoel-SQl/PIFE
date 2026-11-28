const matricula = document.getElementById('matricula');
const senha = document.getElementById('senha');
const enviar = document.getElementById('enviar');
const mostrarSenha = document.getElementById('icone-senha');
const iconimg = document.querySelector('.icone-senha img');

mostrarSenha.addEventListener('click', function() {
    if (senha.type === 'password') {
        senha.type = 'text';
        iconimg.src = 'assets/icons/olhoaberto.svg';
    } else {
        senha.type = 'password';
        iconimg.src = 'assets/icons/olhofechado.svg';
    }
});

const botao = document.getElementById('recuperacao-link');
botao.onclick = function() {
    window.location.href = 'redefinirsenha.html';
}

async function fazerLogin() {
    if (matricula.value === '' || senha.value === '') {
        await Popup.alert("Preencha todos os campos");
        return;
    }

    // Desabilita botão durante a requisição (evita cliques duplicados)
    const btnOriginalText = enviar.textContent;
    enviar.disabled = true;
    enviar.textContent = "Entrando...";

    try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 10000);

        const response = await fetch('/login', {
            method: 'POST',
            credentials: 'include', // ENVIA O COOKIE DE SESSÃO
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                matricula: matricula.value,
                senha: senha.value
            }),
            signal: controller.signal,
        });

        clearTimeout(timeoutId);

        const resultado = await response.json();

        if (response.ok && resultado.success) {
            // Salva dados no localStorage com chaves consistentes com o auth-guard
            localStorage.setItem("tipoUsuario", resultado.tipo);
            localStorage.setItem("matricula", resultado.matricula);
            localStorage.setItem("matriculaLogada", resultado.matricula); // chave que o auth-guard espera
            window.location.href = resultado.redirectTo;
        } else {
            await Popup.alert("Erro: " + (resultado.message || "Falha ao realizar login"));
        }
    } catch (error) {
        if (error.name === 'AbortError') {
            await Popup.alert("O login demorou demais para responder. Tente novamente.");
        } else {
            console.error("Erro na requisição:", error);
            await Popup.alert("Erro ao conectar com o servidor.");
        }
    } finally {
        enviar.disabled = false;
        enviar.textContent = btnOriginalText;
    }
}

// Submit com Enter também chama o login (não recarrega a página)
const formLogin = document.querySelector('form');
if (formLogin) {
    formLogin.addEventListener('submit', function(event) {
        event.preventDefault();
        fazerLogin();
    });
}

enviar.addEventListener('click', function(event) {
    event.preventDefault();
    fazerLogin();
});

const criarConta = document.getElementById('criarConta');
criarConta.addEventListener('click', function(event) {
    event.preventDefault();
    window.location.href = '/escolherarea.html';
});

