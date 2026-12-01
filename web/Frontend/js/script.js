document.addEventListener('DOMContentLoaded', () => {

    // 1. Sistema de Pesquisa
    const inputPesquisa = document.querySelector('.pesquisa input');
    const btnPesquisa = document.querySelector('.pesquisa button');

    function executarPesquisa() {
        const termo = inputPesquisa.value.trim();

        if (termo !== "") {
            console.log(`Buscando por: ${termo}`);
        }
    }

    if (btnPesquisa && inputPesquisa) {
        btnPesquisa.addEventListener('click', executarPesquisa);

        inputPesquisa.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                executarPesquisa();
            }
        });
    }

    // 2. Navegação do Menu Lateral
    const menuLinks = document.querySelectorAll('.menu nav a');
    const tituloPagina = document.querySelector('.conteudo h1');
    const textoEstadoVazio = document.querySelector('.estado-vazio p');

    // Configuração dos textos para cada aba
    const conteudosAbas = {
        "Eventos": {
            titulo: "Eventos mais recentes",
            vazio: "NÃO HÁ NENHUM EVENTO"
        },

        "Meus eventos": {
            titulo: "Meus eventos criados",
            vazio: "VOCÊ AINDA NÃO CRIOU NENHUM EVENTO"
        },

        "Criar novo evento": {
            titulo: "Criar novo evento",
            vazio: "ÁREA DE CRIAÇÃO DE EVENTOS"
        },

        "Solicitações": {
            titulo: "Solicitações",
            vazio: "VOCÊ NÃO POSSUI NENHUMA SOLICITAÇÃO"
        },

        "Certificados": {
            titulo: "Meus certificados",
            vazio: "VOCÊ AINDA NÃO POSSUI CERTIFICADOS"
        },

        "Minhas inscrições": {
            titulo: "Minhas inscrições",
            vazio: "VOCÊ NÃO ESTÁ INSCRITO EM NENHUM EVENTO"
        }
    };

    menuLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();

            // Remove a classe ativo de todos os links
            menuLinks.forEach(l => l.classList.remove('ativo'));

            // Ativa somente o link clicado
            link.classList.add('ativo');

            // Identifica a aba pelo texto
            const textoCompleto = link.textContent.trim();

            let chaveAba = "Eventos";

            if (textoCompleto.includes("Meus eventos")) {
                chaveAba = "Meus eventos";
            }

            else if (textoCompleto.includes("Criar novo evento")) {
                chaveAba = "Criar novo evento";
            }

            else if (textoCompleto.includes("Solicitações")) {
                chaveAba = "Solicitações";
            }

            else if (textoCompleto.includes("Certificados")) {
                chaveAba = "Certificados";
            }

            else if (textoCompleto.includes("Minhas inscrições")) {
                chaveAba = "Minhas inscrições";
            }

            // Atualiza o título e a mensagem da página
            if (conteudosAbas[chaveAba]) {
                if (tituloPagina) {
                    tituloPagina.textContent =
                        conteudosAbas[chaveAba].titulo;
                }

                if (textoEstadoVazio) {
                    textoEstadoVazio.textContent =
                        conteudosAbas[chaveAba].vazio;
                }
            }
        });
    });

    // 3. Botão Voltar ao Topo
    const btnVoltarTopo = document.querySelector('.voltar-topo');

    if (btnVoltarTopo) {
        window.addEventListener('scroll', () => {
            if (window.scrollY > 250) {
                btnVoltarTopo.style.display = 'block';
            } else {
                btnVoltarTopo.style.display = 'none';
            }
        });

        // Oculta o botão ao carregar a página no topo
        if (window.scrollY <= 250) {
            btnVoltarTopo.style.display = 'none';
        }
    }

});

// 4. Modal do Perfil
function abrirPerfil() {
    const modal = document.getElementById("modalPerfil");

    modal.style.display = "flex";
}

function fecharPerfil() {
    const modal = document.getElementById("modalPerfil");

    modal.style.display = "none";
}

function fecharPerfilFora(event) {
    if (event.target.id === "modalPerfil") {
        fecharPerfil();
    }
}

// Fecha o modal com a tecla ESC
document.addEventListener("keydown", function(event) {
    if (event.key === "Escape") {
        fecharPerfil();
    }
});

// 5. Sair
function sair() {
    const confirmar = confirm("Deseja realmente sair?");

    if (confirmar) {
        window.location.href = "index.html";
    }
}