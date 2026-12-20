# Matemática em Jogo

Projeto de extensão de um jogo educacional para praticar matemática.

## Páginas

- `index.html`: página inicial e navegação.
- `paginas/desafios.html`: quiz de demonstração com perguntas, pontuação e feedback.
- `paginas/conteudos.html`: biblioteca com busca e filtros, usando conteúdos de demonstração.
- `paginas/ranking.html`: ranking demonstrativo.
- `paginas/login.html` e `paginas/modo-infinito.html`: telas do Modo Infinito conectadas a uma API REST.

## Como abrir no computador

Abra `index.html` no navegador. Para testar como um site, inicie um servidor estático na pasta do projeto:

```powershell
python -m http.server 8000
```

Depois acesse `http://localhost:8000`.

## Publicação

O site é HTML, CSS e JavaScript e é publicado automaticamente no GitHub Pages sempre que há um envio para a branch `main`. O fluxo está em `.github/workflows/deploy.yml`.

## Estrutura

```text
index.html
paginas/          telas do jogo
css/estilo.css    estilos compartilhados
js/               busca, desafios e efeitos visuais
docs/API-MODO-INFINITO.md contrato REST/JSON para Arthur
docs/referencia/  material de referência visual
DESIGN.md         guia visual do projeto
```

## Integração dos grupos

Busca de conteúdos, questões e ranking ainda usam dados de demonstração. A conexão com as estruturas dos outros grupos deve ser adicionada quando Arthur definir os endereços e formatos das APIs. O projeto ainda não implementa autenticação real.

O Modo Infinito usa o contrato de `docs/API-MODO-INFINITO.md`. A URL base fica em `js/api-config.js`; sem o endereço público da API de Arthur, login e sorteio não podem funcionar de ponta a ponta.
