"""
Genera imágenes WebP (512x512) con AWS Bedrock a partir de data/palabras-imagenes.json.
Solo procesa las palabras que todavía no tienen imagen aprobada en el catálogo público
ni están esperando revisión en pending/imagenes/, salvo que se indique --regenerar.
"""

from __future__ import annotations

import argparse
import base64
from datetime import datetime, timezone
import io
import json
from pathlib import Path
import sys
from typing import Any

RAIZ_SCRIPTS = Path(__file__).resolve().parent
if str(RAIZ_SCRIPTS) not in sys.path:
    sys.path.insert(0, str(RAIZ_SCRIPTS))

from imagenes_comun import (
    DIR_PENDING,
    DIR_WEB,
    RUTA_CATALOGO,
    RUTA_MANIFIESTO,
    RUTA_PALABRAS,
    construir_prompt,
    escribir_json,
    es_placeholder,
    generar_html_revision,
    leer_json,
    validar_palabras,
)


def seleccionar_objetivos(
    palabras: list[dict[str, Any]],
    catalogo: dict[str, Any],
    dir_pending: Path,
    *,
    dir_web: Path = DIR_WEB,
    filtro_ids: set[str] | None = None,
    regenerar: bool = False,
) -> list[dict[str, Any]]:
    """Filtra las palabras que necesitan generación de imagen."""
    aprobadas = catalogo.get("imagenes", {}) if isinstance(catalogo, dict) else {}
    seleccionadas: list[dict[str, Any]] = []

    for palabra in palabras:
        palabra_id = str(palabra["id"])
        if filtro_ids and palabra_id not in filtro_ids:
            continue

        if not regenerar:
            entrada_pub = aprobadas.get(palabra_id)
            if isinstance(entrada_pub, dict) and entrada_pub.get("archivo"):
                ruta_pub = dir_web / entrada_pub["archivo"]
                if ruta_pub.exists():
                    continue

            ruta_pend = dir_pending / f"{palabra_id}.webp"
            if ruta_pend.exists():
                continue

        seleccionadas.append(palabra)

    return seleccionadas


def invocar_bedrock_imagen(
    bedrock_client: Any,
    model_id: str,
    prompt: str,
    negative_prompt: str,
    *,
    width: int = 512,
    height: int = 512,
) -> bytes:
    """Invoca un modelo de generación de imágenes en AWS Bedrock y devuelve bytes crudos."""
    if model_id.startswith("stability."):
        body = {
            "text_prompts": [
                {"text": prompt, "weight": 1.0},
                {"text": negative_prompt, "weight": -1.0},
            ],
            "width": width,
            "height": height,
            "samples": 1,
        }
        respuesta = bedrock_client.invoke_model(
            modelId=model_id,
            contentType="application/json",
            accept="application/json",
            body=json.dumps(body),
        )
        datos = json.loads(respuesta["body"].read())
        b64 = datos["artifacts"][0]["base64"]
        return base64.b64decode(b64)

    body = {
        "taskType": "TEXT_IMAGE",
        "textToImageParams": {
            "text": prompt,
            "negativeText": negative_prompt,
        },
        "imageGenerationConfig": {
            "numberOfImages": 1,
            "width": width,
            "height": height,
            "quality": "standard",
        },
    }
    respuesta = bedrock_client.invoke_model(
        modelId=model_id,
        contentType="application/json",
        accept="application/json",
        body=json.dumps(body),
    )
    datos = json.loads(respuesta["body"].read())
    imagenes = datos.get("images") or []
    if not imagenes:
        raise RuntimeError(f"Bedrock no devolvió imágenes (modelo: {model_id}).")
    return base64.b64decode(imagenes[0])


def convertir_a_webp(
    imagen_bytes: bytes,
    destino_webp: Path,
    *,
    size: int = 512,
    quality: int = 88,
) -> Path:
    """Normaliza la imagen a size x size y la guarda comprimida en WebP."""
    from PIL import Image

    destino_webp.parent.mkdir(parents=True, exist_ok=True)
    with Image.open(io.BytesIO(imagen_bytes)) as img:
        convertida = img.convert("RGBA") if "A" in img.getbands() else img.convert("RGB")
        if convertida.size != (size, size):
            convertida = convertida.resize((size, size), Image.Resampling.LANCZOS)
        convertida.save(destino_webp, format="WEBP", quality=quality, method=6)
    return destino_webp


def ejecutar_generacion(
    *,
    ruta_palabras: Path = RUTA_PALABRAS,
    ruta_catalogo: Path = RUTA_CATALOGO,
    dir_pending: Path = DIR_PENDING,
    dir_web: Path = DIR_WEB,
    ruta_manifiesto: Path = RUTA_MANIFIESTO,
    filtro_ids: set[str] | None = None,
    regenerar: bool = False,
    dry_run: bool = False,
    model_id: str = "amazon.nova-canvas-v1:0",
    region: str = "us-east-1",
    size: int = 512,
    bedrock_client: Any = None,
    conversor_webp: Any = None,
) -> dict[str, Any]:
    """Ejecuta el flujo completo de validación, selección y generación en pending/."""
    if not ruta_palabras.exists():
        raise FileNotFoundError(f"No se encontró {ruta_palabras}")

    data = leer_json(ruta_palabras)
    palabras = validar_palabras(data)
    prompts_cfg = data.get("prompts") or {}
    palabras_por_id = {str(p["id"]): p for p in palabras}

    if filtro_ids:
        desconocidos = sorted(filtro_ids - set(palabras_por_id.keys()))
        if desconocidos:
            raise ValueError(f"IDs inexistentes en {ruta_palabras.name}: {', '.join(desconocidos)}")

    catalogo = leer_json(ruta_catalogo, {"version": "1.0.0", "imagenes": {}})
    objetivos = seleccionar_objetivos(
        palabras,
        catalogo,
        dir_pending,
        dir_web=dir_web,
        filtro_ids=filtro_ids,
        regenerar=regenerar,
    )

    tareas_armadas: list[tuple[dict[str, Any], str, str]] = []
    for palabra in objetivos:
        prompt, negative = construir_prompt(
            palabra,
            prompts_cfg,
            permitir_placeholder=dry_run,
        )
        tareas_armadas.append((palabra, prompt, negative))

    if dry_run or not tareas_armadas:
        return {
            "dry_run": dry_run,
            "placeholder_pendiente": es_placeholder(prompts_cfg.get("base")),
            "total_fuente": len(palabras),
            "pendientes_generar": [
                {"id": p["id"], "tipo": p["tipo"], "prompt": pr, "negative": neg}
                for p, pr, neg in tareas_armadas
            ],
            "generadas": [],
        }

    client = bedrock_client
    if client is None:
        import boto3

        client = boto3.client("bedrock-runtime", region_name=region)

    manifiesto = leer_json(ruta_manifiesto, {"pendientes": {}})
    if not isinstance(manifiesto, dict) or not isinstance(manifiesto.get("pendientes"), dict):
        manifiesto = {"pendientes": {}}

    generadas: list[str] = []
    conversor = conversor_webp or convertir_a_webp
    for palabra, prompt, negative in tareas_armadas:
        palabra_id = str(palabra["id"])
        cruda = invocar_bedrock_imagen(
            client,
            model_id,
            prompt,
            negative,
            width=size,
            height=size,
        )
        destino = dir_pending / f"{palabra_id}.webp"
        conversor(cruda, destino, size=size)
        manifiesto["pendientes"][palabra_id] = {
            "id": palabra_id,
            "archivo": destino.name,
            "modelo": model_id,
            "prompt": prompt,
            "negative": negative,
            "alt": palabra["alt"],
            "generado_en": datetime.now(timezone.utc).isoformat(),
        }
        generadas.append(palabra_id)

    escribir_json(ruta_manifiesto, manifiesto)
    ruta_html = generar_html_revision(dir_pending, palabras_por_id, manifiesto)

    return {
        "dry_run": False,
        "placeholder_pendiente": False,
        "total_fuente": len(palabras),
        "pendientes_generar": [],
        "generadas": generadas,
        "revision_html": str(ruta_html),
    }


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Genera imágenes WebP pendientes con AWS Bedrock a partir de data/palabras-imagenes.json."
    )
    parser.add_argument("--id", nargs="+", help="Generar solo los IDs indicados")
    parser.add_argument(
        "--regenerar",
        action="store_true",
        help="Regenera aunque ya exista en catálogo público o en pending/imagenes/",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Muestra qué imágenes faltan y sus prompts sin invocar AWS Bedrock",
    )
    parser.add_argument(
        "--model",
        default="amazon.nova-canvas-v1:0",
        help="ID del modelo de imágenes en Bedrock (default: amazon.nova-canvas-v1:0)",
    )
    parser.add_argument("--region", default="us-east-1", help="Región AWS (default: us-east-1)")
    parser.add_argument("--size", type=int, default=512, help="Tamaño cuadrado en px (default: 512)")
    args = parser.parse_args(argv)

    filtro = set(args.id) if args.id else None
    try:
        res = ejecutar_generacion(
            filtro_ids=filtro,
            regenerar=args.regenerar,
            dry_run=args.dry_run,
            model_id=args.model,
            region=args.region,
            size=args.size,
        )
    except (FileNotFoundError, ValueError, RuntimeError) as err:
        print(f"Error: {err}", file=sys.stderr)
        return 1
    except ImportError as err:
        print(f"Falta dependencia ({err}). Instalá: pip install boto3 pillow", file=sys.stderr)
        return 1

    if args.dry_run:
        if res["placeholder_pendiente"]:
            print("Aviso: prompts.base todavía tiene el placeholder [PEGAR AQUÍ...].")
        pendientes = res["pendientes_generar"]
        print(f"[DRY-RUN] Palabras fuente: {res['total_fuente']} · Por generar: {len(pendientes)}")
        for item in pendientes:
            print(f"  - {item['id']} ({item['tipo']}): {item['prompt']}")
        return 0

    if not res["generadas"]:
        print("No hay imágenes nuevas para generar: todas están aprobadas o en revisión.")
        return 0

    print(f"Se generaron {len(res['generadas'])} imágenes en pending/imagenes/: {', '.join(res['generadas'])}")
    print(f"Revisalas abriendo: {res['revision_html']}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
