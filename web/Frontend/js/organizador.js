<<<<<<< HEAD
// ============================================================================
// organizador.js — tela do organizador
// Busca com paginação, skeleton, debounce, AbortController e timeout.
// ============================================================================

let controllerEventos = null;
let debounceTimer = null;
let termoAtual = "";
let paginaAtual = 1;

function obterLista() {
  return document.getElementById("lista-eventos");
}

function obterEstadoVazio() {
  return document.querySelector(".estado-vazio");
}

// ---------- Skeleton ----------
function mostrarSkeletons(qtd = 3) {
  const lista = obterLista();
  if (!lista) return;
  const vazio = obterEstadoVazio();
  if (vazio) vazio.style.display = "none";

  lista.innerHTML = "";
  for (let i = 0; i < qtd; i++) {
    const skeleton = document.createElement("div");
    skeleton.className = "skeleton-card";
    skeleton.setAttribute("aria-hidden", "true");
    skeleton.innerHTML = `
      <div class="skeleton-img"></div>
      <div class="skeleton-info">
        <div class="skeleton-line skeleton-title"></div>
        <div class="skeleton-line skeleton-sub"></div>
        <div class="skeleton-line skeleton-sub"></div>
      </div>`;
    lista.appendChild(skeleton);
  }
}

function esconderSkeletons() {
  const lista = obterLista();
  if (!lista) return;
  lista.querySelectorAll(".skeleton-card").forEach((el) => el.remove());
}

// ---------- Renderização ----------
function criarCardEvento(ev) {
  const card = document.createElement("article");
  card.className = "evento-card";

  const img = document.createElement("img");
  img.src = ev.imagem_evento || "assets/fundo.png";
  img.alt = ev.titulo || "Imagem do evento";
  img.loading = "lazy";
  img.decoding = "async";
  img.width = 300;
  img.height = 200;
  card.appendChild(img);

  const info = document.createElement("div");
  info.className = "evento-info";

  const titulo = document.createElement("h2");
  titulo.textContent = ev.titulo || "";
  info.appendChild(titulo);

  const data = ev.data_evento
    ? new Date(`${ev.data_evento}T00:00:00`).toLocaleDateString("pt-BR")
    : "";

  const campos = [
    ["Categoria", ev.categoria],
    ["Organizador", ev.organizador],
    ["Data", `${data} — ${ev.hora_inicio || ""} às ${ev.hora_fim || ""}`],
    ["Local", ev.local_eventos],
    ["Vagas", ev.numero_vagas],
    ["Descrição", ev.descricao],
  ];

  campos.forEach(([rotulo, valor]) => {
    const p = document.createElement("p");
    const strong = document.createElement("strong");
    strong.textContent = `${rotulo}: `;
    p.appendChild(strong);
    p.appendChild(document.createTextNode(valor ?? ""));
    info.appendChild(p);
  });

  card.appendChild(info);
  return card;
}

function renderizarEventos(eventos) {
  const lista = obterLista();
  const vazio = obterEstadoVazio();
  if (!lista) return;

  esconderSkeletons();
  lista.innerHTML = "";

  if (!eventos.length) {
    if (vazio) {
      vazio.style.display = "block";
      const p = vazio.querySelector("p");
      if (p) p.textContent = "NENHUM EVENTO ENCONTRADO";
    }
    return;
  }

  if (vazio) vazio.style.display = "none";
  eventos.forEach((ev) => lista.appendChild(criarCardEvento(ev)));
}

function renderizarPaginacao(pag) {
  let paginacao = document.getElementById("paginacao-eventos");

  if (!pag || pag.totalPages <= 1) {
    if (paginacao) paginacao.remove();
    return;
  }

  if (!paginacao) {
    paginacao = document.createElement("div");
    paginacao.id = "paginacao-eventos";
    paginacao.className = "paginacao";
    const lista = obterLista();
    if (lista && lista.parentNode) {
      lista.parentNode.insertBefore(paginacao, lista.nextSibling);
    }
  }

  paginacao.innerHTML = `
    ${
      pag.hasPrev
        ? `<button type="button" data-pagina="${pag.page - 1}">← Anterior</button>`
        : ""
    }
    <span>Página ${pag.page} de ${pag.totalPages}</span>
    ${
      pag.hasNext
        ? `<button type="button" data-pagina="${pag.page + 1}">Próxima →</button>`
        : ""
    }`;

  paginacao.querySelectorAll("button[data-pagina]").forEach((btn) => {
    btn.addEventListener("click", () => {
      carregarEventos(Number(btn.dataset.pagina));
    });
  });
}

function mostrarErroCarregamento(mensagem) {
  const vazio = obterEstadoVazio();
  esconderSkeletons();
  if (!vazio) return;

  vazio.style.display = "block";
  const p = vazio.querySelector("p");
  if (p) p.textContent = mensagem;

  let btn = vazio.querySelector(".btn-recarregar");
  if (!btn) {
    btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn-recarregar";
    btn.textContent = "Recarregar";
    vazio.appendChild(btn);
  }
  btn.onclick = () => carregarEventos(1);
}

// ---------- Controle de requisições ----------
function criarController() {
  if (controllerEventos) controllerEventos.abort();
  const controller = new AbortController();
  controller.temporizador = setTimeout(() => {
    controller.tempoEsgotado = true;
    controller.abort();
  }, 10000);
  controllerEventos = controller;
  return controller;
}

function finalizarController(controller) {
  clearTimeout(controller.temporizador);
  if (controllerEventos === controller) controllerEventos = null;
}

async function buscarEventos({ page = 1, busca = "" } = {}) {
  const controller = criarController();
  mostrarSkeletons();

  try {
    const params = new URLSearchParams({ page: String(page), limit: "12" });
    if (busca) params.set("busca", busca);

    const resposta = await fetch(`/eventos?${params.toString()}`, {
      credentials: "include", // envia o cookie de sessão
      signal: controller.signal,
    });

    const resultado = await resposta.json();
    if (!resposta.ok || !resultado.success) {
      throw new Error(resultado.message || "Falha ao buscar eventos.");
    }

    paginaAtual = resultado.pagination?.page || page;
    renderizarEventos(resultado.eventos || []);
    renderizarPaginacao(resultado.pagination);
  } catch (erro) {
    if (erro.name === "AbortError") {
      // Cancelamento intencional (nova busca/saída da página) não é erro.
      if (controller.tempoEsgotado) {
        mostrarErroCarregamento("A busca demorou demais. Tente novamente.");
      }
      return;
    }
    console.error("Erro ao carregar eventos:", erro);
    mostrarErroCarregamento("ERRO AO CARREGAR OS EVENTOS");
  } finally {
    finalizarController(controller);
  }
}

async function carregarEventos(page = 1) {
  return buscarEventos({ page, busca: termoAtual });
}

function executarPesquisa(termo) {
  if (debounceTimer) clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    termoAtual = (termo || "").trim();
    carregarEventos(1);
  }, 300);
}

// ---------- Perfil ----------
async function carregarPerfil() {
  try {
    const resposta = await fetch("/perfil", { credentials: "include" });
    const dados = await resposta.json();
    if (!dados.success || !dados.usuario) return;

    const foto = dados.usuario.fotoPerfil || dados.usuario.foto_perfil;
    if (foto) {
      document
        .querySelectorAll("#fotoPerfilCabecalho, img.perfil, #previewFoto")
        .forEach((img) => {
          img.src = foto;
          img.style.display = "block";
        });
      document
        .querySelectorAll("#iconeUsuarioPadrao, #iconeUsuarioPadraoCabecalho")
        .forEach((el) => {
          el.style.display = "none";
        });
    }
  } catch (e) {
    console.error("Erro ao carregar perfil:", e);
  }
}

// ---------- Inicialização ----------
document.addEventListener("DOMContentLoaded", () => {
  carregarPerfil();
  carregarEventos(1);

  const criarEvento = document.getElementById("criareventos");
  if (criarEvento) {
    criarEvento.addEventListener("click", () => {
      window.location.href = "criareventos.html";
    });
  }

  const input = document.querySelector(".pesquisa input");
  const botao = document.querySelector(".pesquisa button");
  if (input && botao) {
    botao.addEventListener("click", () => executarPesquisa(input.value));
    input.addEventListener("input", (e) => executarPesquisa(e.target.value));
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        executarPesquisa(input.value);
      }
    });
  }

  const menuLinks = document.querySelectorAll(".menu nav a");
  const tituloPagina = document.querySelector(".conteudo h1");
  const textoVazio = document.querySelector(".estado-vazio p");

  const abas = {
    Eventos: { titulo: "Eventos mais recentes", vazio: "NÃO HÁ NENHUM EVENTO" },
    "Meus eventos": {
      titulo: "Meus eventos criados",
      vazio: "VOCÊ AINDA NÃO CRIOU NENHUM EVENTO",
    },
    "Minhas inscrições": {
      titulo: "Minhas inscrições",
      vazio: "VOCÊ NÃO ESTÁ INSCRITO EM NENHUM EVENTO",
    },
    "Meus certificados": {
      titulo: "Meus certificados",
      vazio: "VOCÊ AINDA NÃO POSSUI CERTIFICADOS",
    },
  };

  menuLinks.forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      menuLinks.forEach((l) => l.classList.remove("ativo"));
      link.classList.add("ativo");

      const texto = link.textContent.trim();
      let chave = "Eventos";
      if (texto.includes("Meus eventos")) chave = "Meus eventos";
      else if (texto.includes("Minhas inscrições")) chave = "Minhas inscrições";
      else if (texto.includes("Meus certificados")) chave = "Meus certificados";

      if (abas[chave]) {
        if (tituloPagina) tituloPagina.textContent = abas[chave].titulo;
        if (textoVazio) textoVazio.textContent = abas[chave].vazio;
      }

      if (criarEvento) {
        criarEvento.style.display = chave === "Meus eventos" ? "block" : "none";
      }

      const lista = obterLista();
      if (chave === "Eventos") {
        termoAtual = "";
        if (input) input.value = "";
        carregarEventos(1);
      } else if (lista) {
        if (controllerEventos) controllerEventos.abort();
        lista.innerHTML = "";
        const paginacao = document.getElementById("paginacao-eventos");
        if (paginacao) paginacao.remove();
        const vazio = obterEstadoVazio();
        if (vazio) vazio.style.display = "block";
      }
    });
  });

  const voltarTopo = document.querySelector(".voltar-topo");
  if (voltarTopo) {
    window.addEventListener("scroll", () => {
      voltarTopo.style.display = window.scrollY > 250 ? "block" : "none";
    });
    voltarTopo.style.display = "none";
  }
});

window.addEventListener("beforeunload", () => {
  if (controllerEventos) controllerEventos.abort();
});

// ---------- Modal / ações ----------
function abrirPerfil() {
  localStorage.setItem("paginaOrigem", "organizador.html");
  const modal = document.getElementById("modalPerfil");
  if (modal) modal.style.display = "flex";
}

function fecharPerfil() {
  const modal = document.getElementById("modalPerfil");
  if (modal) modal.style.display = "none";
}

function fecharPerfilFora(event) {
  if (event.target.id === "modalPerfil") fecharPerfil();
}

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") fecharPerfil();
});

function senhareset() {
  window.location.href = "redefinirsenha.html";
}

async function sair() {
  if (!confirm("Deseja realmente sair?")) return;
  try {
    await fetch("/logout", { method: "POST", credentials: "include" });
  } catch (e) {
    console.error("Erro ao encerrar sessão:", e);
  }
  [
    "tipoUsuario",
    "matricula",
    "matriculaLogada",
    "fotoPerfil",
    "paginaOrigem",
  ].forEach((chave) => localStorage.removeItem(chave));
  window.location.href = "login.html";
}
=======
// ============================================================
// organizador.js — tela do ORGANIZADOR (organizador.html)
// ============================================================

// Busca os eventos no backend (GET /eventos) e renderiza os cards na tela
async function carregarEventos() {
    const lista = document.getElementById('lista-eventos');
    const estadoVazio = document.querySelector('.estado-vazio');
    if (!lista) return;

    try {
        const resposta = await fetch('/eventos');
        const resultado = await resposta.json();

        if (!resposta.ok || !resultado.success) {
            throw new Error(resultado.message || 'Falha ao buscar eventos.');
        }

        const eventos = resultado.eventos || [];
        lista.innerHTML = '';

        if (eventos.length === 0) {
            if (estadoVazio) estadoVazio.style.display = 'block';
            return;
        }

        if (estadoVazio) estadoVazio.style.display = 'none';

        eventos.forEach((ev) => {
            const card = document.createElement('article');
            card.className = 'evento-card';

            const img = document.createElement('img');
            img.src = ev.imagem_evento;
            img.alt = ev.titulo || 'Imagem do evento';
            card.appendChild(img);

            const info = document.createElement('div');
            info.className = 'evento-info';

            const titulo = document.createElement('h2');
            titulo.textContent = ev.titulo;
            info.appendChild(titulo);

            const dataFormatada = ev.data_evento
                ? new Date(ev.data_evento).toLocaleDateString('pt-BR', { timeZone: 'UTC' })
                : '';

            const campos = [
                ['Categoria', ev.categoria],
                ['Organizador', ev.organizador],
                ['Data', `${dataFormatada} — ${ev.hora_inicio} às ${ev.hora_fim}`],
                ['Local', ev.local_eventos],
                ['Vagas', ev.numero_vagas],
                ['Descrição', ev.descricao]
            ];

            campos.forEach(([rotulo, valor]) => {
                const p = document.createElement('p');
                const strong = document.createElement('strong');
                strong.textContent = `${rotulo}: `;
                p.appendChild(strong);
                p.appendChild(document.createTextNode(valor ?? ''));
                info.appendChild(p);
            });

            card.appendChild(info);
            lista.appendChild(card);
        });
    } catch (erro) {
        console.error('Erro ao carregar eventos:', erro);
        if (estadoVazio) {
            estadoVazio.style.display = 'block';
            const p = estadoVazio.querySelector('p');
            if (p) p.textContent = 'ERRO AO CARREGAR OS EVENTOS';
        }
    }
}

document.addEventListener('DOMContentLoaded', () => {

    carregarEventos(); // carrega os eventos assim que a página abre

    // Botão "Criar evento" — só existe nesta tela (organizador)
    const criarevento = document.getElementById('criareventos');
    if (criarevento) {
        criarevento.addEventListener('click', () => {
            window.location.href = 'criareventos.html';
        });
    }

    // 2. Sistema de Pesquisa
    const inputPesquisa = document.querySelector('.pesquisa input');
    const btnPesquisa = document.querySelector('.pesquisa button');

    function executarPesquisa() {
        const termo = inputPesquisa.value.trim();
        if (termo !== "") {
            console.log(`Buscando por: ${termo}`);
        }
    }

    if (btnPesquisa && inputPesquisa) {
        btnPesquisa.addEventListener('click', executarPesquisa);
        inputPesquisa.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                executarPesquisa();
            }
        });
    }

    // 3. Navegação do Menu Lateral (SPA / Troca dinâmica de conteúdo na mesma página)
    const menuLinks = document.querySelectorAll('.menu nav a');
    const tituloPagina = document.querySelector('.conteudo h1');
    const textoEstadoVazio = document.querySelector('.estado-vazio p');

    // Configuração dos textos para cada aba
    const conteudosAbas = {
        "Eventos": {
            titulo: "Eventos mais recentes",
            vazio: "NÃO HÁ NENHUM EVENTO"
        },
        "Meus eventos": {
            titulo: "Meus eventos criados",
            vazio: "VOCÊ AINDA NÃO CRIOU NENHUM EVENTO",
        },
        "Minhas inscrições": {
            titulo: "Minhas inscrições",
            vazio: "VOCÊ NÃO ESTÁ INSCRITO EM NENHUM EVENTO"
        },
        "Meus certificados": {
            titulo: "Meus certificados",
            vazio: "VOCÊ AINDA NÃO POSSUI CERTIFICADOS"
        }
    };

    menuLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault(); // Evita recarregar a página

            // Remove a classe 'ativo' de todos e adiciona no clicado
            menuLinks.forEach(l => l.classList.remove('ativo'));
            link.classList.add('ativo');

            // Identifica qual aba foi clicada com base no texto
            const textoCompleto = link.textContent.trim();
            let chaveAba = "Eventos";

            if (textoCompleto.includes("Meus eventos")) chaveAba = "Meus eventos";
            else if (textoCompleto.includes("Minhas inscrições")) chaveAba = "Minhas inscrições";
            else if (textoCompleto.includes("Meus certificados")) chaveAba = "Meus certificados";

            // Altera o título e a mensagem de estado vazio dinamicamente
            if (conteudosAbas[chaveAba]) {
                if (tituloPagina) tituloPagina.textContent = conteudosAbas[chaveAba].titulo;
                if (textoEstadoVazio) textoEstadoVazio.textContent = conteudosAbas[chaveAba].vazio;
            }

            const btnCriarEvento = document.getElementById('criareventos');
            if (btnCriarEvento) {
             
                if (chaveAba === "Meus eventos") {
                    btnCriarEvento.style.display = 'block'; // Mostra o botão
                } else {
                    btnCriarEvento.style.display = 'none';  // Oculta nas outras abas
                }
            }
            // ========================================================

            // Aba "Eventos" recarrega todos os eventos;
            // as outras abas limpam a lista e mostram a mensagem de estado vazio
            const lista = document.getElementById('lista-eventos');
            const estadoVazio = document.querySelector('.estado-vazio');
            if (chaveAba === "Eventos") {
                carregarEventos();
            } else if (lista) {
                lista.innerHTML = '';
                if (estadoVazio) estadoVazio.style.display = 'block';
            }
        });
    });

    // 4. Comportamento dinâmico do Botão "Voltar ao Topo"
    const btnVoltarTopo = document.querySelector('.voltar-topo');

    if (btnVoltarTopo) {
        window.addEventListener('scroll', () => {
            if (window.scrollY > 250) {
                btnVoltarTopo.style.display = 'block';
            } else {
                btnVoltarTopo.style.display = 'none';
            }
        });

        // Oculta o botão se já carregar a página no topo
        if (window.scrollY <= 250) {
            btnVoltarTopo.style.display = 'none';
        }
    }

});

// 5. MODAL DO PERFIL
function abrirPerfil() {
    localStorage.setItem("paginaOrigem", "organizador.html");
    const modal = document.getElementById("modalPerfil");
    modal.style.display = "flex";
}

function fecharPerfil() {
    const modal = document.getElementById("modalPerfil");
    modal.style.display = "none";
}

function fecharPerfilFora(event) {
    if (event.target.id === "modalPerfil") {
        fecharPerfil();
    }
}

document.addEventListener("keydown", function(event) {
    if (event.key === "Escape") {
        fecharPerfil();
    }
});

function senhareset() {
    window.location.href = "redefinirsenha.html";
}

function sair() {
    const confirmar = confirm("Deseja realmente sair?");
    if (confirmar) {
        window.location.href = "login.html";
    }
}
>>>>>>> 1b9079c94cba0cd4a2c7874dd3ad2f8820fedc06
