"""
Función AWS Lambda opcional con Amazon Bedrock para generar palabras nuevas por nivel.
Si Bedrock no está disponible o falla, devuelve una lista fija segura compatible con data/niveles.json.
"""

from __future__ import annotations

import json
import os
import re
from typing import Any


CORS_HEADERS = {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
}

PALABRAS_RESPALDO = [
    {
        "id": "arbol",
        "etiqueta": "Árbol",
        "consigna": "Elegí la palabra Árbol",
        "valorVisual": "Árbol",
        "simbolo": "🌳",
        "pista": "Palabra cotidiana",
        "aprendizaje": "¡Bien! Un árbol nos da sombra, oxígeno y refugio para las aves.",
    },
    {
        "id": "pan",
        "etiqueta": "Pan",
        "consigna": "Elegí la palabra Pan",
        "valorVisual": "Pan",
        "simbolo": "🍞",
        "pista": "Palabra cotidiana",
        "aprendizaje": "¡Correcto! El pan es un alimento clásico hecho con harina y agua.",
    },
    {
        "id": "tren",
        "etiqueta": "Tren",
        "consigna": "Elegí la palabra Tren",
        "valorVisual": "Tren",
        "simbolo": "🚆",
        "pista": "Palabra cotidiana",
        "aprendizaje": "¡Muy bien! El tren viaja sobre vías para transportar personas y cargas.",
    },
    {
        "id": "luna",
        "etiqueta": "Luna",
        "consigna": "Elegí la palabra Luna",
        "valorVisual": "Luna",
        "simbolo": "🌙",
        "pista": "Palabra cotidiana",
        "aprendizaje": "¡Excelente! La luna ilumina las noches reflejando la luz del sol.",
    },
]

PALABRAS_RESPALDO_POR_IDIOMA = {
    "es": PALABRAS_RESPALDO,
    "en": [
        {
            "id": "tree",
            "etiqueta": "Tree",
            "consigna": "Choose the word Tree",
            "valorVisual": "Tree",
            "simbolo": "🌳",
            "pista": "Everyday word",
            "aprendizaje": "A tree gives shade, oxygen and shelter for birds.",
        },
        {
            "id": "bread",
            "etiqueta": "Bread",
            "consigna": "Choose the word Bread",
            "valorVisual": "Bread",
            "simbolo": "🍞",
            "pista": "Everyday word",
            "aprendizaje": "Bread is a classic food made with flour and water.",
        },
        {
            "id": "train",
            "etiqueta": "Train",
            "consigna": "Choose the word Train",
            "valorVisual": "Train",
            "simbolo": "🚆",
            "pista": "Everyday word",
            "aprendizaje": "A train travels on tracks to carry people and goods.",
        },
        {
            "id": "moon",
            "etiqueta": "Moon",
            "consigna": "Choose the word Moon",
            "valorVisual": "Moon",
            "simbolo": "🌙",
            "pista": "Everyday word",
            "aprendizaje": "The moon shines at night by reflecting sunlight.",
        },
    ],
    "pt": [
        {
            "id": "arvore",
            "etiqueta": "Árvore",
            "consigna": "Escolha a palavra Árvore",
            "valorVisual": "Árvore",
            "simbolo": "🌳",
            "pista": "Palavra cotidiana",
            "aprendizaje": "Uma árvore oferece sombra, oxigênio e abrigo para os pássaros.",
        },
        {
            "id": "pao",
            "etiqueta": "Pão",
            "consigna": "Escolha a palavra Pão",
            "valorVisual": "Pão",
            "simbolo": "🍞",
            "pista": "Palavra cotidiana",
            "aprendizaje": "O pão é um alimento feito com farinha e água.",
        },
        {
            "id": "trem",
            "etiqueta": "Trem",
            "consigna": "Escolha a palavra Trem",
            "valorVisual": "Trem",
            "simbolo": "🚆",
            "pista": "Palavra cotidiana",
            "aprendizaje": "O trem viaja sobre trilhos para transportar pessoas e cargas.",
        },
        {
            "id": "lua",
            "etiqueta": "Lua",
            "consigna": "Escolha a palavra Lua",
            "valorVisual": "Lua",
            "simbolo": "🌙",
            "pista": "Palavra cotidiana",
            "aprendizaje": "A lua ilumina a noite refletindo a luz do sol.",
        },
    ],
}


def _respuesta(status_code: int, body: dict[str, Any]) -> dict[str, Any]:
    return {
        "statusCode": status_code,
        "headers": CORS_HEADERS,
        "body": json.dumps(body, ensure_ascii=False),
    }


def _normalizar_items(items_crudos: list[dict[str, Any]]) -> list[dict[str, str]]:
    normalizados: list[dict[str, str]] = []
    vistos: set[str] = set()

    for idx, item in enumerate(items_crudos):
        if not isinstance(item, dict):
            continue
        etiqueta = str(item.get("etiqueta", "")).strip()
        aprendizaje = str(item.get("aprendizaje", "")).strip()
        if not etiqueta or not aprendizaje:
            continue
        if len(etiqueta) > 30:
            continue
        if len(aprendizaje.split()) > 18:
            continue

        slug_base = re.sub(r"[^a-z0-9]+", "-", etiqueta.lower()).strip("-") or f"palabra-{idx + 1}"
        if slug_base in vistos:
            continue
        vistos.add(slug_base)

        simbolo = str(item.get("simbolo", "")).strip() or etiqueta[0].upper()
        normalizados.append(
            {
                "id": f"bedrock-{slug_base}",
                "etiqueta": etiqueta,
                "consigna": f"Elegí la palabra {etiqueta}",
                "valorVisual": etiqueta,
                "simbolo": simbolo,
                "pista": "Palabra generada con apoyo de IA",
                "aprendizaje": aprendizaje,
            }
        )

    return normalizados


def extraer_items_desde_texto(texto_respuesta: str) -> list[dict[str, str]]:
    """Extrae un arreglo JSON de palabras generado por el modelo de Bedrock."""
    inicio = texto_respuesta.find("[")
    fin = texto_respuesta.rfind("]")
    if inicio == -1 or fin == -1 or fin <= inicio:
        raise ValueError("La respuesta de Bedrock no contiene un arreglo JSON.")
    datos = json.loads(texto_respuesta[inicio : fin + 1])
    if not isinstance(datos, list):
        raise ValueError("El JSON extraído no es una lista.")
    items = _normalizar_items(datos)
    if len(items) < 2:
        raise ValueError("Se requieren al menos 2 ítems válidos.")
    return items


def generar_palabras(event: dict[str, Any], _context: Any = None, *, bedrock_client=None) -> dict[str, Any]:
    """Handler Lambda para POST /palabras usando Amazon Bedrock con respaldo fijo."""
    try:
        body_raw = event.get("body") or "{}"
        payload = body_raw if isinstance(body_raw, dict) else json.loads(body_raw)
    except json.JSONDecodeError:
        payload = {}

    cantidad = max(3, min(6, int(payload.get("cantidad", 4) or 4)))
    nivel_id = str(payload.get("nivelId", "vocabulario")).strip() or "vocabulario"
    idioma = str(payload.get("idioma", "es")).strip().lower()
    if idioma not in {"es", "en", "pt"}:
        idioma = "es"
    model_id = os.environ.get("BEDROCK_MODEL_ID", "amazon.nova-lite-v1:0")

    nombres_idioma = {
        "es": "español",
        "en": "inglés",
        "pt": "portugués",
    }

    prompt = (
        f"Generá {cantidad} palabras cotidianas simples en {nombres_idioma[idioma]} aptas para niños de 6 a 10 años para un juego educativo "
        f"accesible (nivel '{nivel_id}'). Devolvé ÚNICAMENTE un arreglo JSON válido con objetos que tengan "
        'las claves: "etiqueta" (una palabra simple), "simbolo" (1 emoji claro) y '
        '"aprendizaje" (una oración corta, amable y educativa de máximo 18 palabras). '
        "No uses contenido violento, sexual, ofensivo, ambiguo ni palabras repetidas."
    )

    try:
        client = bedrock_client
        if client is None:
            import boto3

            client = boto3.client("bedrock-runtime")

        respuesta = client.converse(
            modelId=model_id,
            messages=[{"role": "user", "content": [{"text": prompt}]}],
            inferenceConfig={"maxTokens": 500, "temperature": 0.4},
        )
        bloques = respuesta["output"]["message"]["content"]
        texto = "\n".join(b.get("text", "") for b in bloques if "text" in b)
        items = extraer_items_desde_texto(texto)[:cantidad]
        return _respuesta(
            200,
            {
                "origen": "bedrock",
                "modelo": model_id,
                "nivelId": nivel_id,
                "idioma": idioma,
                "items": items,
            },
        )
    except Exception:  # noqa: BLE001
        return _respuesta(
            200,
            {
                "origen": "lista_fija_respaldo",
                "nivelId": nivel_id,
                "idioma": idioma,
                "items": PALABRAS_RESPALDO_POR_IDIOMA[idioma][:cantidad],
            },
        )
