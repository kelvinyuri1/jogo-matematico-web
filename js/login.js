document.addEventListener("DOMContentLoaded", () => {
  const form = document.querySelector("#form-login");
  const mensagem = document.querySelector("#login-mensagem");
  const botao = document.querySelector("#login-enviar");
  if (!form) return;

  const destino = "modo-infinito.html";

  if (window.JogoAPI.hasSession()) {
    window.location.replace(destino);
    return;
  }

  form.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    mensagem.hidden = false;
    mensagem.className = "mensagem-api";
    mensagem.textContent = "Entrando...";
    botao.disabled = true;

    const username = form.elements.username.value.trim();
    const password = form.elements.password.value;
    try {
      await window.JogoAPI.login(username, password);
      await window.JogoAPI.getSession();
      window.location.assign(destino);
    } catch (erro) {
      mensagem.className = "mensagem-api erro";
      mensagem.textContent = erro.message === "API_URL_NOT_CONFIGURED"
        ? "A URL da API ainda não foi configurada. Peça o endereço ao Arthur."
        : erro.status === 401
          ? "Usuário ou senha incorretos."
          : erro.message;
    } finally {
      botao.disabled = false;
    }
  });
});
