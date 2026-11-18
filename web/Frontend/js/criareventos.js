const imagem = document.getElementById("imagem");
const preview = document.getElementById("preview");
const icone = document.querySelector(".area-imagem i");

imagem.addEventListener("change", function () {
  const arquivo = this.files[0];

  if (arquivo) {
    preview.src = URL.createObjectURL(arquivo);
    preview.style.display = "block";
    icone.style.display = "none";
  }
});

document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("formEvento");

  if (!form) {
    console.error("Formulário de criação de evento não encontrado na página.");
    return;
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault(); // impede o submit nativo do formulário

    const arquivoImagem = document.getElementById("imagem").files[0];

    if (!arquivoImagem) {
      alert("Envie a imagem do evento.");
      return;
    }

    const dados = new FormData();
    dados.append("imagem", arquivoImagem);
    dados.append("titulo", document.getElementById("titulo").value.trim());
    dados.append(
      "categoria",
      document.getElementById("categoria").value.trim(),
    );
    dados.append(
      "organizador",
      document.getElementById("organizador").value.trim(),
    );
    dados.append("data_evento", document.getElementById("data").value); // type="date" -> AAAA-MM-DD
    dados.append("hora_inicio", document.getElementById("inicio").value); // type="time" -> HH:MM
    dados.append("hora_fim", document.getElementById("finaliza").value);
    dados.append(
      "local_eventos",
      document.getElementById("local").value.trim(),
    );
    dados.append("numero_vagas", document.getElementById("vagas").value);
    dados.append(
      "descricao",
      document.getElementById("descricao").value.trim(),
    );

    try {
      const response = await fetch("/eventos", {
        method: "POST",
        body: dados,
      });

      const resultado = await response.json();

      if (response.ok && resultado.success) {
        // ========================================================
        // 👇 INÍCIO DA PARTE ALTERADA / ADICIONADA 👇
        // ========================================================

        // Pergunta se o organizador deseja cadastrar atividades para o evento recém-criado
        const adicionarAtividade = confirm(
          "Evento criado com sucesso! Deseja cadastrar atividades para este evento agora?",
        );

        if (adicionarAtividade) {
          // Redireciona para a tela de atividades passando o ID do evento gerado pelo banco
          window.location.href = `/crairatividade.html?evento_id=${resultado.id}`;
        } else {
          // Caso clique em "Cancelar", volta direto para a página do organizador
          window.location.href = "/organizador.html";
        }

        // ========================================================
        // 👆 FIM DA PARTE ALTERADA / ADICIONADA 👆
        // ========================================================
      } else {
        alert(
          "Erro: " + (resultado.message || "Não foi possível criar o evento."),
        );
      }
    } catch (error) {
      console.error("Erro na requisição:", error);
      alert("Erro de comunicação com o servidor.");
    }
  });
});
