const LIMITE_IMAGEM_MB = 2;
const TIPOS_IMAGEM = ["image/jpeg", "image/png", "image/webp", "image/gif"];

document.addEventListener("DOMContentLoaded", async () => {
  const params = new URLSearchParams(window.location.search);
  const eventoId = params.get("evento_id") || params.get("id");

  const form = document.getElementById("formEvento");
  const imagem = document.getElementById("imagem");
  const preview = document.getElementById("preview");
  const icone = document.querySelector(".area-imagem i");
  const comAtividadesCampo = document.getElementById("com-atividades");

  if (!eventoId) {
    await Popup.alert("Nenhum evento selecionado para edição.", {
      titulo: "Atenção",
    });
    window.location.href = "organizador.html";
    return;
  }
  if (!form) return;

  let eventoOriginal = null;

  function paisagem(caminho) {
    if (!caminho) return "assets/fundo-800.webp";
    return caminho.startsWith("/") ? caminho : `/uploads/${caminho}`;
  }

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

  const cancelarEdicao = document.getElementById("cancelar-edicao");
  if (cancelarEdicao) {
    cancelarEdicao.addEventListener("click", () => {
      window.location.href = `detalhes-evento-admin.html?evento_id=${encodeURIComponent(eventoId)}`;
    });
  }

  form.addEventListener("reset", () => {
    if (imagem) imagem.value = "";
    if (preview && eventoOriginal) {
      if (preview.src.startsWith("blob:")) URL.revokeObjectURL(preview.src);
      preview.src = paisagem(eventoOriginal.imagem_evento);
      preview.style.display = "block";
    }
    if (icone) icone.style.display = "none";
    if (eventoOriginal) preencher(eventoOriginal);
  });

  const inputInicio = document.getElementById("inicio");
  const inputFim = document.getElementById("finaliza");
  if (inputInicio && inputFim) {
    inputInicio.addEventListener("change", () => {
      if (inputInicio.value) inputFim.min = inputInicio.value;
    });
  }

  function preencher(evento) {
    const campos = {
      titulo: evento.titulo,
      palestrante: evento.palestrante,
      organizador: evento.organizador,
      data: evento.data_evento,
      inicio: evento.hora_inicio ? String(evento.hora_inicio).slice(0, 5) : "",
      finaliza: evento.hora_fim ? String(evento.hora_fim).slice(0, 5) : "",
      local: evento.local_eventos,
      vagas: evento.numero_vagas,
    };
    Object.entries(campos).forEach(([id, valor]) => {
      const elemento = document.getElementById(id);
      if (elemento) elemento.value = valor ?? "";
    });
    if (comAtividadesCampo)
      comAtividadesCampo.checked = !!evento.com_atividades;
  }

  async function carregar() {
    try {
      const resposta = await fetch(`/eventos/${encodeURIComponent(eventoId)}`, {
        credentials: "include",
      });
      const resultado = await resposta.json();
      if (!resposta.ok || !resultado.success) {
        throw new Error(resultado.message || "Evento não encontrado.");
      }
      eventoOriginal = resultado.evento;
      preencher(eventoOriginal);
      if (preview) {
        preview.src = paisagem(eventoOriginal.imagem_evento);
        preview.style.display = "block";
      }
      if (icone) icone.style.display = "none";
      if (inputInicio && inputFim && inputInicio.value)
        inputFim.min = inputInicio.value;

      document
        .getElementById("adicionar-atividade")
        .addEventListener("click", () => {
          window.location.href = `criaratividade.html?evento_id=${encodeURIComponent(eventoId)}`;
        });

      await carregarAtividades();
    } catch (erro) {
      await Popup.error(erro.message || "Não foi possível carregar o evento.", {
        titulo: "Erro",
      });
    }
  }

  async function carregarAtividades() {
    const lista = document.getElementById("lista-atividades-edicao");
    if (!lista) return;
    try {
      const resposta = await fetch(
        `/eventos/${encodeURIComponent(eventoId)}/atividades`,
        {
          credentials: "include",
        },
      );
      const resultado = await resposta.json();
      const atividades = (resultado && resultado.atividades) || [];
      lista.innerHTML = "";

      if (!atividades.length) {
        const vazio = document.createElement("p");
        vazio.className = "sem-atividades";
        vazio.textContent =
          "Este evento ainda não possui atividades cadastradas.";
        lista.appendChild(vazio);
        return;
      }

      atividades.forEach((atividade) => {
        const linha = document.createElement("div");
        linha.className = "atividade-edicao";
        const dados = document.createElement("div");
        const titulo = document.createElement("strong");
        titulo.textContent = atividade.titulo;
        const detalhe = document.createElement("span");
        detalhe.textContent = `${atividade.palestrante || ""} • ${atividade.local_atividade || ""}`;
        dados.append(titulo, detalhe);
        linha.appendChild(dados);
        lista.appendChild(linha);
      });
    } catch (erro) {
      lista.innerHTML =
        '<p class="sem-atividades">Não foi possível carregar as atividades.</p>';
    }
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const inicio = inputInicio ? inputInicio.value : "";
    const fim = inputFim ? inputFim.value : "";
    if (inicio && fim && inicio > fim) {
      await Popup.alert(
        "A hora de início não pode ser posterior à hora de finalização.",
        {
          titulo: "Horário inválido",
        },
      );
      return;
    }

    const data = document.getElementById("data").value;
    if (!data || !inicio || !fim) {
      await Popup.alert("Informe a data e os horários do evento.", {
        titulo: "Data inválida",
      });
      return;
    }

    // Eventos que já aconteceram continuam editáveis: só impedimos que a
    // pessoa coloque uma data nova que já passou.
    const anterior = eventoOriginal || {};
    const mudouData =
      data !== String(anterior.data_evento || "").slice(0, 10) ||
      inicio !== String(anterior.hora_inicio || "").slice(0, 5) ||
      fim !== String(anterior.hora_fim || "").slice(0, 5);
    if (
      mudouData &&
      TempoEvento.status({ data_evento: data, hora_inicio: inicio, hora_fim: fim }) ===
        "concluido"
    ) {
      await Popup.alert(
        "Essa data e esse horário já passaram. Escolha um momento futuro.",
        { titulo: "Data inválida" },
      );
      return;
    }

    const botao = form.querySelector('button[type="submit"]');
    const textoOriginal = botao ? botao.textContent : "Salvar alterações";
    if (botao) {
      botao.disabled = true;
      botao.textContent = "Salvando...";
    }

    const dados = new FormData();
    const arquivo = imagem && imagem.files[0];
    if (arquivo) dados.append("imagem", arquivo);
    [
      ["titulo", "titulo"],
      ["palestrante", "palestrante"],
      ["organizador", "organizador"],
      ["data_evento", "data"],
      ["hora_inicio", "inicio"],
      ["hora_fim", "finaliza"],
      ["local_eventos", "local"],
      ["numero_vagas", "vagas"],
    ].forEach(([chave, id]) => {
      const elemento = document.getElementById(id);
      dados.append(chave, elemento ? elemento.value.trim() : "");
    });
    const comAtividades = document.getElementById("com-atividades");
    dados.append(
      "com_atividades",
      comAtividades && comAtividades.checked ? "1" : "0",
    );

    try {
      const resposta = await fetch(`/eventos/${encodeURIComponent(eventoId)}`, {
        method: "PUT",
        credentials: "include",
        body: dados,
      });
      const resultado = await resposta.json();
      if (!resposta.ok || !resultado.success) {
        throw new Error(
          resultado.message || "Não foi possível salvar as alterações.",
        );
      }

      await Popup.success("Evento atualizado com sucesso!", {
        titulo: "Sucesso",
      });
      window.location.href = `detalhes-evento-admin.html?evento_id=${encodeURIComponent(eventoId)}`;
    } catch (erro) {
      await Popup.alert(`Erro: ${erro.message}`, {
        titulo: "Erro",
      });
    } finally {
      if (botao) {
        botao.disabled = false;
        botao.textContent = textoOriginal;
      }
    }
  });

  carregar();
});
