        // Base simulada de usuários
        const contasCadastradas = [
            {
                nome: "Danielly Lima Borges",
                email: "daniellyborges@prof.ifce.edu.br",
                tipo: "Professor/organizador"
            }
        ];

        const emailInput = document.getElementById("emailInput");

        const stateFound = document.getElementById("stateFound");
        const stateNotFound = document.getElementById("stateNotFound");

        const alertFound = document.getElementById("alertFound");
        const alertNotFound = document.getElementById("alertNotFound");

        const footerActions = document.getElementById("footerActions");

        // Verifica a conta digitada
        function verificarConta() {

            const emailDigitado = emailInput.value.trim().toLowerCase();

            if (emailDigitado === "") {
                mostrarTelaInicial();
                return;
            }

            const usuario = contasCadastradas.find(
                u => u.email.toLowerCase() === emailDigitado
            );

            if (usuario) {
                mostrarContaEncontrada(usuario);
            } else {
                mostrarContaNaoEncontrada();
            }
        }

        // Conta encontrada
        function mostrarContaEncontrada(usuario) {

            stateFound.innerHTML = `
                <p class="user-detail">Nome: ${usuario.nome}</p>
                <p class="user-detail">E-mail: ${usuario.email}</p>
                <p class="user-detail">Tipo atual: ${usuario.tipo}</p>

                <span class="badge-found">
                    Conta encontrada
                </span>
            `;

            stateFound.classList.remove("hidden");
            alertFound.classList.remove("hidden");
            footerActions.classList.remove("hidden");

            stateNotFound.classList.add("hidden");
            alertNotFound.classList.add("hidden");
        }

        // Conta não encontrada
        function mostrarContaNaoEncontrada() {

            stateFound.classList.add("hidden");
            alertFound.classList.add("hidden");
            footerActions.classList.add("hidden");

            stateNotFound.classList.remove("hidden");
            alertNotFound.classList.remove("hidden");
        }

        // Campo vazio
        function mostrarTelaInicial() {

            stateFound.classList.add("hidden");
            stateNotFound.classList.add("hidden");

            alertFound.classList.add("hidden");
            alertNotFound.classList.add("hidden");

            footerActions.classList.add("hidden");
        }

        // Verifica enquanto digita
        emailInput.addEventListener("input", verificarConta);

        // Botão cancelar
        document.querySelector(".btn-cancelar").addEventListener("click", () => {
            emailInput.value = "";
            mostrarTelaInicial();
        });

        // Botão adicionar
        document.querySelector(".btn-adicionar").addEventListener("click", () => {
            alert("Administrador adicionado com sucesso!");
        });

        // Botão cadastre
        document.querySelector(".btn-cadastre").addEventListener("click", () => {
            window.location.href = "cadastro.html";
        });

        // Verifica ao abrir a página
        verificarConta();