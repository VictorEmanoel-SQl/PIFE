// Relatórios: geral, eventos e usuários — usa os endpoints /relatorios/*.

let tipoAtual = "geral";
let dadosAtuais = [];
let termoAtual = "";

function formatarData(valor) {
  if (!valor) return "—";
  const data = new Date(`${String(valor).slice(0, 10)}T00:00:00`);
  return Number.isNaN(data.getTime()) ? String(valor).slice(0, 10) : data.toLocaleDateString("pt-BR");
}

function situacao(evento) {
  const estado = TempoEvento.status(evento);
  if (estado === "andamento") return "Ativo";
  if (estado === "concluido") return "Encerrado";
  if (estado === "futuro") return "Em breve";
  return "—";
}

const COLUNAS = {
  geral: [
    { titulo: "Evento", texto: (e) => e.titulo || "—", extra: (e) => `${e.tipo_evento || "Evento"} · ${formatarData(e.data_evento)}` },
    { titulo: "Situação", texto: situacao },
    { titulo: "Vagas", texto: (e) => e.numero_vagas },
    { titulo: "Presença", texto: (e) => e.presentes },
    { titulo: "Carga horária", texto: (e) => TempoEvento.duracaoTexto(e) },
    { titulo: "Data", texto: (e) => formatarData(e.data_evento) },
    { titulo: "Criador", texto: (e) => e.criado_por_nome || e.organizador || "—" },
  ],
  eventos: [
    { titulo: "Evento", texto: (e) => e.titulo || "—", extra: (e) => `${e.tipo_evento || "Evento"} · ${formatarData(e.data_evento)}` },
    { titulo: "Situação", texto: situacao },
    { titulo: "Vagas", texto: (e) => e.numero_vagas },
    { titulo: "Presença", texto: (e) => e.presentes },
    { titulo: "Data", texto: (e) => formatarData(e.data_evento) },
    { titulo: "Organizador", texto: (e) => e.organizador || "—" },
  ],
  usuarios: [
    { titulo: "Participantes", texto: (u) => u.nome || "—" },
    { titulo: "Matrícula/Siape", texto: (u) => u.matricula || "—" },
    { titulo: "E-mail", texto: (u) => u.email || "—" },
    { titulo: "Usuário", texto: (u) => u.tipo || "—" },
  ],
};

function linhasFiltradas() {
  const termo = termoAtual.trim().toLocaleLowerCase("pt-BR");
  if (!termo) return dadosAtuais;
  return dadosAtuais.filter((item) =>
    COLUNAS[tipoAtual]
      .map((coluna) => String(coluna.texto(item) ?? ""))
      .join(" ")
      .toLocaleLowerCase("pt-BR")
      .includes(termo),
  );
}

function renderizar() {
  const tabela = document.getElementById("tabela-relatorio");
  if (!tabela) return;
  tabela.innerHTML = "";

  const linhas = linhasFiltradas();
  if (!linhas.length) {
    const vazio = document.createElement("p");
    vazio.className = "relatorio-vazio";
    vazio.textContent = "Nenhum dado encontrado para os filtros escolhidos.";
    tabela.appendChild(vazio);
    return;
  }

  const colunas = COLUNAS[tipoAtual];
  const grade = document.createElement("div");
  grade.className = "relatorio-grade";
  grade.style.gridTemplateColumns = `repeat(${colunas.length}, minmax(140px, 1fr))`;

  colunas.forEach((coluna) => {
    const bloc = document.createElement("div");
    bloc.className = "relatorio-coluna";

    const titulo = document.createElement("h2");
    titulo.textContent = coluna.titulo;
    bloc.appendChild(titulo);

    linhas.forEach((item) => {
      const paragrafo = document.createElement("p");
      paragrafo.textContent = String(coluna.texto(item) ?? "—");
      if (coluna.extra) {
        const detalhe = document.createElement("small");
        detalhe.textContent = coluna.extra(item);
        paragrafo.appendChild(detalhe);
      }
      bloc.appendChild(paragrafo);
    });

    grade.appendChild(bloc);
  });

  tabela.appendChild(grade);
}

async function carregar() {
  const tabela = document.getElementById("tabela-relatorio");
  if (!tabela) return;
  tabela.innerHTML = '<p class="carregando">Carregando relatório...</p>';

  try {
    const params = new URLSearchParams();
    if (tipoAtual !== "usuarios") {
      const inicio = document.getElementById("filtro-inicio").value;
      const fim = document.getElementById("filtro-fim").value;
      if (inicio) params.set("inicio", inicio);
      if (fim) params.set("fim", fim);
    }

    const url =
      tipoAtual === "usuarios"
        ? "/relatorios/usuarios"
        : `/relatorios/eventos?${params.toString()}`;
    const resposta = await fetch(url, {
      credentials: "include",
      cache: "no-store",
    });
    const dados = await resposta.json().catch(() => null);
    if (!resposta.ok || !dados || !dados.success) {
      throw new Error((dados && dados.message) || "Não foi possível gerar o relatório.");
    }

    dadosAtuais =
      tipoAtual === "usuarios" ? dados.usuarios || [] : dados.eventos || [];
    renderizar();
  } catch (erro) {
    tabela.innerHTML = "";
    const aviso = document.createElement("p");
    aviso.className = "relatorio-vazio";
    aviso.textContent = erro.message || "Erro ao gerar relatório.";
    tabela.appendChild(aviso);
  }
}

function baixarCsv() {
  const colunas = COLUNAS[tipoAtual];
  const escapar = (valor) => `"${String(valor ?? "").replace(/"/g, '""')}"`;
  const linhas = [
    colunas.map((coluna) => escapar(coluna.titulo)).join(";"),
    ...linhasFiltradas().map((item) =>
      colunas.map((coluna) => escapar(coluna.texto(item))).join(";"),
    ),
  ];
  const blob = new Blob(["\uFEFF" + linhas.join("\r\n")], {
    type: "text/csv;charset=utf-8",
  });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `relatorio-${tipoAtual}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(link.href);
}

document.addEventListener("DOMContentLoaded", async () => {
  // Organizador acessa somente o relatório dos eventos que criou.
  let ehAdmin = false;
  try {
    const resposta = await fetch("/sessao", {
      credentials: "include",
      cache: "no-store",
    });
    if (resposta.ok) {
      const dados = await resposta.json();
      ehAdmin = Boolean(dados.usuario && dados.usuario.tipo === "admin");
    }
  } catch (erro) {
    console.warn("Não foi possível identificar o perfil:", erro);
  }

  const opcaoAdicionarAdm = document.getElementById("opcao-adicionar-adm");
  if (opcaoAdicionarAdm) {
    opcaoAdicionarAdm.style.display = ehAdmin ? "flex" : "none";
  }

  if (!ehAdmin) {
    document.querySelectorAll(".tipo-relatorio").forEach((botao) => {
      if (botao.dataset.tipo !== "eventos") {
        botao.remove();
      } else {
        botao.classList.add("ativo");
        tipoAtual = "eventos";
      }
    });
  }

  document.querySelectorAll(".tipo-relatorio").forEach((botao) => {
    botao.addEventListener("click", () => {
      document
        .querySelectorAll(".tipo-relatorio")
        .forEach((outro) => outro.classList.remove("ativo"));
      botao.classList.add("ativo");
      tipoAtual = botao.dataset.tipo;
      carregar();
    });
  });

  document.getElementById("btn-gerar").addEventListener("click", carregar);
  document.getElementById("btn-baixar").addEventListener("click", baixarCsv);

  const busca = document.getElementById("filtro-busca");
  let timer = null;
  busca.addEventListener("input", () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      termoAtual = busca.value;
      renderizar();
    }, 200);
  });

  carregar();
});
