// Quiz da pagina Desafios.
//
// Fluxo normal: 5 chamadas para GET /api/questoes da integracao
// (js/api.js). Cada chamada sorteia 1 questao; se o usuario estiver logado,
// as ja resolvidas sao excluidas pelo historico. Repeticoes sao filtradas.
// Se a API estiver fora do ar, o quiz usa as perguntas de demonstracao
// abaixo e avisa "(demonstracao)" na etapa, para o jogo nunca travar.

const PERGUNTAS_DEMO = [
  {
    categoria: "Operações",
    pergunta: "Quanto é 12 + 15?",
    opcoes: ["25", "27", "29", "17"],
    correta: 1,
    explicacao: "Juntamos as parcelas: 12 mais 15 dá 27. Revise em Adição sem mistério."
  },
  {
    categoria: "Frações",
    pergunta: "Em 3/4, quantas partes do inteiro foram consideradas?",
    opcoes: ["4", "1", "3", "7"],
    correta: 2,
    explicacao: "O numerador é 3: foram consideradas 3 partes. Veja Entendendo as frações."
  },
  {
    categoria: "Geometria",
    pergunta: "Quantos lados tem um triângulo?",
    opcoes: ["4 lados", "5 lados", "2 lados", "3 lados"],
    correta: 3,
    explicacao: "Triângulos têm 3 lados e 3 vértices. Confira em Formas geométricas."
  },
  {
    categoria: "Operações",
    pergunta: "Quanto é 25% de 100?",
    opcoes: ["25", "50", "100", "75"],
    correta: 0,
    explicacao: "Porcentagem é quantidade em cada 100: 25% de 100 é 25. Veja Primeiros passos em porcentagem."
  },
  {
    categoria: "Operações",
    pergunta: "Quanto é 9 × 6?",
    opcoes: ["56", "54", "63", "45"],
    correta: 1,
    explicacao: "9 × 6 = 54. Se errou, volte ao conteúdo de Operações e tente de novo."
  }
];

const TOTAL_PERGUNTAS = 5;

document.addEventListener("DOMContentLoaded", () => {
  const etapa = document.querySelector("#quiz-etapa");
  const placar = document.querySelector("#quiz-placar");
  const barra = document.querySelector("#quiz-barra");
  const perguntaEl = document.querySelector("#quiz-pergunta");
  const opcoesEl = document.querySelector("#quiz-opcoes");
  const feedbackEl = document.querySelector("#quiz-feedback");
  const acoesEl = document.querySelector("#quiz-acoes");
  const finalEl = document.querySelector("#quiz-final");
  const notaEl = document.querySelector("#quiz-nota");
  const textoFinalEl = document.querySelector("#quiz-texto-final");
  const reiniciarBtn = document.querySelector("#quiz-reiniciar");

  if (!perguntaEl || !opcoesEl) return;

  let perguntas = [];
  let usandoDemonstracao = false;
  let indice = 0;
  let pontos = 0;
  let respondido = false;

  async function carregarPerguntas() {
    try {
      if (!window.MJ) throw new Error("js/api.js nao carregou.");
      const coletadas = [];
      const vistos = new Set();
      let tentativas = 0;
      while (coletadas.length < TOTAL_PERGUNTAS && tentativas < TOTAL_PERGUNTAS * 4) {
        tentativas += 1;
        const questao = await window.MJ.buscarQuestaoSorteada();
        if (!questao) break; // API avisou: nao ha mais questoes para o filtro
        const chave = questao.id != null ? `id:${questao.id}` : `texto:${questao.pergunta}`;
        if (vistos.has(chave)) continue;
        vistos.add(chave);
        coletadas.push(questao);
      }
      if (!coletadas.length) throw new Error("A API nao retornou nenhuma questao valida.");
      perguntas = coletadas;
      usandoDemonstracao = false;
    } catch (erro) {
      console.warn("API de questoes indisponivel; usando demonstracao.", erro);
      perguntas = PERGUNTAS_DEMO.map((item) => ({ ...item, opcoes: [...item.opcoes] }));
      usandoDemonstracao = true;
    }
  }

  function atualizarCabecalho() {
    const total = perguntas.length || TOTAL_PERGUNTAS;
    const sufixo = usandoDemonstracao ? " (demonstração)" : "";
    etapa.textContent = `Pergunta ${Math.min(indice + 1, total)} de ${total}${sufixo}`;
    placar.textContent = `Pontos: ${pontos}`;
    barra.style.transform = `scaleX(${total ? indice / total : 0})`;
  }

  function mostrarPergunta() {
    respondido = false;
    const atual = perguntas[indice];
    if (!atual) return;
    atualizarCabecalho();
    perguntaEl.textContent = atual.pergunta;
    feedbackEl.hidden = true;
    acoesEl.hidden = true;

    // Monta os botoes com textContent (texto vindo da API nao vira HTML).
    opcoesEl.replaceChildren();
    atual.opcoes.forEach((texto, i) => {
      const botao = document.createElement("button");
      botao.type = "button";
      botao.className = "opcao";
      botao.dataset.indice = String(i);
      botao.textContent = texto;
      botao.addEventListener("click", () => responder(i));
      opcoesEl.appendChild(botao);
    });
  }

  function responder(escolha) {
    if (respondido) return;
    respondido = true;
    const atual = perguntas[indice];
    const certa = escolha === atual.correta;
    if (certa) pontos += 1;

    opcoesEl.querySelectorAll(".opcao").forEach((botao, i) => {
      botao.disabled = true;
      if (i === atual.correta) botao.classList.add("correta");
      else if (i === escolha) botao.classList.add("errada");
    });

    feedbackEl.hidden = false;
    feedbackEl.className = `quiz-feedback ${certa ? "ok" : "erro"}`;
    feedbackEl.setAttribute("role", "status");
    const paragrafo = document.createElement("p");
    const forte = document.createElement("strong");
    forte.textContent = certa ? "Isso aí, resposta certa!" : "Quase lá.";
    paragrafo.appendChild(forte);
    if (atual.explicacao) paragrafo.appendChild(document.createTextNode(` ${atual.explicacao}`));
    feedbackEl.replaceChildren(paragrafo);
    acoesEl.hidden = false;
    atualizarCabecalho();
    barra.style.transform = `scaleX(${(indice + 1) / perguntas.length})`;
    document.querySelector("#quiz-proxima").focus();
  }

  function avancar() {
    indice += 1;
    if (indice >= perguntas.length) {
      mostrarFinal();
    } else {
      mostrarPergunta();
    }
  }

  function mostrarFinal() {
    perguntaEl.hidden = true;
    opcoesEl.hidden = true;
    feedbackEl.hidden = true;
    acoesEl.hidden = true;
    etapa.textContent = "Desafios concluídos";
    placar.textContent = `Pontos: ${pontos}`;
    barra.style.transform = "scaleX(1)";
    notaEl.textContent = `${pontos} de ${perguntas.length}`;
    textoFinalEl.textContent =
      pontos === perguntas.length
        ? "Perfeito! Você acertou todas. Veja sua posição no ranking."
        : pontos >= Math.ceil(perguntas.length / 2)
          ? "Mandou bem! Reforce os conteúdos em que errou e tente superar sua nota."
          : "Bom começo. Visite a biblioteca de conteúdos e volte para tentar de novo.";
    finalEl.hidden = false;
    reiniciarBtn.focus();
  }

  function reiniciar() {
    indice = 0;
    pontos = 0;
    finalEl.hidden = true;
    perguntaEl.hidden = false;
    opcoesEl.hidden = false;
    opcoesEl.querySelectorAll(".opcao").forEach((b) => b.remove());
    mostrarPergunta();
  }

  document.querySelector("#quiz-proxima")?.addEventListener("click", avancar);
  reiniciarBtn?.addEventListener("click", reiniciar);

  // Busca as questoes na API (com fallback) e so entao abre o quiz.
  carregarPerguntas().then(reiniciar);
});
