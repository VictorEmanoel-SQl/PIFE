// Lista os certificados disponíveis: eventos já concluídos em que o
// participante esteve inscrito.

document.addEventListener("DOMContentLoaded", async () => {
  const lista = document.getElementById("lista-certificados");
  if (!lista) return;

  try {
    const resposta = await fetch("/inscricoes/me", {
      credentials: "include",
      cache: "no-store",
    });
    const dados = await resposta.json();
    if (!resposta.ok || !dados.success) {
      throw new Error(dados.message || "Não foi possível carregar as inscrições.");
    }

    const ids = [
      ...new Set((dados.inscricoes || []).map((item) => item.evento_id)),
    ];

    const eventos = await Promise.all(
      ids.map(async (eventoId) => {
        try {
          const respostaEvento = await fetch(
            `/eventos/${encodeURIComponent(eventoId)}`,
            { credentials: "include", cache: "no-store" },
          );
          const dadosEvento = await respostaEvento.json();
          return respostaEvento.ok && dadosEvento.success
            ? dadosEvento.evento
            : null;
        } catch (erro) {
          return null;
        }
      }),
    );

    const concluidos = eventos
      .filter(Boolean)
      .filter((evento) => TempoEvento.jaOcorreu(evento));

    lista.innerHTML = "";
    if (!concluidos.length) {
      const vazio = document.createElement("p");
      vazio.textContent =
        "Você ainda não possui certificados. Eles aparecem quando o evento termina.";
      lista.appendChild(vazio);
      return;
    }

    concluidos.forEach((evento) => {
      const card = document.createElement("article");
      card.className = "certificado-card";

      const titulo = document.createElement("h2");
      titulo.textContent = evento.titulo || "Evento";

      const data = document.createElement("p");
      data.textContent = `${TempoEvento.dataExtenso(evento)} · ${TempoEvento.duracaoTexto(evento)}`;

      const link = document.createElement("a");
      link.href = `certificado.html?evento_id=${encodeURIComponent(evento.id)}`;
      link.textContent = "Visualizar certificado";

      card.append(titulo, data, link);
      lista.appendChild(card);
    });
  } catch (erro) {
    lista.innerHTML = "";
    const aviso = document.createElement("p");
    aviso.textContent =
      erro.message || "Não foi possível carregar seus certificados.";
    lista.appendChild(aviso);
  }
});
