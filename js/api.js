// Chamadas de API do jogo (front-end -> api/integracao.py -> APIs das equipes).
//
// A API de integracao roda com:  python api/integracao.py   (porta 5000)
// Se ela estiver fora do ar ou uma URL_* nao estiver configurada, quem chama
// recebe erro e usa o modo demonstracao local (fallback), sem travar a pagina.
//
// Usuario logado (paginas/login.html): id e nome ficam em localStorage
// "mj_usuario" e sao enviados como id_usuario para /api/questoes excluir as
// questoes que o usuario ja resolveu (historico da API de Login).

const MJ_API_BASE = "http://localhost:5000";
const MJ_TIMEOUT_MS = 3500;

async function mjFetch(caminho, opcoes = {}) {
  const controlador = new AbortController();
  const timer = setTimeout(() => controlador.abort(), MJ_TIMEOUT_MS);
  try {
    const resposta = await fetch(`${MJ_API_BASE}${caminho}`, {
      ...opcoes,
      signal: controlador.signal,
      headers: { "Content-Type": "application/json", ...(opcoes.headers || {}) }
    });
    let dados = null;
    try {
      dados = await resposta.json();
    } catch {
      dados = null;
    }
    if (!resposta.ok) {
      const mensagem = dados?.mensagem || dados?.erro || `Erro ${resposta.status} na API.`;
      throw new Error(mensagem);
    }
    return dados;
  } finally {
    clearTimeout(timer);
  }
}

function mjUsuario() {
  try {
    const bruto = localStorage.getItem("mj_usuario");
    return bruto ? JSON.parse(bruto) : null;
  } catch {
    return null;
  }
}

function mjSalvarUsuario(usuario) {
  localStorage.setItem("mj_usuario", JSON.stringify(usuario));
}

function mjSair() {
  localStorage.removeItem("mj_usuario");
}

// --- Questoes ---------------------------------------------------------------

// Aceita os formatos provaveis da API de Questoes e devolve o formato do quiz:
// { id, pergunta, opcoes: [textos], correta: indice, explicacao, categoria }
function mjNormalizarQuestao(bruta) {
  if (!bruta || typeof bruta !== "object") return null;

  const pergunta = bruta.pergunta || bruta.enunciado || bruta.questao || bruta.texto || "";
  const lista = bruta.opcoes || bruta.alternativas || bruta.escolhas || [];
  if (!pergunta || !Array.isArray(lista) || lista.length < 2) return null;

  let correta = -1;
  const opcoes = lista.map((opcao, indice) => {
    if (opcao && typeof opcao === "object") {
      if (opcao.correta === true || opcao.is_correta === true) correta = indice;
      return String(opcao.texto ?? opcao.opcao ?? opcao.label ?? "");
    }
    return String(opcao);
  });

  if (correta < 0) {
    const indiceBruto = bruta.correta ?? bruta.resposta_correta ?? bruta.indice_correta ?? bruta.gabarito;
    if (typeof indiceBruto === "number") correta = indiceBruto;
    else if (typeof indiceBruto === "string" && /^\d+$/.test(indiceBruto.trim())) {
      correta = Number(indiceBruto.trim());
    } else if (typeof indiceBruto === "string") {
      // A API mandou o texto da resposta certa em vez do indice.
      correta = opcoes.findIndex((texto) => texto.trim() === indiceBruto.trim());
    }
  }
  if (correta < 0 || correta >= opcoes.length) return null;

  return {
    id: bruta.id ?? null,
    categoria: bruta.categoria || bruta.materia || "",
    pergunta: String(pergunta),
    opcoes,
    correta,
    explicacao:
      bruta.explicacao || bruta.justificativa || bruta.feedback || ""
  };
}

// Uma chamada sorteia UMA questao na integracao. Devolve null se nao houver
// mais questoes para o filtro (resposta { questao: null, mensagem }).
async function mjBuscarQuestaoSorteada({ dificuldade = "", statusQuestoes = "nao_resolvidas" } = {}) {
  const parametros = new URLSearchParams();
  const usuario = mjUsuario();
  if (usuario?.id != null) parametros.set("id_usuario", String(usuario.id));
  if (dificuldade) parametros.set("dificuldade", dificuldade);
  if (statusQuestoes) parametros.set("status_questoes", statusQuestoes);

  const dados = await mjFetch(`/api/questoes?${parametros.toString()}`);
  if (!dados || dados.questao === null) return null;
  return mjNormalizarQuestao(dados.questao ?? dados);
}

// --- Login / Ranking / Conteudos -------------------------------------------

async function mjFazerLogin(email, senha) {
  const dados = await mjFetch("/api/login", {
    method: "POST",
    body: JSON.stringify({ email, senha })
  });
  const usuarioApi = dados?.usuario && typeof dados.usuario === "object" ? dados.usuario : dados;
  const id = usuarioApi?.id ?? usuarioApi?.id_usuario ?? null;
  const nome = usuarioApi?.nome ?? email.split("@")[0];
  return { id, nome, email, token: dados?.token || null };
}

async function mjBuscarRanking() {
  const dados = await mjFetch("/api/ranking");
  return mjNormalizarRanking(dados);
}

function mjNormalizarRanking(dados) {
  const lista = Array.isArray(dados)
    ? dados
    : dados?.ranking || dados?.resultados || dados?.participantes || [];
  if (!Array.isArray(lista)) return [];
  return lista
    .map((item) => ({
      nome: String(item?.nome || item?.participante || item?.usuario || item?.name || "Participante"),
      pontos: Number(item?.pontos ?? item?.pontuacao ?? item?.score ?? 0),
      desafios: Number(item?.desafios ?? item?.desafios_concluidos ?? item?.total_desafios ?? item?.partidas ?? 0)
    }))
    .sort((a, b) => b.pontos - a.pontos);
}

async function mjBuscarConteudosAPI(termo) {
  const parametros = new URLSearchParams();
  if (termo?.trim()) parametros.set("termo", termo.trim());
  const dados = await mjFetch(`/api/conteudos?${parametros.toString()}`);
  if (Array.isArray(dados)) return dados;
  return dados?.resultados || dados?.conteudos || [];
}

window.MJ = {
  base: MJ_API_BASE,
  usuario: mjUsuario,
  salvarUsuario: mjSalvarUsuario,
  sair: mjSair,
  buscarQuestaoSorteada: mjBuscarQuestaoSorteada,
  normalizarQuestao: mjNormalizarQuestao,
  fazerLogin: mjFazerLogin,
  buscarRanking: mjBuscarRanking,
  buscarConteudosAPI: mjBuscarConteudosAPI
};
