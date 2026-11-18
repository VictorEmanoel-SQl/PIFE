// ============================================================
// alterarfoto.js — tela de alteração de foto de perfil
// ============================================================

console.log("alterarfoto.js carregado com sucesso!");

document.addEventListener('DOMContentLoaded', () => {
    const inputFoto = document.getElementById('fotoPerfil');
    const previewFoto = document.getElementById('previewFoto');
    const iconePadrao = document.getElementById('iconeUsuarioPadrao');

    // Pré-visualização da imagem selecionada
    if (inputFoto && previewFoto) {
        inputFoto.addEventListener('change', function () {
            const arquivo = this.files[0];
            if (arquivo) {
                const urlImagem = URL.createObjectURL(arquivo);
                previewFoto.src = urlImagem;
                previewFoto.style.display = "block";
                
                // Oculta o ícone padrão se ele existir na tela
                if (iconePadrao) {
                    iconePadrao.style.display = "none";
                }
            }
        });
    }
});

async function salvarFoto(event) {
    if (event) event.preventDefault();

    const inputFoto = document.getElementById('fotoPerfil');
    if (!inputFoto || inputFoto.files.length === 0) {
        alert("Por favor, selecione uma imagem para a foto de perfil.");
        return;
    }

    const formData = new FormData();
    formData.append('foto', inputFoto.files[0]);

    const matriculaUsuario = localStorage.getItem("matriculaLogada");
    if (matriculaUsuario) {
        formData.append('matricula', matriculaUsuario);
    }

    try {
        const response = await fetch('/alterar-foto', {
            method: 'POST',
            body: formData
        });

        const resultado = await response.json();

        if (response.ok && resultado.success) {
            alert(resultado.message || "Foto de perfil alterada com sucesso!");
            
            // Retorna EXATAMENTE para o painel de origem exato (Participante X, Y ou Organizador)
            const paginaOrigem = localStorage.getItem("paginaOrigem") || "participante.html";
            window.location.href = paginaOrigem;
        } else {
            alert("Erro: " + (resultado.message || "Não foi possível alterar a foto."));
        }
    } catch (error) {
        console.error("Erro na requisição:", error);
        alert("Erro de comunicação com o servidor.");
    }
}

function voltarInicio() {
    // Retorna EXATAMENTE para a página/conta exata ao cancelar, NUNCA pro login
    const paginaOrigem = localStorage.getItem("paginaOrigem") || "participante.html";
    window.location.href = paginaOrigem;
}