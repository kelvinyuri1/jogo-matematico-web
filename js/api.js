// Cliente fino da API de integracao (front-end -> api/integracao.py).
//
// O front chama SOMENTE a integracao (localhost:5000) — nunca as APIs das
// equipes direto. O tratamento dos dados (campos, tipos, ordenacao) fica
// centralizado la (api/integracao.py, funcoes normalizar_*); aqui so se
// consome o contrato unico:
//
//   questao  {id, categoria, pergunta, opcoes[], correta, explicacao}
//   login    {id, nome, email, token}
//   ranking  [{posicao, nome, pontos, desafios}]
//   conteudo {id, titulo, categoria, nivel, descricao, conteudo, concluido}
//
// Se a integracao estiver fora do ar, quem chama recebe erro e usa o modo
// demonstracao local (fallback), sem travar a pagina.
// Usuario logado: {id, nome, email} em localStorage "mj_usuario"; o id vai
// como id_usuario para /api/questoes excluir as ja resolvidas.

const MJ_API_BASE = "http://localhost:5000";
const MJ_TIMEOUT_MS = 20000;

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
      const mensagem = dados?.mensagem || dados?.erro || dados?.error || `Erro ${resposta.status} na API.`;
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

// Uma chamada sorteia UMA questao ja tratada. Devolve null se nao houver
// mais questoes para o filtro (resposta { questao: null, mensagem }).
async function mjBuscarQuestaoSorteada({ dificuldade = "", statusQuestoes = "nao_resolvidas" } = {}) {
  const parametros = new URLSearchParams();
  const usuario = mjUsuario();
  if (usuario?.id != null) parametros.set("id_usuario", String(usuario.id));
  if (dificuldade) parametros.set("dificuldade", dificuldade);
  if (statusQuestoes) parametros.set("status_questoes", statusQuestoes);

  const dados = await mjFetch(`/api/questoes?${parametros.toString()}`);
  return dados?.questao ?? null;
}

// A integracao ja devolve a sessao {id, nome, email, token}.
async function mjFazerLogin(email, senha) {
  const dados = await mjFetch("/api/login", {
    method: "POST",
    body: JSON.stringify({ email, senha })
  });
  return {
    id: dados?.id ?? null,
    nome: dados?.nome || email.split("@")[0],
    email: dados?.email || email,
    token: dados?.token || null
  };
}

async function mjFazerCadastro(nome, email, senha) {
  const dados = await mjFetch("/api/cadastro", {
    method: "POST",
    body: JSON.stringify({ nome, email, senha })
  });
  return {
    id: dados?.id ?? null,
    nome: dados?.nome || nome || email.split("@")[0],
    email: dados?.email || email,
    token: dados?.token || null
  };
}

// Ja vem tratado e ordenado da integracao: [{posicao, nome, pontos, desafios}]
async function mjBuscarRanking() {
  const dados = await mjFetch("/api/ranking");
  return Array.isArray(dados?.ranking) ? dados.ranking : [];
}

// Ja vem tratado da integracao, no mesmo formato da lista local de demonstracao.
async function mjBuscarConteudosAPI(termo) {
  const parametros = new URLSearchParams();
  if (termo?.trim()) parametros.set("termo", termo.trim());
  const dados = await mjFetch(`/api/conteudos?${parametros.toString()}`);
  return Array.isArray(dados?.resultados) ? dados.resultados : [];
}

window.MJ = {
  base: MJ_API_BASE,
  usuario: mjUsuario,
  salvarUsuario: mjSalvarUsuario,
  sair: mjSair,
  buscarQuestaoSorteada: mjBuscarQuestaoSorteada,
  fazerLogin: mjFazerLogin,
  fazerCadastro: mjFazerCadastro,
  buscarRanking: mjBuscarRanking,
  buscarConteudosAPI: mjBuscarConteudosAPI
};
