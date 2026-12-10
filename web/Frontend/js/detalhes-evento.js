(function inicializar() {
  const id = EventoComum.obterEventoId();

  function definirTexto(seletor, texto) {
    const elemento = document.querySelector(seletor);
    if (elemento) elemento.textContent = texto;
  }

  // Garante que os campos de detalhe existam mesmo se o HTML estiver em cache.
  function garantirDetalhes() {
    const info = document.querySelector(".informacoes-evento-detalhes");
    if (!info || document.getElementById("data-evento")) return;

    const bloco = document.createElement("div");
    bloco.innerHTML = `
      <div class="informacao">
        <i class="fa-regular fa-calendar" aria-hidden="true"></i>
        <p id="data-evento"></p>
      </div>
      <div class="informacao">
        <i class="fa-solid fa-location-dot" aria-hidden="true"></i>
        <p id="local-evento"></p>
      </div>
      <div class="dados-evento">
        <div><i class="fa-regular fa-clock" aria-hidden="true"></i> Duração: <span id="duracao-evento">—</span></div>
        <div><i class="fa-solid fa-users" aria-hidden="true"></i> <span id="publico-evento">—</span></div>
      </div>`;
    info.insertBefore(bloco, info.querySelector("p") || null);
  }

  async function carregar() {
    garantirDetalhes();
    const evento = await EventoComum.carregarEvento(id);

    definirTexto("#titulo-evento", evento.titulo || "Evento");
    definirTexto("#data-evento", EventoComum.formatarData(evento.data_evento));
    definirTexto("#local-evento", evento.local_eventos || "");
    definirTexto("#publico-evento", evento.palestrante || "—");
    const inicio = EventoComum.formatarHora(evento.hora_inicio);
    const fim = EventoComum.formatarHora(evento.hora_fim);
    definirTexto("#duracao-evento", inicio && fim ? `${inicio} - ${fim}` : "—");

    const imagem = document.getElementById("imagem-evento");
    if (imagem) aplicarImagemEvento(imagem, evento.imagem_evento);

    const info = document.querySelector(".informacoes-evento-detalhes");
    if (info && !document.getElementById("status-evento")) {
      const badge = document.createElement("span");
      badge.id = "status-evento";
      badge.className = `status-evento status-${TempoEvento.status(evento)}`;
      badge.textContent = TempoEvento.rotulo(evento);
      const dados = info.querySelector(".dados-evento");
      info.insertBefore(badge, dados || null);
    }

    const link = document.getElementById("ver-atividades");
    if (link) {
      link.href = `evento-atividades.html?evento_id=${encodeURIComponent(evento.id || id)}`;
    }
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
