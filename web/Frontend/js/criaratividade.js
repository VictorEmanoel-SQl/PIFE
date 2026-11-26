<<<<<<< HEAD
// ============================================================================
// criaratividade.js — cadastro de atividade vinculada a um evento
// Preview, validação, optimistic UI com rollback e timeout.
// ============================================================================

document.addEventListener("DOMContentLoaded", () => {
  const imagem = document.getElementById("imagem");
  const preview = document.getElementById("preview");
  const icone = document.querySelector(".area-imagem i");
  const formAtividade = document.querySelector(".formulario");

  if (imagem && preview) {
    imagem.addEventListener("change", () => {
      const arquivo = imagem.files[0];
      if (!arquivo) return;
      if (!arquivo.type.startsWith("image/")) {
        alert("Selecione um arquivo de imagem.");
        imagem.value = "";
        return;
      }
      if (preview.src.startsWith("blob:")) URL.revokeObjectURL(preview.src);
      preview.src = URL.createObjectURL(arquivo);
      preview.style.display = "block";
      if (icone) icone.style.display = "none";
    });
  }

  const params = new URLSearchParams(window.location.search);
  const eventoId = params.get("evento_id");

  if (!eventoId) {
    alert("Nenhum evento vinculado. Crie um evento primeiro.");
    window.location.href = "criareventos.html";
    return;
  }

  if (!formAtividade) {
    console.error("Formulário de atividade não encontrado na página.");
    return;
  }

  const btnSubmit = formAtividade.querySelector('button[type="submit"]');
  const textoOriginal = btnSubmit ? btnSubmit.textContent : "Cadastrar";

  function adicionarCardPendente(titulo) {
    const card = document.createElement("div");
    card.className = "card-pendente";
    card.setAttribute("aria-live", "polite");
    card.innerHTML = `
      <span class="spinner" aria-hidden="true"></span>
      <span><strong>${titulo || "Nova atividade"}</strong> — enviando...</span>`;
    formAtividade.insertBefore(card, formAtividade.querySelector(".botoes"));
    return card;
  }

  formAtividade.addEventListener("submit", async (e) => {
    e.preventDefault();

    const dadosAtividade = {
      evento_id: eventoId,
      titulo: document.getElementById("titulo").value.trim(),
      categoria: document.getElementById("categoria").value.trim(),
      organizador: document.getElementById("organizador").value.trim(),
      data_atividade: document.getElementById("data").value,
      hora_inicio: document.getElementById("inicio").value,
      hora_fim: document.getElementById("finaliza").value,
      local_atividade: document.getElementById("local").value.trim(),
      numero_vagas: document.getElementById("vagas").value,
      descricao: document.getElementById("descricao").value.trim(),
    };

    const cardPendente = adicionarCardPendente(dadosAtividade.titulo);
    if (btnSubmit) {
      btnSubmit.disabled = true;
      btnSubmit.textContent = "Cadastrando...";
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);

    try {
      const response = await fetch("/atividades", {
        method: "POST",
        credentials: "include", // envia o cookie de sessão
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(dadosAtividade),
        signal: controller.signal,
      });

      const resultado = await response.json();

      if (!response.ok || !resultado.success) {
        throw new Error(resultado.message || "Não foi possível cadastrar a atividade.");
      }

      cardPendente.remove();
      if (confirm("Deseja cadastrar outra atividade para este evento?")) {
        formAtividade.reset();
      } else {
        window.location.href = "organizador.html";
      }
    } catch (error) {
      // Rollback do card otimista.
      cardPendente.remove();
      if (error.name === "AbortError") {
        alert("O cadastro demorou demais. Tente novamente.");
      } else {
        console.error("Erro na requisição:", error);
        alert(`Erro: ${error.message}`);
      }
    } finally {
      clearTimeout(timer);
      if (btnSubmit) {
        btnSubmit.disabled = false;
        btnSubmit.textContent = textoOriginal;
      }
    }
  });
});
=======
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
>>>>>>> 1b9079c94cba0cd4a2c7874dd3ad2f8820fedc06
