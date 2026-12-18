# Integracao do front-end "Matematica em Jogo" com as APIs das equipes.
#
# Arquitetura (centralizada):
#   front-end (js/api.js) -> SOMENTE esta integracao (localhost:5000)
#   esta integracao       -> APIs de cada equipe (URLs do .env)
#
# Cada equipe entrega os dados no formato dela; o tratamento (normalizacao
# de campos, tipos, ordenacao) fica centralizado neste arquivo, nas funcoes
# normalizar_*. O front so consome o contrato unico abaixo — nunca chama as
# APIs das equipes diretamente nem precisa conhecer o formato de cada uma.
#
# Como rodar (na pasta api/):
#   pip install -r requirements.txt
#   copiar .env.example para .env e preencher as URLs das equipes
#   python integracao.py        -> http://localhost:5000
#
# Contrato unico devolvido ao front:
#   GET  /api/saude            -> {status, apis_configuradas, tratamento}
#   GET  /api/questoes         -> {questao: {id, categoria, pergunta, opcoes[], correta, explicacao} | null}
#   POST /api/login            -> {id, nome, email, token}
#   GET  /api/ranking          -> {ranking: [{posicao, nome, pontos, desafios}]}
#   GET  /api/missoes          -> {missoes: [{id, titulo, descricao, pontos, concluida}]}
#   GET  /api/conteudos        -> {resultados: [{id, titulo, categoria, nivel, descricao, conteudo, concluido}]}
#
# Se uma URL_* nao estiver configurada, a rota responde 503 com uma mensagem
# clara em vez de estourar um erro 500: o front usa isso para cair no modo
# demonstracao local.

from flask import Flask, jsonify, request
import requests
from flask_cors import CORS
from dotenv import load_dotenv
import os
import random
import re
import unicodedata

integracao = Flask(__name__)
CORS(integracao)

load_dotenv()
URL_QUESTOES = (os.getenv("URL_QUESTOES") or "").rstrip("/")
URL_RANKING = (os.getenv("URL_RANKING") or "").rstrip("/")
URL_MISSOES = (os.getenv("URL_MISSOES") or "").rstrip("/")
URL_LOGIN = (os.getenv("URL_LOGIN") or "").rstrip("/")
URL_CONTEUDOS = (os.getenv("URL_CONTEUDOS") or "").rstrip("/")


def _erro(mensagem, status):
    return jsonify({"erro": mensagem}), status


def _get_json(url, params=None):
    """GET numa API da equipe. Devolve (dados, status_http)."""
    resposta = requests.get(url, params=params, timeout=25)
    try:
        return resposta.json(), resposta.status_code
    except ValueError:
        return {"erro": "A API da equipe respondeu algo que nao e JSON."}, 502


def _post_json(url, payload):
    """POST numa API da equipe. Devolve (dados, status_http)."""
    resposta = requests.post(url, json=payload, timeout=25)
    try:
        return resposta.json(), resposta.status_code
    except ValueError:
        return {"erro": "A API da equipe respondeu algo que nao e JSON."}, 502


# ---------------------------------------------------------------------------
# Tratamento centralizado dos dados (formatos crus das equipes -> contrato)
# ---------------------------------------------------------------------------

def _texto(valor):
    return "" if valor is None else str(valor).strip()


def _inteiro(valor, padrao=0):
    try:
        return int(float(valor))
    except (TypeError, ValueError):
        return padrao


def _primeiro(origem, chaves, padrao=None):
    """Primeiro valor presente entre as chaves possiveis de um dict."""
    if not isinstance(origem, dict):
        return padrao
    for chave in chaves:
        if chave in origem and origem[chave] is not None:
            return origem[chave]
    return padrao


def _lista(origem, chaves):
    """Extrai uma lista de um payload (lista pura ou dict com chave de lista)."""
    if isinstance(origem, list):
        return origem
    if isinstance(origem, dict):
        for chave in chaves:
            valor = origem.get(chave)
            if isinstance(valor, list):
                return valor
            if isinstance(valor, dict):
                return [valor]
    return []


def _booleano(valor):
    if isinstance(valor, bool):
        return valor
    if isinstance(valor, (int, float)):
        return valor != 0
    return _texto(valor).lower() in {"true", "1", "sim", "concluido", "concluida", "ok"}


def _slug(valor):
    texto = unicodedata.normalize("NFKD", _texto(valor))
    texto = texto.encode("ascii", "ignore").decode("ascii").lower()
    return re.sub(r"[^a-z0-9]+", "_", texto).strip("_")


def normalizar_questao(bruta):
    """Questao crua da equipe -> {id, categoria, pergunta, opcoes, correta, explicacao}."""
    if not isinstance(bruta, dict):
        return None

    pergunta = _texto(_primeiro(bruta, ["pergunta", "enunciado", "questao", "texto", "enunciado_questao"]))
    lista = _primeiro(bruta, ["opcoes", "alternativas", "escolhas", "respostas"], [])
    if not pergunta or not isinstance(lista, list) or len(lista) < 2:
        return None

    opcoes = []
    correta = -1
    for indice, opcao in enumerate(lista):
        if isinstance(opcao, dict):
            if _booleano(_primeiro(opcao, ["correta", "is_correta", "certa"], False)):
                correta = indice
            texto = _primeiro(opcao, ["texto", "opcao", "label", "titulo", "valor"])
            opcoes.append(_texto(texto if texto is not None else opcao))
        else:
            opcoes.append(_texto(opcao))

    if correta < 0:
        # A chave de origem desempata: "gabarito"/"resposta" costumam ser o
        # TEXTO da certa ("45"); "correta"/"indice_correta" sao o INDICE (1).
        chave_bruto = next(
            (c for c in ["correta", "resposta_correta", "indice_correta", "gabarito", "resposta"] if c in bruta),
            None,
        )
        bruto = bruta.get(chave_bruto) if chave_bruto else None
        if isinstance(bruto, bool):
            bruto = None
        elif isinstance(bruto, (int, float)):
            correta = int(bruto)
        elif isinstance(bruto, str):
            texto = bruto.strip()
            exata = next((i for i, t in enumerate(opcoes) if t.lower() == texto.lower()), -1)
            numero = int(texto) if texto.isdigit() else -1
            if chave_bruto in {"correta", "resposta_correta", "indice_correta"}:
                if 0 <= numero < len(opcoes):
                    correta = numero
                elif exata >= 0:
                    correta = exata
            else:  # gabarito/resposta: texto primeiro, numero so se casar como indice
                if exata >= 0:
                    correta = exata
                elif 0 <= numero < len(opcoes):
                    correta = numero
            if correta < 0 and len(texto) == 1 and texto.isalpha():
                # A equipe mandou a letra (A, B, C...).
                correta = ord(texto.lower()) - ord("a")

    if correta < 0 or correta >= len(opcoes):
        return None

    return {
        "id": _primeiro(bruta, ["id", "id_questao", "questao_id"]),
        "categoria": _texto(_primeiro(bruta, ["categoria", "materia", "disciplina"], "")),
        "pergunta": pergunta,
        "opcoes": opcoes,
        "correta": correta,
        "explicacao": _texto(_primeiro(bruta, ["explicacao", "justificativa", "feedback", "explicacao_resposta"], "")),
    }


def normalizar_lista_questoes(dados):
    candidatas = _lista(dados, ["questoes", "perguntas", "resultados", "items", "questao"])
    if not candidatas and isinstance(dados, dict):
        candidatas = [dados]
    return [q for q in (normalizar_questao(item) for item in candidatas) if q]


def normalizar_login(dados, payload):
    """Resposta crua do login -> {id, nome, email, token} (a sessao do front)."""
    if not isinstance(dados, dict):
        dados = {}
    usuario = dados.get("usuario") if isinstance(dados.get("usuario"), dict) else {}

    email = _texto(_primeiro(usuario, ["email"]) or _primeiro(dados, ["email"]) or payload.get("email", ""))
    nome = _texto(
        _primeiro(usuario, ["nome", "name", "username"])
        or _primeiro(dados, ["nome", "name", "username"])
        or (email.split("@")[0] if email else "")
    )
    return {
        "id": _primeiro(usuario, ["id", "id_usuario", "user_id"]) or _primeiro(dados, ["id", "id_usuario", "user_id"]),
        "nome": nome or "Participante",
        "email": email,
        "token": _primeiro(dados, ["token", "access_token"]) or _primeiro(usuario, ["token", "access_token"]),
    }


def normalizar_ranking(dados):
    """Payload cru -> [{posicao, nome, pontos, desafios}] ja ordenado."""
    itens = []
    for item in _lista(dados, ["ranking", "resultados", "participantes", "classificacao"]):
        if not isinstance(item, dict):
            continue
        itens.append({
            "nome": _texto(_primeiro(item, ["nome", "participante", "usuario", "name"], "Participante")) or "Participante",
            "pontos": _inteiro(_primeiro(item, ["pontos", "pontuacao", "score"], 0)),
            "desafios": _inteiro(_primeiro(item, ["desafios", "desafios_concluidos", "total_desafios", "partidas"], 0)),
        })
    itens.sort(key=lambda item: item["pontos"], reverse=True)
    for indice, item in enumerate(itens):
        item["posicao"] = indice + 1
    return itens


def _categoria_conteudo(valor):
    slug = _slug(valor)
    if "fra" in slug:
        return "fracoes"
    if "geometr" in slug or "forma" in slug:
        return "geometria"
    if "opera" in slug or "porcent" in slug or slug == "matematica":
        return "operacoes"
    return slug or "geral"


def normalizar_conteudos(dados):
    """Payload cru -> [{id, titulo, categoria(codigo), nivel, descricao, conteudo, concluido}]."""
    resultados = []
    for item in _lista(dados, ["resultados", "conteudos", "items"]):
        if not isinstance(item, dict):
            continue
        descricao = _texto(_primeiro(item, ["descricao", "resumo", "description"], ""))
        resultados.append({
            "id": _primeiro(item, ["id", "id_conteudo"]),
            "titulo": _texto(_primeiro(item, ["titulo", "nome", "title"], "Conteudo")) or "Conteudo",
            "categoria": _categoria_conteudo(_primeiro(item, ["categoria", "materia"], "geral")),
            "nivel": _texto(_primeiro(item, ["nivel", "dificuldade"], "Geral")) or "Geral",
            "descricao": descricao,
            "conteudo": _texto(_primeiro(item, ["conteudo", "texto", "corpo"], descricao)),
            "concluido": _booleano(_primeiro(item, ["concluido", "concluida", "status"], False)),
        })
    return resultados


def normalizar_missoes(dados):
    """Payload cru -> [{id, titulo, descricao, pontos, concluida}]."""
    missoes = []
    for item in _lista(dados, ["missoes", "resultados", "items"]):
        if not isinstance(item, dict):
            continue
        missoes.append({
            "id": _primeiro(item, ["id", "id_missao"]),
            "titulo": _texto(_primeiro(item, ["titulo", "nome", "title"], "Missao")) or "Missao",
            "descricao": _texto(_primeiro(item, ["descricao", "description", "detalhe"], "")),
            "pontos": _inteiro(_primeiro(item, ["pontos", "recompensa", "xp"], 0)),
            "concluida": _booleano(_primeiro(item, ["concluida", "concluido", "status"], False)),
        })
    return missoes


# ---------------------------------------------------------------------------
# Busca de apoio: historico do usuario (ids de questoes ja resolvidas)
# ---------------------------------------------------------------------------

def buscar_ids_excluidos(id_usuario, status_questoes="nao_resolvidas"): # Questoes nao resolvidas ou resolvidas incorretamente
    if not id_usuario or not URL_LOGIN:
        return set()
    try:
        params = {
            "id_usuario": id_usuario,
            "status": status_questoes,
        }
        payload, _status = _get_json(f"{URL_LOGIN}/historico-questoes", params=params)
    except requests.RequestException:
        # Sem historico nao da para excluir nada; segue o jogo com todas.
        return set()

    # Exemplo: se a API devolver {"ids": [1, 3, 7]} ou uma lista [1, 3, 7]
    if isinstance(payload, dict):
        ids = payload.get("ids", [])
    elif isinstance(payload, list):
        ids = payload
    else:
        ids = []

    return set(ids)


def sortear_questao(questoes):
    if not questoes:
        return None
    return random.choice(questoes)


# ---------------------------------------------------------------------------
# Rotas (todas devolvem o contrato unico tratado acima)
# ---------------------------------------------------------------------------

@integracao.route("/api/saude", methods=["GET"])
def saude():
    return jsonify({
        "status": "ok",
        "servico": "integracao-matematica-em-jogo",
        "tratamento": "centralizado na integracao; o front consome um contrato unico",
        "apis_configuradas": {
            "questoes": bool(URL_QUESTOES),
            "ranking": bool(URL_RANKING),
            "missoes": bool(URL_MISSOES),
            "login": bool(URL_LOGIN),
            "conteudos": bool(URL_CONTEUDOS),
        },
    })


@integracao.route("/api/questoes", methods=["GET"])
def buscar_questoes():
    if not URL_QUESTOES:
        return _erro("URL_QUESTOES nao configurada no .env da pasta api/.", 503)

    id_usuario = request.args.get("id_usuario")
    dificuldade = request.args.get("dificuldade")
    status_questoes = request.args.get("status_questoes", "nao_resolvidas") # Tudo vindo como query 'params' da URL do front-end
    params_questoes = {"dificuldade": dificuldade} if dificuldade else {}

    try:
        dados, status = _get_json(f"{URL_QUESTOES}/questoes", params=params_questoes)
    except requests.RequestException as exc:
        return _erro(f"Nao consegui falar com a API de Questoes: {exc}", 502)

    if status >= 400:
        return jsonify(dados), status

    ids_excluidos = buscar_ids_excluidos(id_usuario, status_questoes)

    # Trata primeiro (formato cru -> padrao), depois exclui e sorteia.
    questoes_disponiveis = [
        q for q in normalizar_lista_questoes(dados) if q.get("id") not in ids_excluidos
    ]
    questao_sorteada = sortear_questao(questoes_disponiveis)

    if not questao_sorteada:
        return jsonify({
            "questao": None,
            "mensagem": "Nao ha mais questoes disponiveis para este filtro."
        }), 200
    return jsonify({"questao": questao_sorteada}), status


@integracao.route("/api/login", methods=["POST"])
def fazer_login():
    if not URL_LOGIN:
        return _erro("URL_LOGIN nao configurada no .env da pasta api/.", 503)

    # Pega o JSON que o front-end mandou pra ca
    payload = request.get_json(silent=True) or {}

    try:
        dados, status = _post_json(f"{URL_LOGIN}/users/login", payload)
    except requests.RequestException as exc:
        return _erro(f"Nao consegui falar com a API de Login: {exc}", 502)

    if status >= 400:
        if isinstance(dados, dict) and "error" in dados and "erro" not in dados:
            dados = {**dados, "erro": dados["error"]}
        return jsonify(dados), status

    # Sucesso: devolve so a sessao tratada no contrato unico.
    return jsonify(normalizar_login(dados, payload)), status


@integracao.route("/api/cadastro", methods=["POST"])
def fazer_cadastro():
    if not URL_LOGIN:
        return _erro("URL_LOGIN nao configurada no .env da pasta api/.", 503)

    payload = request.get_json(silent=True) or {}

    try:
        dados, status = _post_json(f"{URL_LOGIN}/users/cadastro", payload)
    except requests.RequestException as exc:
        return _erro(f"Nao consegui falar com a API de Login: {exc}", 502)

    if status >= 400:
        if isinstance(dados, dict) and "error" in dados and "erro" not in dados:
            dados = {**dados, "erro": dados["error"]}
        return jsonify(dados), status

    return jsonify(normalizar_login(dados, payload)), status


@integracao.route("/api/ranking", methods=["GET"])
def buscar_ranking():
    if not URL_RANKING:
        return _erro("URL_RANKING nao configurada no .env da pasta api/.", 503)
    try:
        dados, status = _get_json(f"{URL_RANKING}/ranking", params=request.args.to_dict())
    except requests.RequestException as exc:
        return _erro(f"Nao consegui falar com a API de Ranking: {exc}", 502)
    if status >= 400:
        return jsonify(dados), status
    return jsonify({"ranking": normalizar_ranking(dados)}), status


@integracao.route("/api/missoes", methods=["GET"])
def buscar_missoes():
    if not URL_MISSOES:
        return _erro("URL_MISSOES nao configurada no .env da pasta api/.", 503)
    try:
        dados, status = _get_json(f"{URL_MISSOES}/missoes", params=request.args.to_dict())
    except requests.RequestException as exc:
        return _erro(f"Nao consegui falar com a API de Missoes: {exc}", 502)
    if status >= 400:
        return jsonify(dados), status
    return jsonify({"missoes": normalizar_missoes(dados)}), status


@integracao.route("/api/conteudos", methods=["GET"])
def buscar_conteudos_api():
    if not URL_CONTEUDOS:
        return _erro("URL_CONTEUDOS nao configurada no .env da pasta api/.", 503)
    try:
        dados, status = _get_json(f"{URL_CONTEUDOS}/conteudos", params=request.args.to_dict())
    except requests.RequestException as exc:
        return _erro(f"Nao consegui falar com a API de Conteudos: {exc}", 502)
    if status >= 400:
        return jsonify(dados), status
    return jsonify({"resultados": normalizar_conteudos(dados)}), status


if __name__ == "__main__":
    porta = int(os.getenv("PORT", "5000"))
    integracao.run(host="127.0.0.1", port=porta, debug=False)
