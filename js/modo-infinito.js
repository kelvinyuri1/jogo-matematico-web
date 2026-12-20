document.addEventListener("DOMContentLoaded", () => {
  const etapa = document.querySelector("#infinito-etapa");
  const pontos = document.querySelector("#infinito-pontos");
  const barra = document.querySelector("#infinito-barra");
  const pergunta = document.querySelector("#infinito-pergunta");
  const opcoes = document.querySelector("#infinito-opcoes");
  const feedback = document.querySelector("#infinito-feedback");
  const proxima = document.querySelector("#infinito-proxima");
  const reiniciar = document.querySelector("#infinito-reiniciar");
  const painelJogo = document.querySelector("#infinito-painel-jogo");
  const painelFim = document.querySelector("#infinito-painel-fim");
  const estado = document.querySelector("#infinito-estado");
  const aluno = document.querySelector("#infinito-aluno");
  const sair = document.querySelector("#infinito-sair");
  const erroFim = document.querySelector("#infinito-fim-erro");
  if (!pergunta || !opcoes) return;

  if (!window.JogoAPI.hasSession()) {
    window.location.replace("login.html?next=infinito");
    return;
  }

  let questionId = null;
  let bloqueado = false;

  function atualizarProgresso(progress = {}) {
    const resolvidas = Number(progress.resolvedCount || 0);
    const total = Number(progress.totalQuestions || 50);
    const placar = Number(progress.score || 0);
    etapa.textContent = `${resolvidas} de ${total} questões respondidas`;
    pontos.textContent = `${placar} ${placar === 1 ? "ponto" : "pontos"}`;
    barra.style.transform = `scaleX(${Math.min(resolvidas / Math.max(total, 1), 1)})`;
    barra.parentElement.setAttribute("aria-valuenow", String(resolvidas));
    barra.parentElement.setAttribute("aria-valuemax", String(total));
  }

  function mostrarErro(texto) {
    estado.hidden = false;
    estado.className = "mensagem-api erro";
    estado.textContent = texto;
  }

  function mostrarConclusao(progress = {}) {
    atualizarProgresso({ ...progress, totalQuestions: progress.totalQuestions || 50 });
    painelJogo.hidden = true;
    painelFim.hidden = false;
    estado.hidden = true;
    reiniciar.focus();
  }

  async function carregarProxima() {
    if (bloqueado) return;
    bloqueado = true;
    proxima.disabled = true;
    estado.hidden = false;
    estado.className = "mensagem-api";
    estado.textContent = "Sorteando uma questão...";
    feedback.hidden = true;
    opcoes.replaceChildren();

    try {
      const resposta = await window.JogoAPI.getNextQuestion();
      if (resposta.status === "completed") {
        mostrarConclusao(resposta.progress);
        return;
      }

      const item = resposta.question;
      if (!item || item.id === undefined || !Array.isArray(item.choices)) {
        throw new Error("A API devolveu uma questão em formato inesperado.");
      }
      questionId = item.id;
      pergunta.textContent = item.statement;
      item.choices.forEach((texto, indice) => {
        const botao = document.createElement("button");
        botao.type = "button";
        botao.className = "opcao";
        botao.textContent = texto;
        botao.addEventListener("click", () => responder(indice, botao));
        opcoes.append(botao);
      });
      estado.hidden = true;
      proxima.hidden = true;
    } catch (erro) {
      if (erro.status === 401) {
        window.location.replace("login.html?next=infinito");
        return;
      }
      mostrarErro(erro.message === "API_URL_NOT_CONFIGURED"
        ? "A URL da API ainda não foi configurada. Peça o endereço ao Arthur."
        : erro.message);
    } finally {
      bloqueado = false;
      proxima.disabled = false;
    }
  }

  async function responder(answerIndex, botaoEscolhido) {
    if (bloqueado || questionId === null) return;
    bloqueado = true;
    opcoes.querySelectorAll("button").forEach((botao) => { botao.disabled = true; });

    try {
      const resultado = await window.JogoAPI.markQuestionAsSolved(questionId, answerIndex);
      atualizarProgresso(resultado.progress);
      feedback.hidden = false;
      feedback.className = `quiz-feedback ${resultado.correct ? "ok" : "erro"}`;
      feedback.textContent = `${resultado.correct ? "Resposta certa!" : "Resposta incorreta."} ${resultado.explanation || ""}`;
      if (resultado.correct) botaoEscolhido.classList.add("correta");
      else botaoEscolhido.classList.add("errada");
      proxima.hidden = false;
      proxima.focus();
    } catch (erro) {
      if (erro.status === 401) {
        window.location.replace("login.html?next=infinito");
        return;
      }
      if (erro.status === 409 || erro.code === "QUESTION_ALREADY_SOLVED") {
        feedback.hidden = false;
        feedback.className = "quiz-feedback";
        feedback.textContent = "Essa questão já foi registrada em outra aba. Vamos buscar outra.";
        proxima.hidden = false;
      } else {
        mostrarErro(erro.message === "API_URL_NOT_CONFIGURED"
          ? "A URL da API ainda não foi configurada. Peça o endereço ao Arthur."
          : erro.message);
        opcoes.querySelectorAll("button").forEach((botao) => { botao.disabled = false; });
      }
    } finally {
      bloqueado = false;
    }
  }

  async function iniciar() {
    try {
      const sessao = await window.JogoAPI.getSession();
      aluno.textContent = sessao.user?.name || "Jogador";
      atualizarProgresso(sessao.progress);
      await carregarProxima();
    } catch (erro) {
      if (erro.status === 401) {
        window.location.replace("login.html?next=infinito");
        return;
      }
      mostrarErro(erro.message === "API_URL_NOT_CONFIGURED"
        ? "A URL da API ainda não foi configurada. Peça o endereço ao Arthur."
        : erro.message);
    }
  }

  proxima.addEventListener("click", carregarProxima);
  reiniciar.addEventListener("click", async () => {
    if (!window.confirm("Quer apagar seu progresso e começar um novo ciclo de 50 questões?")) return;
    reiniciar.disabled = true;
    try {
      await window.JogoAPI.resetUserProgress();
      erroFim.hidden = true;
      painelFim.hidden = true;
      painelJogo.hidden = false;
      atualizarProgresso({ resolvedCount: 0, totalQuestions: 50, score: 0 });
      await carregarProxima();
    } catch (erro) {
      erroFim.hidden = false;
      erroFim.textContent = erro.message === "API_URL_NOT_CONFIGURED"
        ? "A URL da API ainda não foi configurada."
        : erro.message;
    } finally {
      reiniciar.disabled = false;
    }
  });
  sair.addEventListener("click", () => {
    window.JogoAPI.logout();
    window.location.assign("login.html");
  });

  iniciar();
});
