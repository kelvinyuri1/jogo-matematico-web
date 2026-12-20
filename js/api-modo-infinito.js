(() => {
  const TOKEN_KEY = "matematica_jogo_access_token";
  const baseUrl = () => String(window.JOGO_API_BASE_URL || "").replace(/\/+$/, "");

  async function request(path, options = {}) {
    if (!baseUrl()) {
      throw new Error("API_URL_NOT_CONFIGURED");
    }

    const headers = { Accept: "application/json", ...(options.headers || {}) };
    if (options.body !== undefined) headers["Content-Type"] = "application/json";
    const token = sessionStorage.getItem(TOKEN_KEY);
    if (token && options.auth !== false) headers.Authorization = `Bearer ${token}`;

    const response = await fetch(`${baseUrl()}${path}`, {
      method: options.method || "GET",
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body)
    });

    let data = null;
    try { data = await response.json(); } catch { /* A API pode responder sem JSON em erros de rede. */ }

    if (!response.ok) {
      if (response.status === 401) sessionStorage.removeItem(TOKEN_KEY);
      const error = new Error(data?.error?.message || data?.message || "A API não conseguiu concluir o pedido.");
      error.status = response.status;
      error.code = data?.error?.code || data?.code || "API_ERROR";
      throw error;
    }
    return data;
  }

  window.JogoAPI = Object.freeze({
    async login(username, password) {
      const data = await request("/auth/login", {
        method: "POST", auth: false, body: { username, password }
      });
      if (!data?.accessToken) throw new Error("LOGIN_RESPONSE_WITHOUT_TOKEN");
      sessionStorage.setItem(TOKEN_KEY, data.accessToken);
      return data;
    },
    getSession: () => request("/session"),
    getNextQuestion: () => request("/infinite/next-question"),
    markQuestionAsSolved: (questionId, answerIndex) => request("/infinite/answers", {
      method: "POST", body: { questionId, answerIndex }
    }),
    resetUserProgress: () => request("/infinite/reset", { method: "POST", body: {} }),
    logout() { sessionStorage.removeItem(TOKEN_KEY); },
    hasSession() { return Boolean(sessionStorage.getItem(TOKEN_KEY)); }
  });
})();
