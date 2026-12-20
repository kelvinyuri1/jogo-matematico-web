// Quiz de demonstracao da pagina Desafios.
// Perguntas alinhadas aos conteudos da biblioteca (paginas/conteudos.html).
// Quando a integracao real do grupo estiver pronta, trocar PERGUNTAS pela
// resposta do endpoint, mantendo o mesmo formato.

const PERGUNTAS = [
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

  let indice = 0;
  let pontos = 0;
  let respondido = false;

  function atualizarCabecalho() {
    etapa.textContent = `Pergunta ${Math.min(indice + 1, PERGUNTAS.length)} de ${PERGUNTAS.length}`;
    placar.textContent = `Pontos: ${pontos}`;
    barra.style.transform = `scaleX(${indice / PERGUNTAS.length})`;
  }

  function mostrarPergunta() {
    respondido = false;
    const atual = PERGUNTAS[indice];
    atualizarCabecalho();
    perguntaEl.textContent = atual.pergunta;
    feedbackEl.hidden = true;
    acoesEl.hidden = true;
    opcoesEl.innerHTML = atual.opcoes
      .map((texto, i) => `<button type="button" class="opcao" data-indice="${i}">${texto}</button>`)
      .join("");

    opcoesEl.querySelectorAll(".opcao").forEach((botao) => {
      botao.addEventListener("click", () => responder(Number(botao.dataset.indice)));
    });
  }

  function responder(escolha) {
    if (respondido) return;
    respondido = true;
    const atual = PERGUNTAS[indice];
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
    feedbackEl.innerHTML = `<p><strong>${certa ? "Isso aí, resposta certa!" : "Quase lá."}</strong> ${atual.explicacao}</p>`;
    acoesEl.hidden = false;
    atualizarCabecalho();
    barra.style.transform = `scaleX(${(indice + 1) / PERGUNTAS.length})`;
    document.querySelector("#quiz-proxima").focus();
  }

  function avancar() {
    indice += 1;
    if (indice >= PERGUNTAS.length) {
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
    notaEl.textContent = `${pontos} de ${PERGUNTAS.length}`;
    textoFinalEl.textContent =
      pontos === PERGUNTAS.length
        ? "Perfeito! Você acertou todas. Veja sua posição no ranking."
        : pontos >= 3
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

  mostrarPergunta();
});
