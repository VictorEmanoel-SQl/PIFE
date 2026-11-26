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

<<<<<<< HEAD
const botao = document.getElementById('recuperacao-link');
botao.onclick = function() {
    window.location.href = 'redefinirsenha.html';
}
=======
  const botao = document.getElementById('recuperacao-link');
  botao.onclick = function() {
    window.location.href = 'redefinirsenha.html';
  }
>>>>>>> 1b9079c94cba0cd4a2c7874dd3ad2f8820fedc06

async function fazerLogin() {
    if (matricula.value === '' || senha.value === '') {
        alert("Preencha todos os campos");
        return;
    }

<<<<<<< HEAD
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
=======
    

    try {
        const response = await fetch('/login', {
            method: 'POST',
>>>>>>> 1b9079c94cba0cd4a2c7874dd3ad2f8820fedc06
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                matricula: matricula.value,
                senha: senha.value
<<<<<<< HEAD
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
=======
            })
        });

        const resultado = await response.json();

        if (response.ok && resultado.success) {
            // Salva o tipo e dados úteis no navegador se precisar usar na dashboard
            localStorage.setItem("tipoUsuario", resultado.tipo);
            
>>>>>>> 1b9079c94cba0cd4a2c7874dd3ad2f8820fedc06
            window.location.href = resultado.redirectTo;
        } else {
            alert("Erro: " + (resultado.message || "Falha ao realizar login"));
        }
    } catch (error) {
<<<<<<< HEAD
        if (error.name === 'AbortError') {
            alert("O login demorou demais para responder. Tente novamente.");
        } else {
            console.error("Erro na requisição:", error);
            alert("Erro ao conectar com o servidor.");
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

=======
        console.error("Erro na requisição:", error);
        alert("Erro ao conectar com o servidor.");
    }
}

>>>>>>> 1b9079c94cba0cd4a2c7874dd3ad2f8820fedc06
enviar.addEventListener('click', function(event) {
    event.preventDefault();
    fazerLogin();
});

const criarConta = document.getElementById('criarConta');
criarConta.addEventListener('click', function(event) {
    event.preventDefault();
    window.location.href = '/escolherarea.html';
});

