# Integracao do front-end "Matematica em Jogo" com as APIs das equipes.
#
# Como rodar (na pasta api/):
#   pip install -r requirements.txt
#   copiar .env.example para .env e preencher as URLs das equipes
#   python integracao.py        -> http://localhost:5000
#
# Rotas do front-end (chamadas por js/api.js):
#   GET  /api/saude                          -> esta API esta no ar?
#   GET  /api/questoes                       -> sorteia 1 questao (sem as ja resolvidas do usuario)
#   POST /api/login                          -> repassa {email, senha} para a API de Login
#   GET  /api/ranking                        -> repassa para a API de Ranking
#   GET  /api/missoes                        -> repassa para a API de Missoes
#   GET  /api/conteudos?termo=...            -> repassa para a API de Conteudos (se URL_CONTEUDOS existir)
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
    resposta = requests.get(url, params=params, timeout=10)
    try:
        return resposta.json(), resposta.status_code
    except ValueError:
        return {"erro": "A API da equipe respondeu algo que nao e JSON."}, 502


def _post_json(url, payload):
    """POST numa API da equipe. Devolve (dados, status_http)."""
    resposta = requests.post(url, json=payload, timeout=10)
    try:
        return resposta.json(), resposta.status_code
    except ValueError:
        return {"erro": "A API da equipe respondeu algo que nao e JSON."}, 502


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


@integracao.route("/api/saude", methods=["GET"])
def saude():
    return jsonify({
        "status": "ok",
        "servico": "integracao-matematica-em-jogo",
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

    ids_excluidos = buscar_ids_excluidos(id_usuario, status_questoes)

    if isinstance(dados, list):
        questoes_disponiveis = [
            q for q in dados if q.get("id") not in ids_excluidos
        ]
        questao_sorteada = sortear_questao(questoes_disponiveis)

        if not questao_sorteada:
            return jsonify({
                "questao": None,
                "mensagem": "Nao ha mais questoes disponiveis para este filtro."
            }), 200
        return jsonify(questao_sorteada), status
    else:
        questoes_disponiveis = dados

    return jsonify(questoes_disponiveis), status


@integracao.route("/api/login", methods=["POST"])
def fazer_login():
    if not URL_LOGIN:
        return _erro("URL_LOGIN nao configurada no .env da pasta api/.", 503)

    # Pega o JSON que o front-end mandou pra ca
    payload = request.get_json(silent=True) or {}

    try:
        dados, status = _post_json(f"{URL_LOGIN}/login", payload)
    except requests.RequestException as exc:
        return _erro(f"Nao consegui falar com a API de Login: {exc}", 502)

    # Devolve o JSON de resposta da outra API junto com o status HTTP dela
    return jsonify(dados), status


@integracao.route("/api/ranking", methods=["GET"])
def buscar_ranking():
    if not URL_RANKING:
        return _erro("URL_RANKING nao configurada no .env da pasta api/.", 503)
    try:
        dados, status = _get_json(f"{URL_RANKING}/ranking", params=request.args.to_dict())
    except requests.RequestException as exc:
        return _erro(f"Nao consegui falar com a API de Ranking: {exc}", 502)
    return jsonify(dados), status


@integracao.route("/api/missoes", methods=["GET"])
def buscar_missoes():
    if not URL_MISSOES:
        return _erro("URL_MISSOES nao configurada no .env da pasta api/.", 503)
    try:
        dados, status = _get_json(f"{URL_MISSOES}/missoes", params=request.args.to_dict())
    except requests.RequestException as exc:
        return _erro(f"Nao consegui falar com a API de Missoes: {exc}", 502)
    return jsonify(dados), status


@integracao.route("/api/conteudos", methods=["GET"])
def buscar_conteudos_api():
    if not URL_CONTEUDOS:
        return _erro("URL_CONTEUDOS nao configurada no .env da pasta api/.", 503)
    try:
        dados, status = _get_json(f"{URL_CONTEUDOS}/conteudos", params=request.args.to_dict())
    except requests.RequestException as exc:
        return _erro(f"Nao consegui falar com a API de Conteudos: {exc}", 502)
    return jsonify(dados), status


if __name__ == "__main__":
    porta = int(os.getenv("PORT", "5000"))
    integracao.run(host="127.0.0.1", port=porta, debug=False)
