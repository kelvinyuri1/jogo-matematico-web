// Login e cadastro da pagina paginas/login.html.
// POST /api/login e POST /api/cadastro (integracao) -> API de Login da equipe.
// Sucesso: salva {id, nome, email} em localStorage ("mj_usuario") para os
// desafios pedirem questoes nao resolvidas daquele usuario.

document.addEventListener("DOMContentLoaded", () => {
  const form = document.querySelector("#form-login");
  const email = document.querySelector("#campo-email");
  const senha = document.querySelector("#campo-senha");
  const botao = document.querySelector("#login-botao");
  const feedback = document.querySelector("#login-feedback");

  const formCadastro = document.querySelector("#form-cadastro");
  const cadastroNome = document.querySelector("#cadastro-nome");
  const cadastroEmail = document.querySelector("#cadastro-email");
  const cadastroSenha = document.querySelector("#cadastro-senha");
  const cadastroBotao = document.querySelector("#cadastro-botao");
  const cadastroFeedback = document.querySelector("#cadastro-feedback");

  const abasAuth = document.querySelector("#abas-auth");
  const botoesAba = document.querySelectorAll("#abas-auth [data-aba]");
  const titulo = document.querySelector("#titulo-login");
  const estado = document.querySelector("#login-estado");
  const sessao = document.querySelector("#login-sessao");
  const sairBtn = document.querySelector("#login-sair");

  if (!form || !window.MJ) return;

  let abaAtual = "entrar";

  function mostrarFeedback(elemento, texto, tipo) {
    elemento.hidden = false;
    elemento.className = `quiz-feedback ${tipo}`;
    elemento.textContent = texto;
  }

  function alternarAba(novaAba) {
    abaAtual = novaAba;
    botoesAba.forEach((btn) => {
      const ativo = btn.dataset.aba === novaAba;
      btn.classList.toggle("ativo", ativo);
      btn.setAttribute("aria-selected", String(ativo));
    });
    if (titulo) {
      titulo.textContent = novaAba === "cadastrar" ? "Cadastrar" : "Entrar";
    }
    form.hidden = novaAba !== "entrar";
    if (formCadastro) formCadastro.hidden = novaAba !== "cadastrar";
    feedback.hidden = true;
    if (cadastroFeedback) cadastroFeedback.hidden = true;
  }

  function atualizarTela() {
    const usuario = window.MJ.usuario();
    if (usuario) {
      estado.hidden = false;
      estado.textContent = `Você entrou como ${usuario.nome || usuario.email || "participante"}.`;
      if (abasAuth) abasAuth.hidden = true;
      form.hidden = true;
      if (formCadastro) formCadastro.hidden = true;
      sessao.hidden = false;
      if (titulo) titulo.textContent = "Entrar";
    } else {
      estado.hidden = true;
      sessao.hidden = true;
      if (abasAuth) abasAuth.hidden = false;
      alternarAba(abaAtual);
    }
    feedback.hidden = true;
    if (cadastroFeedback) cadastroFeedback.hidden = true;
  }

  botoesAba.forEach((btn) => {
    btn.addEventListener("click", () => alternarAba(btn.dataset.aba));
  });

  form.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    botao.disabled = true;
    mostrarFeedback(feedback, "Entrando…", "ok");

    try {
      const usuario = await window.MJ.fazerLogin(email.value.trim(), senha.value);
      window.MJ.salvarUsuario(usuario);
      senha.value = "";
      atualizarTela();
    } catch (erro) {
      const mensagem = erro instanceof TypeError
        ? "Não consegui falar com a API em localhost:5000. Ligue ela com: cd api && python integracao.py"
        : erro.message;
      mostrarFeedback(feedback, mensagem, "erro");
    } finally {
      botao.disabled = false;
    }
  });

  formCadastro?.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    cadastroBotao.disabled = true;
    mostrarFeedback(cadastroFeedback, "Criando conta…", "ok");

    try {
      const usuario = await window.MJ.fazerCadastro(
        cadastroNome.value.trim(),
        cadastroEmail.value.trim(),
        cadastroSenha.value
      );
      window.MJ.salvarUsuario(usuario);
      cadastroSenha.value = "";
      atualizarTela();
    } catch (erro) {
      const mensagem = erro instanceof TypeError
        ? "Não consegui falar com a API em localhost:5000. Ligue ela com: cd api && python integracao.py"
        : erro.message;
      mostrarFeedback(cadastroFeedback, mensagem, "erro");
    } finally {
      cadastroBotao.disabled = false;
    }
  });

  sairBtn?.addEventListener("click", () => {
    window.MJ.sair();
    atualizarTela();
    if (abaAtual === "cadastrar") cadastroNome?.focus();
    else email.focus();
  });

  atualizarTela();
});
