# Matemática em Jogo

Jogo matemático educacional (projeto de extensão): desafios com pontuação,
biblioteca de conteúdos pesquisável e ranking de participantes.

## Como executar

Não precisa de build nem de servidor de desenvolvimento. Abra `index.html`
no navegador ou sirva a pasta com qualquer servidor estático, por exemplo:

```powershell
python -m http.server 8000
```

Depois acesse `http://localhost:8000`.

## Estrutura

```
index.html                  Página inicial (herói editorial + trilhas)
paginas/
  desafios.html             Quiz jogável (5 perguntas, placar e feedback)
  conteudos.html            Biblioteca pesquisável com filtros por categoria
  ranking.html              Classificação (API com fallback p/ demonstração)
  login.html                Entrar (alimenta o id_usuario dos desafios)
api/integracao.py           Flask: repassa p/ as APIs das equipes (porta 5000)
css/estilo.css              Sistema de design (tokens no :root)
js/api.js                   Chamadas de API do front (questoes/login/ranking/conteudos)
js/app.js                   Busca e filtros da biblioteca de conteúdos
js/desafios.js              Lógica do quiz (API com fallback p/ demonstração)
js/efeitos.js               Fundo de símbolos em canvas + entrada com mola
DESIGN.md                   Design system do projeto (ler antes de mexer no visual)
docs/referencia/            Arquivos de referência usados para montar o DESIGN.md
.opencode/skills/           Skill UI/UX Pro Max instalada para este projeto
.agents/skills/hallmark/    Skill Hallmark instalada para este projeto
```

## Design

Ordem aplicada ao redesign:

1. **UI/UX Pro Max** (`.opencode/skills/ui-ux-pro-max`): estilo Claymorphism,
   tipografia Baloo 2 + Nunito, checklist de acessibilidade e contraste.
2. **Awesome DESIGN.md**: a referência `design-md/claude/DESIGN.md` foi salva
   em `docs/referencia/DESIGN-claude-awesome.md` e adaptada para este projeto
   em `DESIGN.md` (canvas creme quente, coral como cor única de ação,
   superfícies sólidas, ritmo editorial de 96px).
3. **Hallmark + Impeccable**: auditoria do visual anterior (gradiente roxo,
   fonte Arial, contraste 4,2:1, cartões iguais empilhados, kickers acima de
   título) e correção de todos os itens no novo sistema.
4. **Fundo vivo + movimento**: este projeto é HTML/CSS/JS puro, sem build.
   Em vez de migrar para React só para usar React Bits/Motion/React Three
   Fiber, os efeitos equivalentes foram implementados em vanilla:
   fundo de símbolos matemáticos em Canvas 2D (`js/efeitos.js`), transições
   com curva de mola no CSS e botão tátil que afunda ao clicar. Nenhuma
   cena 3D era necessária para um quiz educacional, então o Three.js não
   entraria aqui. Se um dia houver Vite + React, Motion e React Bits podem
   ser adotados consumindo os mesmos tokens, sem redesenhar a página.
5. **Verificação visual**: conferir as páginas no navegador em 375px, 768px,
   1024px e 1440px, com foco visível e `prefers-reduced-motion` respeitados.

## Integração com as APIs (`api/integracao.py`)

O front não é só design — e ele só fala com a **API de integração**
(`js/api.js` → `http://localhost:5000`), nunca com as APIs das equipes
direto. Cada equipe entrega os dados no formato dela; o tratamento
(normalização de campos/tipos/ordenação) fica **centralizado** na
integração (`normalizar_*` em `api/integracao.py`), que devolve um
contrato único para o front. Para ligar:

```powershell
cd api
python -m pip install -r requirements.txt
Copy-Item .env.example .env   # preencher com as URLs reais das equipes
python integracao.py          # http://localhost:5000
```

Com as duas coisas rodando (site na 8000 e integração na 5000):

| Tela | Chamada real | Fallback sem API |
|---|---|---|
| Desafios | 5× `GET /api/questoes` (1 sorteada por chamada; com login, exclui as já resolvidas pelo histórico) | Perguntas de demonstração, com "(demonstração)" na etapa |
| Entrar (`paginas/login.html`) | `POST /api/login` → salva o usuário e ele passa a valer nos desafios | Aviso para ligar a API |
| Ranking | `GET /api/ranking` | Tabela de demonstração marcada na página |
| Conteúdos | `GET /api/conteudos` (quando `URL_CONTEUDOS` for configurada — API do Grupo 4) | Lista local de demonstração em `js/app.js` |

Sem a integração no ar o site continua abrindo e jogável no modo
demonstração. O contrato único (o que o front consome) é:

- Questão: `{id, categoria, pergunta, opcoes[], correta, explicacao}`
- Login: `{id, nome, email, token}`
- Ranking: `{ranking: [{posicao, nome, pontos, desafios}]}` (já ordenado)
- Conteúdo: `{resultados: [{id, titulo, categoria, nivel, descricao, conteudo, concluido}]}`

Os formatos crus de cada equipe são aceitos só dentro da integração
(`api/integracao.py`): ela entende variações como
`pergunta/enunciado`, `opcoes/alternativas` (strings ou objetos),
`correta/resposta_correta/gabarito` (índice, texto ou letra) etc.

## GitHub

Este PC não está logado no GitHub (`gh auth login` ainda precisa ser feito),
então o repositório foi preparado localmente (`.gitignore` incluso, sem
`.env` nem as pastas de skills). Para publicar no repo que o Kelvin criou:

```powershell
gh auth login
git remote add origin <URL-do-repositorio>
git push -u origin main
```

## Verificações de qualidade

```powershell
npx impeccable detect index.html css/estilo.css paginas/conteudos.html paginas/desafios.html paginas/ranking.html
node .agents/skills/hallmark/scripts/sloplint.mjs index.html
```
