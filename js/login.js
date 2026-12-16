// Login da pagina paginas/login.html.
// POST /api/login (integracao) -> API de Login da equipe.
// Sucesso: salva {id, nome, email} em localStorage ("mj_usuario") para os
// desafios pedirem questoes nao resolvidas daquele usuario.

document.addEventListener("DOMContentLoaded", () => {
  const form = document.querySelector("#form-login");
  const email = document.querySelector("#campo-email");
  const senha = document.querySelector("#campo-senha");
  const botao = document.querySelector("#login-botao");
  const feedback = document.querySelector("#login-feedback");
  const estado = document.querySelector("#login-estado");
  const sessao = document.querySelector("#login-sessao");
  const sairBtn = document.querySelector("#login-sair");

  if (!form || !window.MJ) return;

  function mostrarFeedback(texto, tipo) {
    feedback.hidden = false;
    feedback.className = `quiz-feedback ${tipo}`;
    feedback.textContent = texto;
  }

  function atualizarTela() {
    const usuario = window.MJ.usuario();
    if (usuario) {
      estado.hidden = false;
      estado.textContent = `Você entrou como ${usuario.nome || usuario.email || "participante"}.`;
      form.hidden = true;
      sessao.hidden = false;
    } else {
      estado.hidden = true;
      sessao.hidden = true;
      form.hidden = false;
    }
    feedback.hidden = true;
  }

  form.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    botao.disabled = true;
    mostrarFeedback("Entrando…", "ok");

    try {
      const usuario = await window.MJ.fazerLogin(email.value.trim(), senha.value);
      window.MJ.salvarUsuario(usuario);
      senha.value = "";
      // atualizarTela() esconde o form e mostra "Voce entrou como ...".
      atualizarTela();
    } catch (erro) {
      // TypeError = fetch nao alcancou a integracao (API desligada).
      const mensagem = erro instanceof TypeError
        ? "Não consegui falar com a API em localhost:5000. Ligue ela com: cd api && python integracao.py"
        : erro.message;
      mostrarFeedback(mensagem, "erro");
    } finally {
      botao.disabled = false;
    }
  });

  sairBtn?.addEventListener("click", () => {
    window.MJ.sair();
    atualizarTela();
    email.focus();
  });

  atualizarTela();
});
