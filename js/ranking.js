// Ranking da pagina paginas/ranking.html via GET /api/ranking (integracao).
// Se a API estiver fora do ar, a tabela de demonstracao que ja esta no HTML
// continua na tela (com o aviso "Dados de demonstracao").

document.addEventListener("DOMContentLoaded", async () => {
  const corpo = document.querySelector("#ranking-corpo");
  if (!corpo || !window.MJ) return;

  try {
    const participantes = await window.MJ.buscarRanking();
    if (!participantes.length) return;

    const campeaoTitulo = document.querySelector("#campeao-titulo");
    const campeaoPontos = document.querySelector("#campeao-pontos");
    const aviso = document.querySelector(".aviso-demo");
    if (campeaoTitulo) campeaoTitulo.textContent = `Liderança atual: ${participantes[0].nome}`;
    if (campeaoPontos) {
      campeaoPontos.textContent = `${participantes[0].pontos} pontos em ${participantes[0].desafios} desafios concluídos`;
    }
    if (aviso) aviso.textContent = "Dados atualizados da API de ranking.";

    corpo.replaceChildren();
    participantes.forEach((item, indice) => {
      const linha = document.createElement("tr");

      const celulaPosicao = document.createElement("td");
      const posicao = document.createElement("span");
      posicao.className = "posicao";
      posicao.textContent = String(indice + 1);
      celulaPosicao.appendChild(posicao);

      const celulaNome = document.createElement("td");
      celulaNome.textContent = item.nome;

      const celulaDesafios = document.createElement("td");
      celulaDesafios.textContent = String(item.desafios);

      const celulaPontos = document.createElement("td");
      celulaPontos.className = "pontos";
      celulaPontos.textContent = String(item.pontos);

      linha.append(celulaPosicao, celulaNome, celulaDesafios, celulaPontos);
      corpo.appendChild(linha);
    });
  } catch (erro) {
    console.warn("API de ranking indisponivel; mantendo dados de demonstracao.", erro);
  }
});
