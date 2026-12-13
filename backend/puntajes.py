"""
Funciones AWS Lambda para la tabla de líderes en Amazon DynamoDB.
Endpoints expuestos vía Amazon API Gateway (HTTP API):
  - POST /puntajes
  - GET  /puntajes?nivel=colores&limite=10
"""

from __future__ import annotations

import json
import os
import uuid
from datetime import datetime, timezone
from decimal import Decimal
from typing import Any


CORS_HEADERS = {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
}


class _DecimalEncoder(json.JSONEncoder):
    def default(self, obj: Any) -> Any:
        if isinstance(obj, Decimal):
            return int(obj) if obj % 1 == 0 else float(obj)
        return super().default(obj)


def _respuesta(status_code: int, body: dict[str, Any]) -> dict[str, Any]:
    return {
        "statusCode": status_code,
        "headers": CORS_HEADERS,
        "body": json.dumps(body, cls=_DecimalEncoder, ensure_ascii=False),
    }


def _obtener_tabla(tabla_inyectada=None):
    if tabla_inyectada is not None:
        return tabla_inyectada
    import boto3

    table_name = os.environ.get("PUNTAJES_TABLE", "TablaPuntajes")
    dynamodb = boto3.resource("dynamodb")
    return dynamodb.Table(table_name)


def _parsear_body(event: dict[str, Any]) -> dict[str, Any]:
    raw_body = event.get("body")
    if not raw_body:
        return {}
    if isinstance(raw_body, dict):
        return raw_body
    return json.loads(raw_body)


def validar_registro_puntaje(payload: dict[str, Any]) -> tuple[dict[str, Any] | None, str | None]:
    apodo = str(payload.get("apodo", "")).strip()
    if not apodo:
        return None, "El campo 'apodo' es obligatorio."
    if len(apodo) > 24:
        apodo = apodo[:24]

    nivel_id = str(payload.get("nivelId", "colores")).strip() or "colores"

    try:
        puntaje = int(payload.get("puntaje", 0))
        total_rondas = int(payload.get("totalRondas", 0))
    except (TypeError, ValueError):
        return None, "Los campos 'puntaje' y 'totalRondas' deben ser números enteros."

    if puntaje < 0 or total_rondas < 0:
        return None, "El puntaje no puede ser negativo."

    fecha = str(payload.get("fecha", "")).strip() or datetime.now(timezone.utc).isoformat()

    registro = {
        "nivelId": nivel_id,
        "id": str(uuid.uuid4()),
        "apodo": apodo,
        "puntaje": puntaje,
        "totalRondas": total_rondas,
        "fecha": fecha,
    }
    return registro, None


def guardar_puntaje(event: dict[str, Any], _context: Any = None, *, tabla=None) -> dict[str, Any]:
    """Handler Lambda para POST /puntajes."""
    try:
        payload = _parsear_body(event)
    except json.JSONDecodeError:
        return _respuesta(400, {"error": "El cuerpo de la solicitud no es un JSON válido."})

    registro, error = validar_registro_puntaje(payload)
    if error or registro is None:
        return _respuesta(400, {"error": error or "Datos inválidos."})

    try:
        table = _obtener_tabla(tabla)
        table.put_item(Item=registro)
    except Exception as exc:  # noqa: BLE001
        return _respuesta(500, {"error": f"Error al guardar en DynamoDB: {exc}"})

    return _respuesta(201, {"mensaje": "Puntaje guardado correctamente.", "item": registro})


def listar_puntajes(event: dict[str, Any], _context: Any = None, *, tabla=None) -> dict[str, Any]:
    """Handler Lambda para GET /puntajes."""
    params = event.get("queryStringParameters") or {}
    nivel_id = str(params.get("nivel", "colores")).strip() or "colores"

    try:
        limite = max(1, min(50, int(params.get("limite", 10))))
    except (TypeError, ValueError):
        limite = 10

    try:
        table = _obtener_tabla(tabla)
        from boto3.dynamodb.conditions import Key

        respuesta_db = table.query(KeyConditionExpression=Key("nivelId").eq(nivel_id))
        items = list(respuesta_db.get("Items", []))
    except ImportError:
        # Permite pruebas unitarias si boto3 no está instalado localmente con tabla mockeada
        respuesta_db = table.query(nivelId=nivel_id)
        items = list(respuesta_db.get("Items", []))
    except Exception as exc:  # noqa: BLE001
        return _respuesta(500, {"error": f"Error al consultar DynamoDB: {exc}"})

    ordenados = sorted(
        items,
        key=lambda x: (int(x.get("puntaje", 0)), str(x.get("fecha", ""))),
        reverse=True,
    )[:limite]

    return _respuesta(200, {"nivelId": nivel_id, "ranking": ordenados})
