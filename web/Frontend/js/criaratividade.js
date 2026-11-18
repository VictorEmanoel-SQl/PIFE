const imagem = document.getElementById("imagem");
        const preview = document.getElementById("preview");
        const icone = document.querySelector(".area-imagem i");

        imagem.addEventListener("change", function () {
            const arquivo = this.files[0];

            if (arquivo) {
                preview.src = URL.createObjectURL(arquivo);
                preview.style.display = "block";
                icone.style.display = "none";
            }
        });

document.addEventListener('DOMContentLoaded', () => {
        // 1. Captura o evento_id da URL (ex: crairatividade.html?evento_id=5)
        const params = new URLSearchParams(window.location.search);
        const eventoId = params.get('evento_id');

        if (!eventoId) {
            alert("Nenhum evento vinculado. Crie um evento primeiro.");
            window.location.href = "criareventos.html";
            return;
        }

        const formAtividade = document.querySelector('.formulario');

        formAtividade.addEventListener('submit', async (e) => {
            e.preventDefault();

            const dadosAtividade = {
                evento_id: eventoId,
                titulo: document.getElementById('titulo').value.trim(),
                categoria: document.getElementById('categoria').value.trim(),
                organizador: document.getElementById('organizador').value.trim(),
                data_atividade: document.getElementById('data').value,
                hora_inicio: document.getElementById('inicio').value,
                hora_fim: document.getElementById('finaliza').value,
                local_atividade: document.getElementById('local').value.trim(),
                numero_vagas: document.getElementById('vagas').value,
                descricao: document.getElementById('descricao').value.trim()
            };

            try {
                const response = await fetch('/atividades', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(dadosAtividade)
                });

                const resultado = await response.json();

                if (response.ok && resultado.success) {
                    alert(resultado.message);
                    // Pergunta se quer cadastrar outra atividade para o mesmo evento ou finalizar
                    if (confirm("Deseja cadastrar outra atividade para este evento?")) {
                        formAtividade.reset();
                    } else {
                        window.location.href = "organizador.html";
                    }
                } else {
                    alert("Erro: " + (resultado.message || "Não foi possível cadastrar a atividade."));
                }
            } catch (error) {
                console.error("Erro na requisição:", error);
                alert("Erro de comunicação com o servidor.");
            }
        });
    });