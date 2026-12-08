// Certificado dinâmico: usa os dados reais do evento e do participante.

(async function inicializar() {
  const params = new URLSearchParams(window.location.search);
  const eventoId = params.get("evento_id") || params.get("id") || "";

  function definir(id, texto) {
    const elemento = document.getElementById(id);
    if (elemento) elemento.textContent = texto || "—";
  }

  if (!eventoId) {
    await Popup.alert("Nenhum evento selecionado.", { titulo: "Atenção" });
    window.location.href = "certificados.html";
    return;
  }

  try {
    const [respostaEvento, respostaPerfil, respostaInscricoes] = await Promise.all([
      fetch(`/eventos/${encodeURIComponent(eventoId)}`, {
        credentials: "include",
        cache: "no-store",
      }),
      fetch("/perfil", { credentials: "include", cache: "no-store" }),
      fetch("/inscricoes/me", { credentials: "include", cache: "no-store" }),
    ]);

    if (!respostaEvento.ok || !respostaPerfil.ok || !respostaInscricoes.ok) {
      throw new Error("Não foi possível carregar os dados do certificado.");
    }

    const dadosEvento = await respostaEvento.json();
    const dadosPerfil = await respostaPerfil.json();
    const dadosInscricoes = await respostaInscricoes.json();

    if (!dadosEvento.success || !dadosPerfil.success || !dadosInscricoes.success) {
      throw new Error("Não foi possível carregar os dados do certificado.");
    }

    const evento = dadosEvento.evento;
    const inscrito = (dadosInscricoes.inscricoes || []).some(
      (item) => String(item.evento_id) === String(evento.id || eventoId),
    );

    if (!inscrito) {
      await Popup.alert(
        "Você não está inscrito neste evento.",
        { titulo: "Certificado indisponível" },
      );
      window.location.href = "certificados.html";
      return;
    }

    if (!TempoEvento.jaOcorreu(evento)) {
      await Popup.alert(
        "O certificado fica disponível após o término do evento.",
        { titulo: "Certificado indisponível" },
      );
      window.location.href = "certificados.html";
      return;
    }

    const usuario = dadosPerfil.usuario;
    definir("nome-participante", usuario.nome);
    definir("nome-evento", evento.titulo);
    definir("data-evento", TempoEvento.diaMes(evento));
    definir("duracao-evento", TempoEvento.duracaoTexto(evento));
    definir("organizador-evento", evento.organizador);
  } catch (erro) {
    await Popup.alert(
      erro.message || "Não foi possível gerar o certificado.",
      { titulo: "Erro" },
    );
    window.location.href = "certificados.html";
  }
})();
