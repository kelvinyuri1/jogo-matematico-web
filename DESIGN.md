# Design System: Matemática em Jogo

> Sistema definido antes do código, nesta ordem:
> 1. **UI/UX Pro Max** (skill instalada em `.opencode/skills/ui-ux-pro-max`): gerou estilo *Claymorphism*, tipografia kids/education e checklist de entrega.
> 2. **Awesome DESIGN.md** (referência Claude em `docs/referencia/DESIGN-claude-awesome.md`): canvas creme quente, coral como cor única de ação, ritmo editorial e superfícies sólidas sem gradiente.
> 3. **Hallmark + Impeccable** (instalados): auditoria do site anterior com 31 FAIL, fonte genérica, kicker acima do título e contraste 4,2:1 no roxo.
>
> Resultado: a disciplina de marca do Claude aplicada ao público do jogo (crianças e estudantes de matemática), sem copiar fontes proprietárias nem importar um framework novo.

## Tokens

```yaml
colors:
  paper: "#FFFBF2"        # canvas creme quente (nunca branco puro)
  surface: "#FFF6E3"      # cartões e faixas suaves
  surface-strong: "#F3E9D2"
  ink: "#221A14"          # texto principal e bordas
  body: "#4A4239"
  muted: "#6B5F52"        # contraste ~5,6:1 sobre paper
  primary: "#C2410C"      # coral queimado: CTA principal (branco quente ~4,9:1)
  primary-active: "#9A3412"
  primary-tint: "#FDE8D7"
  teal: "#0F766E"         # operações e sucesso
  teal-tint: "#D9F0EA"
  amber: "#F5A301"        # destaque/marcador, texto sempre em ink
  amber-tint: "#FDEFC4"
  line: "#E7DCC6"         # hairline sobre paper
  on-primary: "#FFFBF2"
  on-dark: "#FFFBF2"
  on-dark-soft: "#D8CDB8"
  dark: "#221A14"         # rodapé e painel do desafio
  success: "#15803D"
  error: "#B91C1C"
typography:
  display: "Baloo 2"      # títulos, números grandes, marca
  body: "Nunito"          # texto, botões, navegação
rounded:
  sm: 8px
  md: 12px
  lg: 20px
  pill: 9999px
spacing:
  scale: "4px"            # todo gap, padding e margin é múltiplo de 4
  section: 96px
  card: 32px
motion:
  spring: "cubic-bezier(0.34, 1.56, 0.64, 1)"   # mola com overshoot leve
  ease-out: "cubic-bezier(0.22, 1, 0.36, 1)"
  duration: "200 a 640ms"
```

## Paleta e hierarquia

| Uso | Cor | Regra |
|---|---|---|
| Fundo | `paper` | Creme quente em todas as páginas. Nada de branco puro nem gradiente. |
| Ação principal | `primary` | Um único coral por tela: botão de começar desafio. |
| Ênfase | `amber` | Marcador atrás da palavra "jogo" e selos. Nunca vira fundo de texto longo. |
| Categorias | `teal` (operações), `amber` (frações), coral (geometria) | Cor sólida por categoria, sempre com rótulo em texto. Cor nunca é o único código. |
| Rodapé e painel | `dark` | Contraste de ritmo: página clara, fecho escuro. |

Contraste mínimo 4,5:1 em texto comum (WCAG AA). O roxo anterior (`#7b61ff`, 4,2:1) foi removido.

## Tipografia

| Nível | Fonte | Tamanho | Uso |
|---|---|---|---|
| Display | Baloo 2, 700/800 | clamp(40px, 6vw, 72px) | h1, com `text-wrap: balance` |
| Título de seção | Baloo 2, 700 | clamp(28px, 4vw, 40px) | h2 |
| Título de cartão | Baloo 2, 700 | 22px | h3 |
| Corpo | Nunito, 400/700 | 16px, altura 1,6 | parágrafos |
| Rótulo | Nunito, 800, caixa alta | 12px, tracking 0,12em | selos inline apenas (nunca kicker solto acima de título) |
| Números | Nunito tabular | 14px em diante | placar, contadores e ranking com `tabular-nums` |

Baloo 2 vem do UI/UX Pro Max (kids/education). O corpo sugerido pela skill, Comic Neue, foi trocado por Nunito: Comic Neue perde legibilidade em texto corrido e embaixa a apresentação para a faculdade.

## Layout

- **Respiro primeiro:** seções com 96px (64px no celular), container máximo de 1120px, cartões com 32px internos.
- **Sem pilha de cartões iguais:** na home, Desafios, Conteúdos e Ranking são linhas editoriais numeradas (01, 02, 03) separadas por hairline. A grade só aparece onde há itens reais e repetíveis (conteúdos).
- **Sem kicker acima do título** (regra do Impeccable): o título carrega a seção; o rótulo, quando existe, vira selo inline ou frase do corpo.
- **Herói 7/5 assimétrico:** texto à esquerda, colagem de símbolos matemáticos à direita. Nada de cartão centralizado com gradiente.
- **Botão tátil (clay):** sombra sólida embaixo que afunda no `:active` (+3px). Raio 12px, borda 2px em tinta.
- Breakpoints: 1024px (herói empilha), 640px (nav em coluna, grade em 1 coluna). Alvos de toque mínimos de 44px.

## Movimento

- Entrada com mola (`spring` acima) via `.revelar` + IntersectionObserver, com atraso em cascata por `data-atraso`.
- Fundo animado em canvas 2D com símbolos matemáticos à deriva (`js/efeitos.js`): leve (alfa baixo, sem WebGL), inspirado nos fundos do React Bits.
- **Por que não React Bits, Motion e React Three Fiber aqui:** este projeto é HTML/CSS/JS puro, sem build, provavelmente publicado como site estático. Migrar para React só para usar essas bibliotecas quebraria a simplicidade exigida pela faculdade e pesaria a página. Os efeitos equivalentes (fundo vivo, transição com mola, microinteração de apertar botão) foram implementados em vanilla com o mesmo comportamento visual. Se um dia houver Vite/React, Motion e React Bits entram sem redesenhar nada: os tokens acima viram variáveis CSS consumíveis pelos dois.
- `prefers-reduced-motion`: canvas parado, entradas desligadas, transições zeradas.

## Anti-slop (Hallmark + Impeccable)

- [x] Sem gradiente roxo ou azul, sem fundo branco puro, sem Arial/Inter genérica.
- [x] Sem kicker acima de título. Exceção registrada (guarda do Hallmark): a palavra "jogo" no h1 da home recebe marcador âmbar sólido como assinatura, uma única vez na página, sem mudar a cor da letra.
- [x] Sem cartões empilhados idênticos na home; sem cartão dentro de cartão.
- [x] Cores literais só dentro do bloco `:root`; espaçamentos só na escala de 4px; `overflow-x: clip`.
- [x] Estados `:active`, `:focus-visible` e `:hover` em todo controle; foco visível 3px.
- [x] Nada de fato inventado: ranking é marcado como demonstração.
- [x] Ícones: glifos matemáticos do próprio conteúdo (×, ÷, ½, △), com `aria-hidden`. Sem emoji como ícone.
- [x] Verificação final com `impeccable detect` e `sloplint`.

## Verificação (última rodada)

- Hallmark `sloplint` nas 4 páginas: **0 FAIL** (restam 2 REFLEX com guarda documentada: mola com overshoot em microinteração e marcador "jogo" único no h1; e 1 WARN de raio pill em selos e medalhas).
- Impeccable `detect` nas 4 páginas renderizadas via servidor local: **0 anti-patterns**, exit 0. Exceções registradas em `.impeccable/config.json` com justificativa: canvas creme (decisão de marca desta referência) e mola/dupla sombra do estilo clay (pedidos no brief).
- Navegador (aba focada) e Edge headless: home, conteúdos (busca/filtro), quiz completo até a nota final e ranking conferidos em 1440px e 375px, sem overflow horizontal e sem erros no console. Um bug foi encontrado e corrigido nessa rodada: `.quiz-opcoes` com `display:grid` vencia o atributo `hidden` (reforçado com `[hidden] { display: none !important; }`).

## Prompts rápidos para agentes

- "Crie a próxima seção seguindo o DESIGN.md: paper `#FFFBF2`, Baloo 2 no título, respiro de 96px, sem gradiente e sem kicker."
- "Novo botão de ação: fundo `primary`, texto `on-primary`, raio 12px, sombra tátil que afunda no `:active`."
