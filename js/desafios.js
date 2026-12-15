(() => {
  "use strict";

  const desafios = [
    {
      id: "fracoes-basico",
      titulo: "Desafio de frações",
      categoria: "fracoes",
      nomeCategoria: "Frações",
      nivel: "Fácil",
      xp: 50,
      icone: "½",
      descricao: "Pratique numerador, denominador e operações simples com frações.",
      questoes: [
        { pergunta: "Em uma fração, o número de baixo é chamado de:", opcoes: ["Numerador", "Denominador", "Resultado", "Múltiplo"], correta: 1, explicacao: "O denominador fica abaixo do traço e indica em quantas partes iguais o inteiro foi dividido." },
        { pergunta: "Qual fração representa metade de um inteiro?", opcoes: ["1/3", "1/4", "1/2", "2/3"], correta: 2, explicacao: "A fração 1/2 representa uma de duas partes iguais." },
        { pergunta: "Quanto é 1/4 + 1/4?", opcoes: ["1/2", "1/4", "2/8", "1 inteiro"], correta: 0, explicacao: "Como os denominadores são iguais, somamos os numeradores: 1/4 + 1/4 = 2/4 = 1/2." }
      ]
    },
    {
      id: "operacoes-rapidas",
      titulo: "Operações rápidas",
      categoria: "operacoes",
      nomeCategoria: "Operações",
      nivel: "Fácil",
      xp: 50,
      icone: "＋",
      descricao: "Resolva contas de adição, subtração e multiplicação.",
      questoes: [
        { pergunta: "Quanto é 18 + 7?", opcoes: ["24", "25", "26", "27"], correta: 1, explicacao: "18 + 7 = 25." },
        { pergunta: "Quanto é 40 − 16?", opcoes: ["22", "23", "24", "26"], correta: 2, explicacao: "40 − 16 = 24." },
        { pergunta: "Quanto é 6 × 4?", opcoes: ["20", "22", "24", "26"], correta: 2, explicacao: "6 vezes 4 é igual a 24." }
      ]
    },
    {
      id: "formas-geometricas",
      titulo: "Explorando a geometria",
      categoria: "geometria",
      nomeCategoria: "Geometria",
      nivel: "Médio",
      xp: 80,
      icone: "△",
      descricao: "Identifique figuras planas e suas principais características.",
      questoes: [
        { pergunta: "Quantos lados tem um triângulo?", opcoes: ["2", "3", "4", "5"], correta: 1, explicacao: "O triângulo é uma figura plana formada por três lados." },
        { pergunta: "Qual figura possui quatro lados iguais e quatro ângulos retos?", opcoes: ["Triângulo", "Círculo", "Quadrado", "Trapézio"], correta: 2, explicacao: "O quadrado possui quatro lados iguais e quatro ângulos retos." },
        { pergunta: "Quantos vértices tem um retângulo?", opcoes: ["2", "3", "4", "6"], correta: 2, explicacao: "O retângulo possui quatro vértices, que são seus quatro cantos." }
      ]
    },
    {
      id: "porcentagem-na-pratica",
      titulo: "Porcentagem na prática",
      categoria: "operacoes",
      nomeCategoria: "Operações",
      nivel: "Difícil",
      xp: 100,
      icone: "%",
      descricao: "Aplique porcentagens em situações do dia a dia.",
      questoes: [
        { pergunta: "Quanto é 10% de 200?", opcoes: ["10", "20", "30", "40"], correta: 1, explicacao: "10% é um décimo. Um décimo de 200 é 20." },
        { pergunta: "Um produto de R$ 80 recebeu desconto de 25%. Qual foi o valor do desconto?", opcoes: ["R$ 10", "R$ 15", "R$ 20", "R$ 25"], correta: 2, explicacao: "25% é um quarto. Um quarto de 80 é 20." },
        { pergunta: "Uma turma tem 30 estudantes. Se 50% participaram de uma atividade, quantos participaram?", opcoes: ["10", "12", "15", "20"], correta: 2, explicacao: "50% representa a metade. Metade de 30 é 15." }
      ]
    }
  ];

  const CHAVE = "matematica-em-jogo-progresso-desafios-v1";
  const estadoInicial = { concluidos: [], xp: 0, resultados: {} };

  function carregarProgresso() {
    try {
      const salvo = JSON.parse(localStorage.getItem(CHAVE));
      if (!salvo || !Array.isArray(salvo.concluidos)) return { ...estadoInicial };
      return {
        concluidos: salvo.concluidos,
        xp: Number(salvo.xp) || 0,
        resultados: salvo.resultados && typeof salvo.resultados === "object" ? salvo.resultados : {}
      };
    } catch {
      return { ...estadoInicial };
    }
  }

  let progresso = carregarProgresso();
  let categoriaSelecionada = "todos";
  let desafioAtual = null;
  let indiceQuestao = 0;
  let acertos = 0;
  let respostaSelecionada = null;
  let respostaConfirmada = false;

  const $ = (seletor) => document.querySelector(seletor);
  const lista = $("#lista-desafios");
  const campo = $("#pesquisa-desafios");
  const contador = $("#contador-desafios");
  const semResultados = $("#sem-resultados");
  const modal = $("#modal-desafio");

  function salvarProgresso() {
    localStorage.setItem(CHAVE, JSON.stringify(progresso));
  }

  function escaparHTML(valor) {
    return String(valor).replace(/[&<>"']/g, (caractere) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[caractere]);
  }

  function atualizarResumo() {
    $("#total-disponiveis").textContent = desafios.length;
    $("#total-xp").textContent = `${progresso.xp} XP`;
    $("#total-concluidos").textContent = progresso.concluidos.length;
  }

  function criarCartao(desafio) {
    const concluido = progresso.concluidos.includes(desafio.id);
    const categoria = escaparHTML(desafio.nomeCategoria);
    const titulo = escaparHTML(desafio.titulo);
    const descricao = escaparHTML(desafio.descricao);
    const status = concluido ? "✓ Desafio concluído" : "○ Pendente";
    const classeStatus = concluido ? "concluido" : "";
    const resultadoAnterior = progresso.resultados[desafio.id];
    const detalheAnterior = resultadoAnterior ? ` · Melhor resultado: ${resultadoAnterior.acertos}/${desafio.questoes.length}` : "";

    return `<article class="card-desafio">
      <div class="icone-desafio ${desafio.categoria}" aria-hidden="true">${escaparHTML(desafio.icone)}</div>
      <div class="meta-desafio"><span>${categoria}</span><span class="nivel-desafio">${escaparHTML(desafio.nivel)}</span></div>
      <h3>${titulo}</h3>
      <p>${descricao}</p>
      <div class="detalhes-desafio"><span>${desafio.questoes.length} questões</span><span class="xp-desafio">${desafio.xp} XP</span></div>
      <div class="status-desafio ${classeStatus}">${status}${escaparHTML(detalheAnterior)}</div>
      <button class="botao-iniciar" type="button" data-iniciar="${escaparHTML(desafio.id)}">${concluido ? "Jogar novamente" : "Iniciar desafio"}</button>
    </article>`;
  }

  function atualizarLista() {
    const termo = campo.value.trim().toLocaleLowerCase("pt-BR");
    const filtrados = desafios.filter((desafio) => {
      const correspondeCategoria = categoriaSelecionada === "todos" || desafio.categoria === categoriaSelecionada;
      const texto = `${desafio.titulo} ${desafio.nomeCategoria} ${desafio.descricao} ${desafio.nivel}`.toLocaleLowerCase("pt-BR");
      return correspondeCategoria && texto.includes(termo);
    });

    lista.innerHTML = filtrados.map(criarCartao).join("");
    contador.textContent = `${filtrados.length} ${filtrados.length === 1 ? "desafio" : "desafios"}`;
    semResultados.hidden = filtrados.length > 0;
    atualizarResumo();
  }

  function abrirDesafio(id) {
    desafioAtual = desafios.find((item) => item.id === id);
    if (!desafioAtual) return;
    indiceQuestao = 0;
    acertos = 0;
    respostaSelecionada = null;
    respostaConfirmada = false;
    $("#area-questao").hidden = false;
    $("#resultado-desafio").hidden = true;
    $("#modal-titulo").textContent = desafioAtual.titulo;
    renderizarQuestao();
    modal.showModal();
  }

  function renderizarQuestao() {
    const questao = desafioAtual.questoes[indiceQuestao];
    respostaSelecionada = null;
    respostaConfirmada = false;
    $("#numero-questao").textContent = `Questão ${indiceQuestao + 1} de ${desafioAtual.questoes.length}`;
    $("#pontuacao-atual").textContent = `${acertos} ${acertos === 1 ? "acerto" : "acertos"}`;
    $("#barra-progresso").style.width = `${(indiceQuestao / desafioAtual.questoes.length) * 100}%`;
    $("#texto-questao").textContent = questao.pergunta;
    $("#feedback-questao").textContent = "";
    $("#feedback-questao").className = "feedback-questao";
    $("#confirmar-resposta").hidden = false;
    $("#confirmar-resposta").disabled = true;
    $("#proxima-questao").hidden = true;

    $("#alternativas-questao").innerHTML = questao.opcoes.map((opcao, indice) => `
      <label class="alternativa">
        <input type="radio" name="resposta-desafio" value="${indice}">
        <span>${escaparHTML(opcao)}</span>
      </label>
    `).join("");

    $("#alternativas-questao").querySelectorAll('input[name="resposta-desafio"]').forEach((radio) => {
      radio.addEventListener("change", () => {
        if (respostaConfirmada) return;
        respostaSelecionada = Number(radio.value);
        $("#confirmar-resposta").disabled = false;
      });
    });
  }

  function confirmarResposta() {
    if (respostaSelecionada === null || respostaConfirmada) return;
    respostaConfirmada = true;
    const questao = desafioAtual.questoes[indiceQuestao];
    const acertou = respostaSelecionada === questao.correta;
    if (acertou) acertos += 1;

    const alternativas = $("#alternativas-questao").querySelectorAll(".alternativa");
    alternativas.forEach((label, indice) => {
      const radio = label.querySelector("input");
      radio.disabled = true;
      if (indice === questao.correta) label.classList.add("correta");
      else if (indice === respostaSelecionada) label.classList.add("incorreta");
    });

    const feedback = $("#feedback-questao");
    feedback.textContent = `${acertou ? "Muito bem! " : "Não foi dessa vez. "}${questao.explicacao}`;
    feedback.classList.add(acertou ? "correto" : "errado");
    $("#pontuacao-atual").textContent = `${acertos} ${acertos === 1 ? "acerto" : "acertos"}`;
    $("#confirmar-resposta").hidden = true;
    $("#proxima-questao").hidden = false;
    $("#proxima-questao").textContent = indiceQuestao === desafioAtual.questoes.length - 1 ? "Ver resultado" : "Próxima questão";
  }

  function finalizarDesafio() {
    const jaConcluido = progresso.concluidos.includes(desafioAtual.id);
    const xpGanho = jaConcluido ? 0 : Math.round((acertos / desafioAtual.questoes.length) * desafioAtual.xp);

    if (!jaConcluido) {
      progresso.concluidos.push(desafioAtual.id);
      progresso.xp += xpGanho;
    }
    progresso.resultados[desafioAtual.id] = {
      acertos,
      total: desafioAtual.questoes.length,
      data: new Date().toISOString()
    };
    salvarProgresso();
    atualizarResumo();
    atualizarLista();

    $("#area-questao").hidden = true;
    $("#resultado-desafio").hidden = false;
    $("#barra-progresso").style.width = "100%";
    $("#numero-questao").textContent = "Resultado";
    $("#pontuacao-atual").textContent = `${acertos}/${desafioAtual.questoes.length} acertos`;
    $("#mensagem-resultado").textContent = `Você acertou ${acertos} de ${desafioAtual.questoes.length} questões. ${jaConcluido ? "Este desafio já estava concluído, então seus XP não foram contabilizados novamente." : "O desafio foi marcado como concluído."}`;
    $("#xp-resultado").textContent = jaConcluido ? "0 XP adicionais" : `+${xpGanho} XP conquistados`;
  }

  $("#confirmar-resposta").addEventListener("click", confirmarResposta);
  $("#proxima-questao").addEventListener("click", () => {
    if (!respostaConfirmada) return;
    if (indiceQuestao < desafioAtual.questoes.length - 1) {
      indiceQuestao += 1;
      renderizarQuestao();
    } else {
      finalizarDesafio();
    }
  });

  $("#fechar-modal").addEventListener("click", () => modal.close());
  $("#concluir-modal").addEventListener("click", () => modal.close());
  modal.addEventListener("click", (evento) => {
    if (evento.target === modal) modal.close();
  });

  lista.addEventListener("click", (evento) => {
    const botao = evento.target.closest("[data-iniciar]");
    if (botao) abrirDesafio(botao.dataset.iniciar);
  });

  document.querySelectorAll(".filtro[data-filtro]").forEach((botao) => {
    botao.addEventListener("click", () => {
      categoriaSelecionada = botao.dataset.filtro;
      document.querySelectorAll(".filtro[data-filtro]").forEach((item) => {
        const ativo = item === botao;
        item.classList.toggle("ativo", ativo);
        item.setAttribute("aria-pressed", String(ativo));
      });
      atualizarLista();
    });
  });

  campo.addEventListener("input", atualizarLista);
  $("#limpar-pesquisa").addEventListener("click", () => {
    campo.value = "";
    campo.focus();
    atualizarLista();
  });

  atualizarLista();
})();
