// Biblioteca de conteudos: tenta a API de Integracao primeiro
// (GET /api/conteudos, ver js/api.js) e, se ela estiver fora do ar ou sem
// URL_CONTEUDOS configurada, usa a lista local de demonstracao abaixo —
// a busca nunca fica vazia por causa da API.
const respostaDemonstracao = {
  resultados: [
    {
      id: 1,
      titulo: "Entendendo as frações",
      categoria: "fracoes",
      nivel: "Iniciante",
      descricao: "Aprenda a representar partes de um inteiro e identificar numerador e denominador.",
      conteudo: "O denominador mostra em quantas partes iguais o inteiro foi dividido. O numerador mostra quantas dessas partes foram escolhidas. Exemplo: em 3/4, o inteiro foi dividido em 4 partes e estamos considerando 3.",
      concluido: true
    },
    {
      id: 2,
      titulo: "Adição sem mistério",
      categoria: "operacoes",
      nivel: "Iniciante",
      descricao: "Revise como juntar quantidades e organizar uma conta de adição.",
      conteudo: "Na adição, juntamos duas ou mais quantidades. Os números somados são chamados parcelas. Exemplo: 12 + 5 = 17.",
      concluido: false
    },
    {
      id: 3,
      titulo: "Formas geométricas",
      categoria: "geometria",
      nivel: "Iniciante",
      descricao: "Conheça algumas figuras planas e observe seus lados e vértices.",
      conteudo: "Triângulos têm 3 lados e 3 vértices. Quadrados e retângulos têm 4 lados e 4 vértices. Observe os lados e os cantos para reconhecer cada figura.",
      concluido: false
    },
    {
      id: 4,
      titulo: "Primeiros passos em porcentagem",
      categoria: "operacoes",
      nivel: "Intermediário",
      descricao: "Entenda o símbolo de porcentagem e sua relação com partes de 100.",
      conteudo: "Porcentagem significa uma quantidade em cada 100. O símbolo usado é %. Exemplo: 25% representa 25 partes de um total de 100.",
      concluido: false
    }
  ]
};

async function buscarConteudos(termo) {
  // 1) API de integracao (quando a API de Conteudos do Grupo 4 estiver ligada).
  try {
    if (!window.MJ) throw new Error("js/api.js nao carregou.");
    const daApi = await window.MJ.buscarConteudosAPI(termo);
    if (Array.isArray(daApi) && daApi.length) {
      return { resultados: daApi.map((item) => ({
        id: item.id ?? null,
        titulo: item.titulo || item.nome || "Conteúdo",
        categoria: item.categoria || "geral",
        nivel: item.nivel || "Geral",
        descricao: item.descricao || item.resumo || "",
        conteudo: item.conteudo || item.texto || item.descricao || "",
        concluido: Boolean(item.concluido)
      })) };
    }
  } catch (erro) {
    console.warn("API de conteudos indisponivel; usando demonstracao local.", erro);
  }

  // 2) Fallback local (mesma busca de antes, sem mexer no resto da tela).
  const busca = termo.trim().toLocaleLowerCase("pt-BR");
  const resultados = respostaDemonstracao.resultados.filter((item) => {
    const texto = `${item.titulo} ${item.categoria} ${item.descricao} ${item.conteudo}`.toLocaleLowerCase("pt-BR");
    return texto.includes(busca);
  });
  return { resultados };
}

function escaparHTML(valor = "") {
  return String(valor).replace(/[&<>"']/g, (caractere) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[caractere]);
}

function criarCartao(item) {
  const icones = { fracoes: "½", operacoes: "＋", geometria: "△" };
  const cores = { fracoes: "icone-amarelo", operacoes: "icone-teal", geometria: "icone-coral" };
  const nomesCategoria = { fracoes: "Frações", operacoes: "Operações", geometria: "Geometria" };
  const categoria = escaparHTML(nomesCategoria[item.categoria] || "Conteúdo");
  const titulo = escaparHTML(item.titulo);
  const descricao = escaparHTML(item.descricao);
  const conteudo = escaparHTML(item.conteudo);
  const nivel = escaparHTML(item.nivel || "Geral");
  const concluido = Boolean(item.concluido);
  const estado = concluido ? "Concluído" : "Pendente";
  const classeEstado = concluido ? "concluido" : "pendente";
  const icone = escaparHTML(icones[item.categoria] || "∑");
  const cor = cores[item.categoria] || "icone-coral";
  const classeCategoria = escaparHTML(`cat-${item.categoria || "geral"}`);

  return `<article class="card-conteudo ${classeCategoria}">
    <div class="icone-conteudo ${cor}" aria-hidden="true">${icone}</div>
    <div class="meta-conteudo"><span>${categoria}</span><span class="nivel">${nivel}</span></div>
    <h3>${titulo}</h3>
    <p>${descricao}</p>
    <details class="detalhe-conteudo">
      <summary class="link-conteudo">Ver conteúdo <span aria-hidden="true">＋</span></summary>
      <div class="texto-detalhe"><p>${conteudo}</p></div>
    </details>
    <div class="status-conteudo ${classeEstado}"><span aria-hidden="true">${concluido ? "✓" : "○"}</span> ${estado}</div>
  </article>`;
}

document.addEventListener("DOMContentLoaded", () => {
  const campo = document.querySelector("#pesquisa-conteudos");
  const botaoLimpar = document.querySelector("#limpar-pesquisa");
  const botoesFiltro = document.querySelectorAll(".filtro[data-filtro]");
  const lista = document.querySelector("#lista-conteudos");
  const contador = document.querySelector("#contador-conteudos");
  const semResultados = document.querySelector("#sem-resultados");
  const estado = document.querySelector("#estado-conteudos");

  if (!campo || !lista) return;

  let categoriaSelecionada = "todos";
  let timerPesquisa;

  async function atualizarConteudos() {
    estado.hidden = false;
    estado.textContent = "Carregando conteúdos...";
    lista.innerHTML = "";
    semResultados.hidden = true;

    try {
      const resposta = await buscarConteudos(campo.value);
      const resultados = Array.isArray(resposta.resultados) ? resposta.resultados : [];
      const filtrados = categoriaSelecionada === "todos"
        ? resultados
        : resultados.filter((item) => item.categoria === categoriaSelecionada);

      lista.innerHTML = filtrados.map(criarCartao).join("");
      contador.textContent = `${filtrados.length} ${filtrados.length === 1 ? "conteúdo" : "conteúdos"}`;
      estado.hidden = true;
      semResultados.hidden = filtrados.length > 0;
    } catch (erro) {
      estado.textContent = "Não foi possível carregar os conteúdos. Tente novamente mais tarde.";
      contador.textContent = "";
      console.error("Erro ao carregar conteúdos:", erro);
    }
  }

  botoesFiltro.forEach((botao) => {
    botao.addEventListener("click", () => {
      categoriaSelecionada = botao.dataset.filtro;
      botoesFiltro.forEach((item) => {
        const ativo = item === botao;
        item.classList.toggle("ativo", ativo);
        item.setAttribute("aria-pressed", String(ativo));
      });
      atualizarConteudos();
    });
  });

  campo.addEventListener("input", () => {
    clearTimeout(timerPesquisa);
    timerPesquisa = setTimeout(atualizarConteudos, 200);
  });

  botaoLimpar?.addEventListener("click", () => {
    campo.value = "";
    campo.focus();
    atualizarConteudos();
  });

  atualizarConteudos();
});
