// ============================================================================
// criareventos.js — criação de evento com imagem
// Preview, validação no cliente (início não pode ser após o fim), pop-ups no
// lugar de alert/confirm, optimistic UI com rollback e timeout.
// ============================================================================

const LIMITE_IMAGEM_MB = 2;
const TIPOS_IMAGEM = ["image/jpeg", "image/png", "image/webp", "image/gif"];

document.addEventListener("DOMContentLoaded", async () => {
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
        Popup.alert("Use uma imagem JPG, PNG, WEBP ou GIF.");
        imagem.value = "";
        return;
      }
      if (arquivo.size > LIMITE_IMAGEM_MB * 1024 * 1024) {
        Popup.alert(`A imagem deve ter no máximo ${LIMITE_IMAGEM_MB} MB.`);
        imagem.value = "";
        return;
      }

      if (preview.src.startsWith("blob:")) URL.revokeObjectURL(preview.src);
      preview.src = URL.createObjectURL(arquivo);
      preview.style.display = "block";
      if (icone) icone.style.display = "none";
    });
  }

  // Ao limpar o formulário (botão Cancelar / reset), remove também a prévia da imagem.
  if (form) {
    form.addEventListener("reset", () => {
      if (imagem) imagem.value = "";
      if (preview) {
        if (preview.src.startsWith("blob:")) URL.revokeObjectURL(preview.src);
        preview.src = "";
        preview.style.display = "none";
      }
      if (icone) icone.style.display = "";
    });
  }

  if (!form) {
    console.error("Formulário de criação de evento não encontrado na página.");
    return;
  }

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

  const inputInicio = document.getElementById("inicio");
  const inputFim = document.getElementById("finaliza");
  if (inputInicio && inputFim) {
    inputInicio.addEventListener("change", () => {
      if (inputInicio.value) inputFim.min = inputInicio.value;
    });
  }

  function validarHorario() {
    const inicio = inputInicio ? inputInicio.value : "";
    const fim = inputFim ? inputFim.value : "";
    if (inicio && fim && inicio > fim) {
      return "A hora de início não pode ser posterior à hora de finalização.";
    }
    return null;
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const erroHorario = validarHorario();
    if (erroHorario) {
      await Popup.alert(erroHorario, { titulo: "Horário inválido" });
      return;
    }

    const arquivoImagem = imagem && imagem.files[0];
    if (!arquivoImagem) {
      await Popup.alert("Envie a imagem do evento.", { titulo: "Atenção" });
      return;
    }
    if (!TIPOS_IMAGEM.includes(arquivoImagem.type)) {
      await Popup.alert(
        "Formato de imagem inválido. Use JPG, PNG, WEBP ou GIF.",
        { titulo: "Atenção" }
      );
      return;
    }
    if (arquivoImagem.size > LIMITE_IMAGEM_MB * 1024 * 1024) {
      await Popup.alert(`A imagem deve ter no máximo ${LIMITE_IMAGEM_MB} MB.`, {
        titulo: "Atenção",
      });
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

    try {
      const response = await fetch("/eventos", {
        method: "POST",
        credentials: "include", // envia o cookie de sessão
        body: dados,
        signal: controller.signal,
      });

      const resultado = await response.json();

      if (!response.ok || !resultado.success) {
        throw new Error(resultado.message || "Não foi possível criar o evento.");
      }

      const adicionarAtividade = await Popup.confirm(
        "Evento criado com sucesso! Deseja cadastrar atividades para este evento agora?",
        { titulo: "Sucesso" }
      );
      window.location.href = adicionarAtividade
        ? `/criaratividade.html?evento_id=${encodeURIComponent(resultado.id)}`
        : "/organizador.html";
    } catch (error) {
      // Rollback do card otimista.
      cardPendente.remove();
      if (error.name === "AbortError") {
        await Popup.alert("A criação do evento demorou demais. Tente novamente.", {
          titulo: "Tempo esgotado",
        });
      } else {
        console.error("Erro na requisição:", error);
        await Popup.alert(`Erro: ${error.message}`, { titulo: "Erro" });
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
