(function inicializar() {
  const id = EventoComum.obterEventoId();
  const inscricoes = new Set();

  async function usuarioLogado() {
    try {
      const resposta = await fetch("/sessao", {
        credentials: "include",
        cache: "no-store",
      });
      if (!resposta.ok) return null;
      const dados = await resposta.json();
      return dados.usuario || null;
    } catch (erro) {
      return null;
    }
  }
  let inscritoEvento = false;

  function chaveInscricao(atividadeId) {
    return `${id}:${atividadeId}`;
  }

  function definirTexto(seletor, texto) {
    const elemento = document.querySelector(seletor);
    if (elemento) elemento.textContent = texto;
  }

  async function carregarInscricoes() {
    try {
      const resposta = await fetch("/inscricoes/me", {
        credentials: "include",
        cache: "no-store",
      });
      if (!resposta.ok) return;

      const dados = await resposta.json();
      if (!dados.success) return;

      inscricoes.clear();
      inscritoEvento = false;
      (dados.inscricoes || []).forEach((item) => {
        if (String(item.evento_id) !== String(id)) return;

        // Inscrição no evento (sem atividade) controla o botão ao lado de
        // "Ver detalhes do evento".
        if (item.atividade_id === null || item.atividade_id === undefined) {
          inscritoEvento = true;
          return;
        }
        inscricoes.add(chaveInscricao(item.atividade_id));
      });
    } catch (erro) {
      console.warn("Não foi possível carregar as inscrições:", erro);
    }
  }

  async function enviarInscricao(atividadeId, inscrito) {
    const resposta = await fetch("/inscricoes", {
      method: inscrito ? "DELETE" : "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ evento_id: id, atividade_id: atividadeId }),
    });

    let dados = null;
    try {
      dados = await resposta.json();
    } catch (erro) {}

    if (!resposta.ok || !dados || !dados.success) {
      const erro = new Error(
        (dados && dados.message) || "Não foi possível atualizar a inscrição.",
      );
      erro.status = resposta.status;
      throw erro;
    }
  }

  async function enviarInscricaoEvento(inscrito) {
    const resposta = await fetch("/inscricoes", {
      method: inscrito ? "DELETE" : "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ evento_id: id }),
    });

    let dados = null;
    try {
      dados = await resposta.json();
    } catch (erro) {}

    if (!resposta.ok || !dados || !dados.success) {
      const erro = new Error(
        (dados && dados.message) || "Não foi possível atualizar a inscrição.",
      );
      erro.status = resposta.status;
      throw erro;
    }
  }

  function tituloErroInscricao(erro) {
    if (erro.status === 409) return "Horário conflitante";
    if (erro.status === 400) return "Inscrição indisponível";
    return "Erro";
  }

  function atualizarBotaoInscricao() {
    const botao = document.getElementById("btn-inscricao");
    if (!botao) return;
    botao.textContent = inscritoEvento ? "Cancelar inscrição" : "Inscreva-se";
    botao.classList.toggle("inscrito", inscritoEvento);
  }

  function criarAtividade(atividade, imagemEvento) {
    const artigo = document.createElement("article");
    artigo.className = "atividade";

    const imagem = document.createElement("img");
    // Atividade não tem imagem própria no banco: usa a imagem do evento e,
    // se não houver, mantém a imagem padrão do IF.
    aplicarImagemEvento(imagem, imagemEvento || "assets/fundo-480.webp");
    imagem.alt = atividade.titulo || "Atividade do evento";
    imagem.loading = "lazy";
    imagem.decoding = "async";
    artigo.appendChild(imagem);

    const detalhes = document.createElement("div");
    detalhes.className = "atividade-detalhes";

    const titulo = document.createElement("h3");
    titulo.textContent = atividade.titulo || "Atividade";
    detalhes.appendChild(titulo);

    const dados = document.createElement("div");
    dados.className = "dados-atividade";
    const linhas = [
      [
        "fa-regular fa-calendar",
        EventoComum.formatarData(atividade.data_atividade),
      ],
      [
        "fa-regular fa-clock",
        `${EventoComum.formatarHora(atividade.hora_inicio)} - ${EventoComum.formatarHora(atividade.hora_fim)}`,
      ],
      ["fa-solid fa-location-dot", atividade.local_atividade || ""],
    ];
    linhas.forEach(([icone, texto]) => {
      if (!texto) return;
      const span = document.createElement("span");
      span.innerHTML = `<i class="${icone}" aria-hidden="true"></i>`;
      span.appendChild(document.createTextNode(texto));
      dados.appendChild(span);
    });
    detalhes.appendChild(dados);

    const publico = document.createElement("div");
    publico.className = "publico";
    publico.innerHTML = '<i class="fa-solid fa-users" aria-hidden="true"></i>';
    publico.appendChild(
      document.createTextNode(atividade.palestrante || "Público Aberto"),
    );
    detalhes.appendChild(publico);

    const rodape = document.createElement("div");
    rodape.className = "rodape-atividade";

    const botao = document.createElement("button");
    botao.type = "button";
    const chave = chaveInscricao(atividade.id);
    const atualizarBotao = () => {
      const inscrito = inscricoes.has(chave);
      botao.textContent = inscrito ? "Inscrito" : "Inscreva-se";
      botao.classList.toggle("inscrito", inscrito);
    };
    atualizarBotao();

    botao.addEventListener("click", async () => {
      const inscrito = inscricoes.has(chave);

      const dadosAtividade = {
        data_evento: atividade.data_atividade,
        hora_inicio: atividade.hora_inicio,
        hora_fim: atividade.hora_fim,
      };
      if (!inscrito && TempoEvento.jaOcorreu(dadosAtividade)) {
        await Popup.alert(
          "Esta atividade já foi encerrada. Não é possível se inscrever.",
          { titulo: "Inscrição indisponível" },
        );
        return;
      }

      if (inscrito) {
        const confirmado = await Popup.confirm(
          "Deseja realmente cancelar sua inscrição nesta atividade?",
        );
        if (!confirmado) return;
      }

      botao.disabled = true;
      try {
        await enviarInscricao(atividade.id, inscrito);
        if (inscrito) {
          inscricoes.delete(chave);
          await Popup.success("Inscrição cancelada.");
        } else {
          inscricoes.add(chave);
          await Popup.success("Inscrição realizada com sucesso!");
        }
        atualizarBotao();
      } catch (erro) {
        console.error("Erro ao atualizar inscrição:", erro);
        await Popup.alert(
          erro.message || "Não foi possível atualizar a inscrição.",
          { titulo: tituloErroInscricao(erro) },
        );
      } finally {
        botao.disabled = false;
      }
    });

    rodape.appendChild(botao);
    detalhes.appendChild(rodape);
    artigo.appendChild(detalhes);
    return artigo;
  }

  function garantirInfoEvento() {
    if (document.getElementById("data-evento")) return;
    const destino = document.querySelector(".evento");
    if (!destino) return;
    const bloco = document.createElement("div");
    bloco.className = "informacoes-evento";
    bloco.innerHTML = `
      <span><i class="fa-regular fa-calendar" aria-hidden="true"></i><span id="data-evento"></span></span>
      <span><i class="fa-solid fa-location-dot" aria-hidden="true"></i><span id="local-evento"></span></span>`;
    destino.appendChild(bloco);
  }

  async function carregar() {
    garantirInfoEvento();
    const [evento, atividades] = await Promise.all([
      EventoComum.carregarEvento(id),
      EventoComum.carregarAtividades(id),
    ]);
    await carregarInscricoes();
    atualizarBotaoInscricao();

    const usuario = await usuarioLogado();
    const matriculaLogada = String((usuario && usuario.matricula) || "").trim();
    const criadorEvento = String(evento.criado_por_matricula || "").trim();
    const naoPodeInscrever =
      usuario &&
      (usuario.tipo === "organizador" || usuario.tipo === "admin") &&
      matriculaLogada &&
      criadorEvento &&
      matriculaLogada === criadorEvento;
    if (naoPodeInscrever) {
      const botaoInscricao = document.getElementById("btn-inscricao");
      if (botaoInscricao) {
        botaoInscricao.textContent = "Evento criado por você";
        botaoInscricao.disabled = true;
      }
    }

    const botaoInscricao = document.getElementById("btn-inscricao");
    if (botaoInscricao && !naoPodeInscrever) {
      botaoInscricao.addEventListener("click", async () => {
        const inscrito = inscritoEvento;

        if (!inscrito && TempoEvento.jaOcorreu(evento)) {
          await Popup.alert(
            "Este evento já foi encerrado. Não é possível se inscrever.",
            { titulo: "Inscrição indisponível" },
          );
          return;
        }

        if (inscrito) {
          const confirmado = await Popup.confirm(
            "Deseja realmente cancelar sua inscrição neste evento?",
          );
          if (!confirmado) return;
        }

        botaoInscricao.disabled = true;
        try {
          await enviarInscricaoEvento(inscrito);
          inscritoEvento = !inscrito;
          await Popup.success(
            inscrito
              ? "Inscrição cancelada."
              : "Inscrição realizada com sucesso!",
          );
          atualizarBotaoInscricao();
        } catch (erro) {
          await Popup.alert(
            erro.message || "Não foi possível atualizar a inscrição.",
            { titulo: tituloErroInscricao(erro) },
          );
        } finally {
          botaoInscricao.disabled = false;
        }
      });
    }

    const linkDetalhes = document.getElementById("ver-detalhes");
    if (linkDetalhes) {
      linkDetalhes.href = `detalhes-evento.html?evento_id=${encodeURIComponent(evento.id || id)}`;
    }

    definirTexto("#titulo-evento", evento.titulo || "Evento");
    definirTexto("#data-evento", EventoComum.formatarData(evento.data_evento));
    definirTexto("#local-evento", evento.local_eventos || "");

    const imagem = document.getElementById("banner-evento");
    if (imagem) aplicarImagemEvento(imagem, evento.imagem_evento);

    const lista = document.getElementById("lista-atividades");
    if (!lista) return;
    lista.innerHTML = "";

    if (!atividades.length) {
      const vazio = document.createElement("p");
      vazio.className = "estado-vazio-atividades";
      vazio.textContent = "Nenhuma atividade cadastrada para este evento.";
      lista.appendChild(vazio);
      return;
    }

    atividades.forEach((atividade) =>
      lista.appendChild(criarAtividade(atividade, evento.imagem_evento)),
    );
  }

  const voltar = document.getElementById("voltar");
  if (voltar) {
    voltar.addEventListener("click", () => {
      localStorage.removeItem("paginaOrigem");
      window.location.href = window.paginaPainel
        ? window.paginaPainel()
        : "participante.html";
    });
  }

  carregar();
})();
