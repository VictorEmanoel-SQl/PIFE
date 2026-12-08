(function inicializar() {
  const id = EventoComum.obterEventoId();

  function definirTexto(seletor, texto) {
    const elemento = document.querySelector(seletor);
    if (elemento) elemento.textContent = texto;
  }

  async function carregar() {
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

    const link = document.getElementById("ver-atividades");
    if (link) {
      link.href = `evento-atividades.html?evento_id=${encodeURIComponent(evento.id || id)}`;
    }
  }

  const voltar = document.getElementById("voltar");
  if (voltar) {
    voltar.addEventListener("click", () =>
      EventoComum.voltar("participante.html"),
    );
  }

  carregar();
})();
