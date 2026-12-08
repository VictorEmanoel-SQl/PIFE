// ============================================================================
// tempo-evento.js — noções de tempo compartilhadas pelo sistema.
// Define se o evento vai ocorrer, está ocorrendo ou já ocorreu, e calcula
// a duração usada no certificado.
// ============================================================================

const TempoEvento = (() => {
  function parteData(valor) {
    return String(valor || "").slice(0, 10);
  }

  function parteHora(valor, padrao = "00:00") {
    const texto = String(valor || "").slice(0, 5);
    return /^\d{2}:\d{2}$/.test(texto) ? texto : padrao;
  }

  function inicio(evento) {
    if (!evento || !parteData(evento.data_evento)) return null;
    return new Date(`${parteData(evento.data_evento)}T${parteHora(evento.hora_inicio)}:00`);
  }

  function fim(evento) {
    const inicioEvento = inicio(evento);
    if (!inicioEvento) return null;
    const fimEvento = new Date(
      `${parteData(evento.data_evento)}T${parteHora(evento.hora_fim, "23:59")}:00`,
    );
    // Evento que termina depois da meia-noite.
    if (fimEvento <= inicioEvento) fimEvento.setDate(fimEvento.getDate() + 1);
    return fimEvento;
  }

  function status(evento) {
    const inicioEvento = inicio(evento);
    const fimEvento = fim(evento);
    if (!inicioEvento || Number.isNaN(inicioEvento.getTime())) return "indefinido";

    const agora = new Date();
    if (agora < inicioEvento) return "futuro";
    if (agora > fimEvento) return "concluido";
    return "andamento";
  }

  function jaOcorreu(evento) {
    return status(evento) === "concluido";
  }

  function duracaoMinutos(evento) {
    const inicioEvento = inicio(evento);
    const fimEvento = fim(evento);
    if (!inicioEvento || !fimEvento) return 0;
    const minutos = Math.round((fimEvento - inicioEvento) / 60000);
    return minutos > 0 ? minutos : 0;
  }

  function duracaoTexto(evento) {
    const minutos = duracaoMinutos(evento);
    const horas = Math.floor(minutos / 60);
    const restante = minutos % 60;
    if (!horas && !restante) return "—";
    if (!horas) return `${String(restante).padStart(2, "0")} minutos`;
    if (!restante) {
      return `${String(horas).padStart(2, "0")} ${horas === 1 ? "hora" : "horas"}`;
    }
    return `${horas} ${horas === 1 ? "hora" : "horas"} e ${restante} minutos`;
  }

  function diaMes(evento) {
    if (!evento || !parteData(evento.data_evento)) return "";
    const data = new Date(`${parteData(evento.data_evento)}T00:00:00`);
    if (Number.isNaN(data.getTime())) return "";
    return data.toLocaleDateString("pt-BR", { day: "2-digit", month: "long" });
  }

  function dataCurta(evento) {
    if (!evento || !parteData(evento.data_evento)) return "";
    const data = new Date(`${parteData(evento.data_evento)}T00:00:00`);
    if (Number.isNaN(data.getTime())) {
      return String(evento.data_evento).slice(0, 10);
    }
    return data.toLocaleDateString("pt-BR");
  }

  function dataExtenso(evento) {
    if (!evento || !parteData(evento.data_evento)) return "";
    const data = new Date(`${parteData(evento.data_evento)}T00:00:00`);
    if (Number.isNaN(data.getTime())) return "";
    return data.toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  }

  const ROTULOS = {
    futuro: "Ainda vai ocorrer",
    andamento: "Acontecendo agora",
    concluido: "Já ocorreu",
    indefinido: "Data não informada",
  };

  function rotulo(evento) {
    return ROTULOS[status(evento)] || ROTULOS.indefinido;
  }

  return {
    inicio,
    fim,
    status,
    jaOcorreu,
    duracaoMinutos,
    duracaoTexto,
    diaMes,
    dataCurta,
    dataExtenso,
    rotulo,
  };
})();

window.TempoEvento = TempoEvento;
