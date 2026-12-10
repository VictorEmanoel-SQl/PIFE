// Lista os certificados disponíveis: eventos já concluídos em que o
// participante esteve inscrito. A busca filtra por evento e por data.

let certificadosDisponiveis = [];

document.addEventListener("DOMContentLoaded", async () => {
  const voltar = document.querySelector(".voltar");
  if (voltar && window.paginaPainel) voltar.href = window.paginaPainel();

  const lista = document.getElementById("lista-certificados");
  const busca = document.getElementById("busca-certificados");
  if (!lista) return;

  function aviso(texto) {
    lista.innerHTML = "";
    const paragrafo = document.createElement("p");
    paragrafo.textContent = texto;
    lista.appendChild(paragrafo);
  }

  function renderizar() {
    const termo = (busca ? busca.value : "")
      .trim()
      .toLocaleLowerCase("pt-BR");

    const filtrados = certificadosDisponiveis.filter((evento) =>
      `${evento.titulo || ""} ${TempoEvento.dataExtenso(evento)}`
        .toLocaleLowerCase("pt-BR")
        .includes(termo),
    );

    lista.innerHTML = "";
    if (!certificadosDisponiveis.length) {
      aviso(
        "Você ainda não possui certificados. Eles aparecem quando o evento termina.",
      );
      return;
    }
    if (!filtrados.length) {
      aviso("Nenhum certificado encontrado para essa busca.");
      return;
    }

    filtrados.forEach((evento) => {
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
  }

  if (busca) busca.addEventListener("input", renderizar);

  aviso("Carregando certificados...");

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

    certificadosDisponiveis = eventos
      .filter(Boolean)
      .filter((evento) => TempoEvento.jaOcorreu(evento));
    renderizar();
  } catch (erro) {
    aviso(erro.message || "Não foi possível carregar seus certificados.");
  }
});
