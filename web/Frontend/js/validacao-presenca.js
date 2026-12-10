(function inicializar() {
  const id = EventoComum.obterEventoId();
  let participantes = [];
  let manuais = [];
  let ocultos = [];
  let presencas = {};
  let termo = "";
  let erroCarregamento = "";

  // Inscrições vêm do banco; presença/adições manuais continuam locais.
  const CHAVE_PRESENCAS = `presencaStatusEvento_${id || "geral"}`;
  const CHAVE_MANUAIS = `presencaManuaisEvento_${id || "geral"}`;
  const CHAVE_OCULTOS = `presencaOcultosEvento_${id || "geral"}`;

  function lerLocal(chave, padrao) {
    try {
      const valor = JSON.parse(localStorage.getItem(chave));
      return valor === null ? padrao : valor;
    } catch (erro) {
      return padrao;
    }
  }

  function carregarLocais() {
    const salvos = lerLocal(CHAVE_PRESENCAS, {});
    presencas =
      salvos && typeof salvos === "object" && !Array.isArray(salvos) ? salvos : {};

    const manuaisSalvos = lerLocal(CHAVE_MANUAIS, []);
    manuais = Array.isArray(manuaisSalvos) ? manuaisSalvos : [];

    const ocultosSalvos = lerLocal(CHAVE_OCULTOS, []);
    ocultos = Array.isArray(ocultosSalvos)
      ? ocultosSalvos.map(String)
      : [];
  }

  function salvarLocais() {
    localStorage.setItem(CHAVE_PRESENCAS, JSON.stringify(presencas));
    localStorage.setItem(CHAVE_MANUAIS, JSON.stringify(manuais));
    localStorage.setItem(CHAVE_OCULTOS, JSON.stringify(ocultos));
  }

  async function carregarParticipantes() {
    erroCarregamento = "";
    try {
      const resposta = await fetch(
        `/eventos/${encodeURIComponent(id)}/inscricoes`,
        { credentials: "include", cache: "no-store" },
      );
      if (resposta.status === 401) {
        throw new Error("Sessão expirada. Faça login novamente.");
      }
      if (resposta.status === 403) {
        let detalhe = "";
        try {
          const corpo = await resposta.json();
          if (corpo && corpo.message) detalhe = ` (${corpo.message})`;
        } catch (erro) {}
        if (detalhe.includes("eventos que criou")) {
          const formulario = document.getElementById("form-participante");
          if (formulario) formulario.remove();
          const botaoTopo = document.getElementById("btn-adicionar-topo");
          if (botaoTopo) botaoTopo.remove();
        }
        throw new Error(
          `Acesso negado. Abra esta tela como organizador ou administrador.${detalhe}`,
        );
      }
      if (resposta.status === 404) {
        throw new Error(
          "O servidor ainda não tem a rota de inscrições. Reinicie o backend.",
        );
      }
      if (!resposta.ok) {
        let detalhe = "";
        try {
          const corpo = await resposta.json();
          if (corpo && corpo.message) detalhe = ` (${corpo.message})`;
          if (corpo && corpo.detalhe) detalhe += ` [${corpo.detalhe}]`;
        } catch (erro) {
          detalhe = " (resposta não é JSON)";
        }
        throw new Error(
          `Falha ao carregar inscrições — HTTP ${resposta.status}${detalhe}`,
        );
      }

      let dados = null;
      try {
        dados = await resposta.json();
      } catch (erro) {
        throw new Error("O servidor devolveu uma resposta inválida.");
      }
      if (!dados.success) {
        throw new Error(dados.message || "Falha ao carregar inscrições.");
      }

      // Um participante pode ter inscrição no evento e em várias atividades:
      // mostrar uma linha por pessoa, priorizando a inscrição no evento.
      const porMatricula = new Map();
      (dados.participantes || []).forEach((p) => {
        const chave = p.matricula || `${p.nome}:${p.email}`;
        const anterior = porMatricula.get(chave);
        if (
          !anterior ||
          (p.atividade_id === null && anterior.atividade_id !== null)
        ) {
          porMatricula.set(chave, p);
        }
      });
      participantes = [...porMatricula.values()];
      participantes.forEach((participante) => {
        if (
          participante.presenca &&
          participante.presenca !== "pendente"
        ) {
          presencas[String(participante.id)] = participante.presenca;
        }
      });
    } catch (erro) {
      console.warn("Não foi possível carregar as inscrições:", erro);
      erroCarregamento =
        erro.message || "Não foi possível carregar as inscrições.";
      participantes = [];
    }
  }

  function listaCompleta() {
    // Inscrições reais nunca ficam ocultas; só as adições manuais podem ser removidas.
    return [
      ...participantes,
      ...manuais.filter(
        (participante) => !ocultos.includes(String(participante.id)),
      ),
    ].map((participante) => ({
        ...participante,
        status: presencas[String(participante.id)] || "ausente",
      }));
  }

  function atualizarContadores() {
    const todos = listaCompleta();
    const presentes = todos.filter((p) => p.status === "presente").length;
    const ausentes = todos.filter((p) => p.status === "ausente").length;
    const elPresentes = document.getElementById("total-presentes");
    const elAusentes = document.getElementById("total-ausentes");
    if (elPresentes) elPresentes.textContent = String(presentes);
    if (elAusentes) elAusentes.textContent = String(ausentes);
  }

  async function definirStatus(participante, status) {
    presencas[String(participante.id)] = status;
    salvarLocais();
    renderizar();

    try {
      const resposta = await fetch(
        `/inscricoes/${encodeURIComponent(participante.id)}/presenca`,
        {
          method: "PATCH",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ presenca: status }),
        },
      );
      if (!resposta.ok) {
        const dados = await resposta.json().catch(() => null);
        throw new Error(
          (dados && dados.message) || "Não foi possível salvar a presença.",
        );
      }
    } catch (erro) {
      await Popup.alert(erro.message || "Erro ao salvar presença.", {
        titulo: "Erro",
      });
    }
  }

  function criarLinha(participante) {
    const linha = document.createElement("div");
    linha.className = "participante";

    const dados = document.createElement("div");
    const nome = document.createElement("strong");
    nome.textContent = participante.nome || "—";
    const email = document.createElement("small");
    email.textContent = participante.email || participante.matricula || "";
    dados.append(nome, email);
    linha.appendChild(dados);

    const acoes = document.createElement("div");
    acoes.className = "participante-acoes";

    const presente = document.createElement("button");
    presente.type = "button";
    presente.textContent = "Presente";
    presente.classList.toggle("presente", participante.status === "presente");
    presente.addEventListener("click", () =>
      definirStatus(participante, "presente"),
    );

    const ausente = document.createElement("button");
    ausente.type = "button";
    ausente.textContent = "Ausente";
    ausente.classList.toggle("ausente", participante.status === "ausente");
    ausente.addEventListener("click", () =>
      definirStatus(participante, "ausente"),
    );

    const remover = document.createElement("button");
    remover.type = "button";
    remover.className = "remover";
    remover.textContent = "Remover";
    remover.addEventListener("click", async () => {
      const confirmado = await Popup.confirm(
        `Remover ${participante.nome} da lista?`,
      );
      if (!confirmado) return;
      ocultos.push(String(participante.id));
      salvarLocais();
      renderizar();
    });

    acoes.append(presente, ausente, remover);
    linha.appendChild(acoes);
    return linha;
  }

  function renderizar() {
    const lista = document.getElementById("lista-participantes");
    if (!lista) return;
    lista.innerHTML = "";
    atualizarContadores();

    if (erroCarregamento) {
      const aviso = document.createElement("p");
      aviso.className = "erro-carregamento";
      aviso.textContent = erroCarregamento;
      lista.appendChild(aviso);
      return;
    }

    const filtrados = listaCompleta().filter((participante) =>
      `${participante.nome || ""} ${participante.email || ""}`
        .toLocaleLowerCase("pt-BR")
        .includes(termo.toLocaleLowerCase("pt-BR")),
    );

    if (!filtrados.length) {
      const vazio = document.createElement("p");
      vazio.textContent = listaCompleta().length
        ? "Nenhum participante encontrado para a busca."
        : "Nenhum participante se cadastrou nesse evento.";
      lista.appendChild(vazio);
      return;
    }

    filtrados.forEach((participante) =>
      lista.appendChild(criarLinha(participante)),
    );
  }

  async function carregar() {
    const evento = await EventoComum.carregarEvento(id);
    const titulo = document.getElementById("nome-evento");
    if (titulo) titulo.textContent = evento.titulo || "Evento";

    carregarLocais();
    await carregarParticipantes();
    renderizar();
  }

  const formulario = document.getElementById("form-participante");
  if (formulario) {
    formulario.addEventListener("submit", async (evento) => {
      evento.preventDefault();
      const nome = document.getElementById("nome").value.trim();
      const email = document.getElementById("email").value.trim();
      if (!nome || !email) return;

      manuais.push({
        id: `manual-${Date.now()}`,
        nome,
        email,
        status: "ausente",
      });
      salvarLocais();
      formulario.reset();
      termo = "";
      const busca = document.getElementById("busca-participantes");
      if (busca) busca.value = "";
      renderizar();
      await Popup.success("Participante adicionado à lista.");
    });
  }

  const botaoTopo = document.getElementById("btn-adicionar-topo");
  if (botaoTopo) {
    botaoTopo.addEventListener("click", () => {
      const campo = document.getElementById("nome");
      if (campo) {
        campo.focus();
        campo.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    });
  }

  const busca = document.getElementById("busca-participantes");
  if (busca) {
    busca.addEventListener("input", () => {
      termo = busca.value.trim();
      renderizar();
    });
  }

  const voltar = document.getElementById("voltar");
  if (voltar) {
    voltar.addEventListener("click", () => {
      const alvo = `detalhes-evento-admin.html?evento_id=${encodeURIComponent(id)}`;
      const origem = localStorage.getItem("paginaOrigem");
      if (origem) {
        localStorage.removeItem("paginaOrigem");
        window.location.href = origem;
      } else {
        window.location.href = alvo;
      }
    });
  }

  carregar();
})();
