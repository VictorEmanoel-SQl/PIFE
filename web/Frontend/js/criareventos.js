<<<<<<< HEAD
// ============================================================================
// criareventos.js — criação de evento com imagem
// Preview, validação no cliente, optimistic UI com rollback e timeout.
// ============================================================================

const LIMITE_IMAGEM_MB = 2;
const TIPOS_IMAGEM = ["image/jpeg", "image/png", "image/webp", "image/gif"];

document.addEventListener("DOMContentLoaded", () => {
  const imagem = document.getElementById("imagem");
  const preview = document.getElementById("preview");
  const icone = document.querySelector(".area-imagem i");
  const form = document.getElementById("formEvento");

  // Pré-visualização (com limpeza da URL de objeto para não vazar memória).
  if (imagem && preview) {
    imagem.addEventListener("change", () => {
      const arquivo = imagem.files[0];
      if (!arquivo) return;

      if (!TIPOS_IMAGEM.includes(arquivo.type)) {
        alert("Use uma imagem JPG, PNG, WEBP ou GIF.");
        imagem.value = "";
        return;
      }
      if (arquivo.size > LIMITE_IMAGEM_MB * 1024 * 1024) {
        alert(`A imagem deve ter no máximo ${LIMITE_IMAGEM_MB} MB.`);
        imagem.value = "";
        return;
      }

      if (preview.src.startsWith("blob:")) URL.revokeObjectURL(preview.src);
      preview.src = URL.createObjectURL(arquivo);
      preview.style.display = "block";
      if (icone) icone.style.display = "none";
    });
  }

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

document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("formEvento");

>>>>>>> 1b9079c94cba0cd4a2c7874dd3ad2f8820fedc06
  if (!form) {
    console.error("Formulário de criação de evento não encontrado na página.");
    return;
  }

<<<<<<< HEAD
  const btnSubmit = form.querySelector('button[type="submit"]');
  const textoOriginal = btnSubmit ? btnSubmit.textContent : "Criar Evento";

  // Card otimista: aparece na hora e é removido se o servidor falhar (rollback).
  function adicionarCardPendente(titulo) {
    const card = document.createElement("div");
    card.className = "card-pendente";
    card.setAttribute("aria-live", "polite");
    card.innerHTML = `
      <span class="spinner" aria-hidden="true"></span>
      <span><strong>${titulo || "Novo evento"}</strong> — enviando...</span>`;
    form.insertBefore(card, form.querySelector(".botoes"));
    return card;
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const arquivoImagem = imagem && imagem.files[0];
=======
  form.addEventListener("submit", async (event) => {
    event.preventDefault(); // impede o submit nativo do formulário

    const arquivoImagem = document.getElementById("imagem").files[0];

>>>>>>> 1b9079c94cba0cd4a2c7874dd3ad2f8820fedc06
    if (!arquivoImagem) {
      alert("Envie a imagem do evento.");
      return;
    }
<<<<<<< HEAD
    if (!TIPOS_IMAGEM.includes(arquivoImagem.type)) {
      alert("Formato de imagem inválido. Use JPG, PNG, WEBP ou GIF.");
      return;
    }
    if (arquivoImagem.size > LIMITE_IMAGEM_MB * 1024 * 1024) {
      alert(`A imagem deve ter no máximo ${LIMITE_IMAGEM_MB} MB.`);
      return;
    }

    const titulo = document.getElementById("titulo").value.trim();
    const dados = new FormData();
    dados.append("imagem", arquivoImagem);
    dados.append("titulo", titulo);
    dados.append("categoria", document.getElementById("categoria").value.trim());
    dados.append("organizador", document.getElementById("organizador").value.trim());
    dados.append("data_evento", document.getElementById("data").value);
    dados.append("hora_inicio", document.getElementById("inicio").value);
    dados.append("hora_fim", document.getElementById("finaliza").value);
    dados.append("local_eventos", document.getElementById("local").value.trim());
    dados.append("numero_vagas", document.getElementById("vagas").value);
    dados.append("descricao", document.getElementById("descricao").value.trim());

    const cardPendente = adicionarCardPendente(titulo);
    if (btnSubmit) {
      btnSubmit.disabled = true;
      btnSubmit.textContent = "Criando evento...";
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
=======

    const dados = new FormData();
    dados.append("imagem", arquivoImagem);
    dados.append("titulo", document.getElementById("titulo").value.trim());
    dados.append(
      "categoria",
      document.getElementById("categoria").value.trim(),
    );
    dados.append(
      "organizador",
      document.getElementById("organizador").value.trim(),
    );
    dados.append("data_evento", document.getElementById("data").value); // type="date" -> AAAA-MM-DD
    dados.append("hora_inicio", document.getElementById("inicio").value); // type="time" -> HH:MM
    dados.append("hora_fim", document.getElementById("finaliza").value);
    dados.append(
      "local_eventos",
      document.getElementById("local").value.trim(),
    );
    dados.append("numero_vagas", document.getElementById("vagas").value);
    dados.append(
      "descricao",
      document.getElementById("descricao").value.trim(),
    );
>>>>>>> 1b9079c94cba0cd4a2c7874dd3ad2f8820fedc06

    try {
      const response = await fetch("/eventos", {
        method: "POST",
<<<<<<< HEAD
        credentials: "include", // envia o cookie de sessão
        body: dados,
        signal: controller.signal,
=======
        body: dados,
>>>>>>> 1b9079c94cba0cd4a2c7874dd3ad2f8820fedc06
      });

      const resultado = await response.json();

<<<<<<< HEAD
      if (!response.ok || !resultado.success) {
        throw new Error(resultado.message || "Não foi possível criar o evento.");
      }

      const adicionarAtividade = confirm(
        "Evento criado com sucesso! Deseja cadastrar atividades para este evento agora?",
      );
      window.location.href = adicionarAtividade
        ? `/criaratividade.html?evento_id=${encodeURIComponent(resultado.id)}`
        : "/organizador.html";
    } catch (error) {
      // Rollback do card otimista.
      cardPendente.remove();
      if (error.name === "AbortError") {
        alert("A criação do evento demorou demais. Tente novamente.");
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
=======
      if (response.ok && resultado.success) {
        // ========================================================
        // 👇 INÍCIO DA PARTE ALTERADA / ADICIONADA 👇
        // ========================================================

        // Pergunta se o organizador deseja cadastrar atividades para o evento recém-criado
        const adicionarAtividade = confirm(
          "Evento criado com sucesso! Deseja cadastrar atividades para este evento agora?",
        );

        if (adicionarAtividade) {
          // Redireciona para a tela de atividades passando o ID do evento gerado pelo banco
          window.location.href = `/crairatividade.html?evento_id=${resultado.id}`;
        } else {
          // Caso clique em "Cancelar", volta direto para a página do organizador
          window.location.href = "/organizador.html";
        }

        // ========================================================
        // 👆 FIM DA PARTE ALTERADA / ADICIONADA 👆
        // ========================================================
      } else {
        alert(
          "Erro: " + (resultado.message || "Não foi possível criar o evento."),
        );
      }
    } catch (error) {
      console.error("Erro na requisição:", error);
      alert("Erro de comunicação com o servidor.");
>>>>>>> 1b9079c94cba0cd4a2c7874dd3ad2f8820fedc06
    }
  });
});
