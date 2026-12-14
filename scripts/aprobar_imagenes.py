"""
Aprueba o rechaza imágenes revisadas en pending/imagenes/.
Al aprobar:
- Copia la imagen a web/assets/imagenes/palabras/<id>-v<N>.webp (versionado para CloudFront).
- Elimina versiones viejas del mismo <id> para no acumular archivos huérfanos.
- Actualiza web/assets/imagenes/palabras/catalogo.json (solo imágenes aprobadas).
- Opcionalmente sube los archivos a S3 e invalida catalogo.json en CloudFront.
"""

from __future__ import annotations

import argparse
from pathlib import Path
import shutil
import sys
import time
from typing import Any

RAIZ_SCRIPTS = Path(__file__).resolve().parent
if str(RAIZ_SCRIPTS) not in sys.path:
    sys.path.insert(0, str(RAIZ_SCRIPTS))

from imagenes_comun import (
    DIR_PENDING,
    DIR_PUBLICO,
    DIR_WEB,
    RUTA_CATALOGO,
    RUTA_MANIFIESTO,
    RUTA_PALABRAS,
    escribir_json,
    generar_html_revision,
    leer_json,
    validar_palabras,
)


def _cargar_catalogo(ruta_catalogo: Path) -> dict[str, Any]:
    catalogo = leer_json(ruta_catalogo, {"version": "1.0.0", "imagenes": {}})
    if not isinstance(catalogo, dict):
        catalogo = {"version": "1.0.0", "imagenes": {}}
    if not isinstance(catalogo.get("imagenes"), dict):
        catalogo["imagenes"] = {}
    return catalogo


def aprobar_palabras(
    ids: list[str] | None = None,
    *,
    todas: bool = False,
    ruta_palabras: Path = RUTA_PALABRAS,
    ruta_catalogo: Path = RUTA_CATALOGO,
    dir_pending: Path = DIR_PENDING,
    dir_publico: Path = DIR_PUBLICO,
    dir_web: Path = DIR_WEB,
    ruta_manifiesto: Path = RUTA_MANIFIESTO,
) -> list[dict[str, Any]]:
    """Mueve imágenes pendientes aprobadas a la carpeta pública con versión incrementada."""
    data = leer_json(ruta_palabras)
    palabras = validar_palabras(data)
    palabras_por_id = {str(p["id"]): p for p in palabras}

    if todas:
        objetivos = [p.stem for p in sorted(dir_pending.glob("*.webp"))]
    else:
        objetivos = list(ids or [])

    if not objetivos:
        return []

    catalogo = _cargar_catalogo(ruta_catalogo)
    manifiesto = leer_json(ruta_manifiesto, {"pendientes": {}})
    pendientes_meta = manifiesto.get("pendientes", {}) if isinstance(manifiesto, dict) else {}

    dir_publico.mkdir(parents=True, exist_ok=True)
    aprobadas: list[dict[str, Any]] = []

    for palabra_id in objetivos:
        if palabra_id not in palabras_por_id:
            raise ValueError(f"La palabra '{palabra_id}' no existe en {ruta_palabras.name}.")

        origen = dir_pending / f"{palabra_id}.webp"
        if not origen.exists():
            raise FileNotFoundError(f"No hay imagen pendiente para '{palabra_id}' en {origen}.")

        entrada_anterior = catalogo["imagenes"].get(palabra_id)
        version_anterior = int(entrada_anterior.get("version", 0)) if isinstance(entrada_anterior, dict) else 0
        nueva_version = version_anterior + 1
        nombre_publico = f"{palabra_id}-v{nueva_version}.webp"
        destino = dir_publico / nombre_publico

        shutil.copy2(origen, destino)

        if isinstance(entrada_anterior, dict) and entrada_anterior.get("archivo"):
            ruta_vieja = dir_web / entrada_anterior["archivo"]
            if ruta_vieja.exists() and ruta_vieja.resolve() != destino.resolve():
                ruta_vieja.unlink()

        ruta_relativa = destino.relative_to(dir_web).as_posix()
        palabra = palabras_por_id[palabra_id]
        catalogo["imagenes"][palabra_id] = {
            "archivo": ruta_relativa,
            "version": nueva_version,
            "alt": dict(palabra["alt"]),
        }

        origen.unlink()
        if isinstance(pendientes_meta, dict):
            pendientes_meta.pop(palabra_id, None)

        aprobadas.append({"id": palabra_id, "version": nueva_version, "archivo": ruta_relativa})

    escribir_json(ruta_catalogo, catalogo)
    if dir_pending.exists():
        escribir_json(ruta_manifiesto, {"pendientes": pendientes_meta})
        generar_html_revision(dir_pending, palabras_por_id, {"pendientes": pendientes_meta})

    return aprobadas


def rechazar_palabras(
    ids: list[str],
    *,
    ruta_palabras: Path = RUTA_PALABRAS,
    dir_pending: Path = DIR_PENDING,
    ruta_manifiesto: Path = RUTA_MANIFIESTO,
) -> list[str]:
    """Elimina imágenes pendientes rechazadas para poder regenerarlas luego."""
    data = leer_json(ruta_palabras)
    palabras = validar_palabras(data)
    palabras_por_id = {str(p["id"]): p for p in palabras}

    manifiesto = leer_json(ruta_manifiesto, {"pendientes": {}})
    pendientes_meta = manifiesto.get("pendientes", {}) if isinstance(manifiesto, dict) else {}

    eliminadas: list[str] = []
    for palabra_id in ids:
        ruta = dir_pending / f"{palabra_id}.webp"
        if ruta.exists():
            ruta.unlink()
            eliminadas.append(palabra_id)
        if isinstance(pendientes_meta, dict):
            pendientes_meta.pop(palabra_id, None)

    if dir_pending.exists():
        escribir_json(ruta_manifiesto, {"pendientes": pendientes_meta})
        generar_html_revision(dir_pending, palabras_por_id, {"pendientes": pendientes_meta})

    return eliminadas


def quitar_palabras(
    ids: list[str],
    *,
    ruta_catalogo: Path = RUTA_CATALOGO,
    dir_web: Path = DIR_WEB,
) -> list[str]:
    """Quita palabras del catálogo público y borra su imagen para regenerar en el próximo ciclo."""
    catalogo = _cargar_catalogo(ruta_catalogo)
    quitadas: list[str] = []

    for palabra_id in ids:
        entrada = catalogo["imagenes"].pop(palabra_id, None)
        if isinstance(entrada, dict) and entrada.get("archivo"):
            ruta_archivo = dir_web / entrada["archivo"]
            if ruta_archivo.exists():
                ruta_archivo.unlink()
            quitadas.append(palabra_id)

    escribir_json(ruta_catalogo, catalogo)
    return quitadas


def publicar_aws(
    aprobadas: list[dict[str, Any]],
    *,
    s3_bucket: str,
    cloudfront_distribution_id: str | None = None,
    region: str = "us-east-1",
    ruta_catalogo: Path = RUTA_CATALOGO,
    dir_web: Path = DIR_WEB,
    s3_client: Any = None,
    cloudfront_client: Any = None,
) -> None:
    """Sube imágenes aprobadas (cache inmutable) y catalogo.json (no-cache) a S3/CloudFront."""
    import boto3

    s3 = s3_client or boto3.client("s3", region_name=region)

    for item in aprobadas:
        ruta_local = dir_web / item["archivo"]
        s3.upload_file(
            str(ruta_local),
            s3_bucket,
            item["archivo"],
            ExtraArgs={
                "ContentType": "image/webp",
                "CacheControl": "public, max-age=31536000, immutable",
            },
        )

    rel_catalogo = ruta_catalogo.relative_to(dir_web).as_posix()
    s3.upload_file(
        str(ruta_catalogo),
        s3_bucket,
        rel_catalogo,
        ExtraArgs={
            "ContentType": "application/json; charset=utf-8",
            "CacheControl": "no-cache, must-revalidate",
        },
    )

    if cloudfront_distribution_id:
        cf = cloudfront_client or boto3.client("cloudfront", region_name=region)
        cf.create_invalidation(
            DistributionId=cloudfront_distribution_id,
            InvalidationBatch={
                "Paths": {"Quantity": 1, "Items": [f"/{rel_catalogo}"]},
                "CallerReference": f"catalogo-imagenes-{int(time.time())}",
            },
        )


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Aprueba, rechaza o quita imágenes generadas con Bedrock."
    )
    parser.add_argument("--id", nargs="+", help="IDs de palabras a aprobar")
    parser.add_argument("--todas", action="store_true", help="Aprobar todas las imágenes en pending/imagenes/")
    parser.add_argument("--rechazar", nargs="+", help="Borrar imágenes pendientes para regenerar luego")
    parser.add_argument("--quitar", nargs="+", help="Quitar imágenes del catálogo público")
    parser.add_argument("--s3-bucket", help="Bucket S3 opcional donde publicar imágenes aprobadas")
    parser.add_argument(
        "--cloudfront-distribution-id",
        help="ID opcional de CloudFront para invalidar catalogo.json",
    )
    parser.add_argument("--region", default="us-east-1", help="Región AWS (default: us-east-1)")
    args = parser.parse_args(argv)

    try:
        if args.rechazar:
            eliminadas = rechazar_palabras(args.rechazar)
            print(f"Rechazadas de pending/: {', '.join(eliminadas) if eliminadas else 'ninguna'}")
            return 0

        if args.quitar:
            quitadas = quitar_palabras(args.quitar)
            print(f"Quitadas del catálogo público: {', '.join(quitadas) if quitadas else 'ninguna'}")
            return 0

        if not args.id and not args.todas:
            parser.print_help()
            return 1

        aprobadas = aprobar_palabras(args.id, todas=args.todas)
        if not aprobadas:
            print("No había imágenes pendientes para aprobar.")
            return 0

        resumen = ", ".join(f"{item['id']} (v{item['version']})" for item in aprobadas)
        print(f"Aprobadas y publicadas en catalogo.json: {resumen}")

        if args.s3_bucket:
            publicar_aws(
                aprobadas,
                s3_bucket=args.s3_bucket,
                cloudfront_distribution_id=args.cloudfront_distribution_id,
                region=args.region,
            )
            print(f"Subidas a s3://{args.s3_bucket}/")
    except (FileNotFoundError, ValueError) as err:
        print(f"Error: {err}", file=sys.stderr)
        return 1

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
