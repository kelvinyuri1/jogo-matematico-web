# Contrato da API — Modo Infinito

O site é um cliente HTML/CSS/JavaScript. A URL real da API será definida por Arthur. Configure-a em `js/api-config.js`; ela deve terminar na raiz `/api` do serviço.

## Rotas propostas

Todas as respostas e corpos são JSON. Depois do login, o cliente envia `Authorization: Bearer <accessToken>`.

### `POST /auth/login`

Pedido:

```json
{"username":"aluno","password":"senha"}
```

Resposta `200`:

```json
{"accessToken":"...","user":{"id":"u1","name":"Aluno"}}
```

### `GET /session`

Retorna o perfil e progresso do usuário autenticado:

```json
{"user":{"id":"u1","name":"Aluno"},"progress":{"resolvedCount":0,"totalQuestions":50,"score":0}}
```

### `GET /infinite/next-question`

O servidor sorteia uma questão que ainda não foi respondida por esse usuário. O cliente não envia tema nem escolhe o ID.

Questão disponível:

```json
{"status":"question","question":{"id":"q17","statement":"Quanto é 7 × 8?","choices":["54","56","64","48"]}}
```

Ciclo completo:

```json
{"status":"completed","progress":{"resolvedCount":50,"totalQuestions":50,"score":42}}
```

Não enviar a resposta correta antes da tentativa.

### `POST /infinite/answers`

Pedido:

```json
{"questionId":"q17","answerIndex":1}
```

O servidor confere a resposta e registra a questão como respondida para o usuário:

```json
{"correct":true,"explanation":"7 × 8 = 56.","progress":{"resolvedCount":1,"totalQuestions":50,"score":1}}
```

### `POST /infinite/reset`

Reinicia apenas o progresso do usuário autenticado e retorna `progress` com zero questões respondidas. A questão sorteada continua sendo responsabilidade do servidor.

## Banco, seed e concorrência

- Questão: `id`, `statement`, `choices`, `correct_answer_index`, `explanation`. Não adicionar tema nesta etapa.
- Progresso: usuário, questão, resposta enviada, se acertou e data da resposta.
- Criar restrição única `(user_id, question_id)` para que a mesma questão não seja registrada duas vezes para a mesma conta.
- Para este fluxo, uma questão enviada conta como respondida mesmo quando a alternativa está incorreta; a correção e a pontuação são calculadas no servidor.
- Registrar resposta em transação. Uma chamada repetida ou concorrente deve retornar `409 QUESTION_ALREADY_SOLVED`.
- Sortear no servidor entre as questões não respondidas do usuário. O progresso e o sorteio não podem ser aceitos do cliente como verdade.
- Popular as 50 questões no banco do serviço. Não guardar o gabarito no JavaScript público do site.
- Se no futuro houver filtro por tema, adicionar uma coluna opcional `theme` na tabela e manter a rota sem filtro funcionando quando o campo estiver ausente.

## Erros esperados

```json
{"error":{"code":"QUESTION_ALREADY_SOLVED","message":"Essa questão já foi respondida."}}
```

Usar `401` para sessão ausente/expirada, `409` para resposta duplicada e `400` para pedido inválido. O cliente atual trata `401`, `409` e demais respostas de erro.

## Pré-requisitos para conexão real

1. Arthur precisa disponibilizar a URL base, implementar as rotas acima e permitir CORS para o domínio do GitHub Pages.
2. O backend deve carregar as 50 questões e manter o gabarito no servidor.
3. A URL final deve ser colocada em `js/api-config.js`.

## Checklist para conferir a implementação

- [ ] Login válido cria sessão; login inválido retorna `401` sem sessão.
- [ ] `/session` retorna somente o perfil e progresso da conta autenticada.
- [ ] O banco contém exatamente 50 questões e o seed pode ser executado novamente sem duplicar registros.
- [ ] Questões não possuem tema obrigatório e a rota de sorteio não recebe filtro por tema.
- [ ] `/infinite/next-question` sorteia somente questões ainda não respondidas por aquele usuário.
- [ ] A resposta correta não aparece no JSON da questão antes da tentativa.
- [ ] Uma resposta enviada atualiza o progresso uma única vez; chamadas repetidas retornam `409`.
- [ ] Duas abas concorrentes não registram a mesma questão duas vezes para a mesma conta.
- [ ] Após 50 questões respondidas, a API retorna `status: "completed"`.
- [ ] Reset afeta somente a conta autenticada e libera um novo ciclo.
- [ ] O navegador da origem do GitHub Pages está liberado por CORS.
- [ ] O cliente não envia nem decide a ordem, o gabarito ou a contagem autoritativa do progresso.
