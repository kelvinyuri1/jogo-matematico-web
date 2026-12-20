// Efeitos visuais em JS puro, equivalentes leves ao React Bits (fundo vivo)
// e ao Motion (transicao com mola via CSS). O projeto e HTML estatico, sem
// build React: Canvas 2D entrega o mesmo gesto visual sem pesar a pagina.
// Detalhes e justificativa em DESIGN.md, secao Movimento.

// Marca que o JS esta ativo: o estado escondido de .revelar so existe sob
// .js (ver CSS), entao sem JS o conteudo continua visivel.
document.documentElement.classList.add("js");

document.addEventListener("DOMContentLoaded", () => {
  const reduzMovimento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Entrada escalonada com mola (curva spring definida no CSS).
  const elementos = document.querySelectorAll(".revelar");
  if (reduzMovimento || !("IntersectionObserver" in window)) {
    elementos.forEach((el) => el.classList.add("visivel"));
  } else {
    const observador = new IntersectionObserver(
      (entradas) => {
        entradas.forEach((entrada) => {
          if (entrada.isIntersecting) {
            entrada.target.classList.add("visivel");
            observador.unobserve(entrada.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    elementos.forEach((el) => observador.observe(el));
  }

  // Fundo de simbolos matematicos a deriva, em baixa opacidade.
  const canvas = document.querySelector("#fundo-simbolos");
  if (!canvas || !canvas.getContext) return;
  const contexto = canvas.getContext("2d");
  const simbolos = ["+", "−", "×", "÷", "π", "√", "½", "△", "%", "="];
  const cores = [[194, 65, 12], [15, 118, 110], [245, 163, 1], [34, 26, 20]];
  let particulas = [];
  let largura = 0;
  let altura = 0;
  let quadro = null;
  let visivel = true;

  function criarParticulas() {
    const total = largura < 640 ? 18 : 34;
    particulas = Array.from({ length: total }, (_, indice) => ({
      x: Math.random() * largura,
      y: Math.random() * altura,
      tamanho: 20 + Math.random() * 36,
      velocidade: 0.12 + Math.random() * 0.3,
      deriva: (Math.random() - 0.5) * 0.24,
      rotacao: (Math.random() - 0.5) * 0.6,
      simbolo: simbolos[indice % simbolos.length],
      cor: cores[indice % cores.length],
      alfa: 0.05 + Math.random() * 0.05
    }));
  }

  function desenhar() {
    contexto.clearRect(0, 0, largura, altura);
    particulas.forEach((p) => {
      contexto.save();
      contexto.translate(p.x, p.y);
      contexto.rotate(p.rotacao);
      contexto.font = `800 ${p.tamanho}px "Baloo 2", sans-serif`;
      contexto.textAlign = "center";
      contexto.textBaseline = "middle";
      contexto.fillStyle = `rgba(${p.cor[0]}, ${p.cor[1]}, ${p.cor[2]}, ${p.alfa})`;
      contexto.fillText(p.simbolo, 0, 0);
      contexto.restore();
    });
  }

  function avancar() {
    particulas.forEach((p) => {
      p.y -= p.velocidade;
      p.x += p.deriva;
      if (p.y < -48) { p.y = altura + 48; p.x = Math.random() * largura; }
      if (p.x < -48) p.x = largura + 48;
      if (p.x > largura + 48) p.x = -48;
    });
    desenhar();
    if (visivel && !reduzMovimento) quadro = requestAnimationFrame(avancar);
  }

  function ajustar() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    largura = window.innerWidth;
    altura = window.innerHeight;
    canvas.width = largura * dpr;
    canvas.height = altura * dpr;
    contexto.setTransform(dpr, 0, 0, dpr, 0, 0);
    criarParticulas();
    if (reduzMovimento) desenhar();
  }

  let timerRedimensionar;
  window.addEventListener("resize", () => {
    clearTimeout(timerRedimensionar);
    timerRedimensionar = setTimeout(() => {
      cancelAnimationFrame(quadro);
      ajustar();
      if (!reduzMovimento && visivel) quadro = requestAnimationFrame(avancar);
    }, 160);
  });

  document.addEventListener("visibilitychange", () => {
    visivel = !document.hidden;
    cancelAnimationFrame(quadro);
    if (visivel && !reduzMovimento) quadro = requestAnimationFrame(avancar);
  });

  ajustar();
  if (!reduzMovimento) quadro = requestAnimationFrame(avancar);
});
