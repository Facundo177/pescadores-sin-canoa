"""
Genera archivos de audio MP3 con Amazon Polly a partir de data/niveles.json.
Los audios se guardan en web/assets/audio/ para que el juego los reproduzca de forma
inmediata sin depender de llamadas en tiempo real durante la partida.
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path


RAIZ_PROYECTO = Path(__file__).resolve().parent.parent
RUTA_NIVELES = RAIZ_PROYECTO / "data" / "niveles.json"
DIR_WEB = RAIZ_PROYECTO / "web"


def sintetizar_texto(polly_client, texto: str, destino: Path, voice_id: str, engine: str) -> None:
    destino.parent.mkdir(parents=True, exist_ok=True)
    respuesta = polly_client.synthesize_speech(
        Text=texto,
        OutputFormat="mp3",
        VoiceId=voice_id,
        Engine=engine,
        LanguageCode="es-US" if voice_id in {"Lupe", "Pedro", "Miguel", "Penelope"} else "es-MX",
    )
    with respuesta["AudioStream"] as stream:
        destino.write_bytes(stream.read())


def recolectar_tareas(data: dict, filtro_nivel: str | None) -> list[tuple[str, Path]]:
    tareas: list[tuple[str, Path]] = []
    for nivel in data.get("niveles", []):
        if filtro_nivel and nivel.get("id") != filtro_nivel:
            continue
        for item in nivel.get("items", []):
            if item.get("audioObjetivo") and item.get("consigna"):
                tareas.append((item["consigna"], DIR_WEB / item["audioObjetivo"]))
            if item.get("audioAprendizaje") and item.get("aprendizaje"):
                tareas.append((item["aprendizaje"], DIR_WEB / item["audioAprendizaje"]))
    return tareas


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Genera audios MP3 con Amazon Polly desde data/niveles.json."
    )
    parser.add_argument("--nivel", help="Generar solo para un nivel específico (ej: colores)")
    parser.add_argument("--voice", default="Lupe", help="ID de voz en Amazon Polly (default: Lupe)")
    parser.add_argument("--engine", default="neural", choices=["standard", "neural"], help="Motor de Polly")
    parser.add_argument("--region", default="us-east-1", help="Región de AWS (default: us-east-1)")
    parser.add_argument("--s3-bucket", help="Bucket S3 opcional para subir los MP3 generados")
    parser.add_argument("--dry-run", action="store_true", help="Muestra qué archivos se generarían sin llamar a AWS")
    args = parser.parse_args()

    if not RUTA_NIVELES.exists():
        print(f"Error: no se encontró {RUTA_NIVELES}", file=sys.stderr)
        return 1

    data = json.loads(RUTA_NIVELES.read_text(encoding="utf-8"))
    tareas = recolectar_tareas(data, args.nivel)

    if not tareas:
        print("No se encontraron audios para generar con los filtros indicados.")
        return 0

    if args.dry_run:
        print(f"[DRY-RUN] Se generarían {len(tareas)} archivos de audio con voz {args.voice}:")
        for texto, destino in tareas:
            print(f"  - {destino.relative_to(RAIZ_PROYECTO)} <- \"{texto}\"")
        return 0

    try:
        import boto3
    except ImportError:
        print(
            "Error: falta instalar boto3. Ejecutá: pip install boto3",
            file=sys.stderr,
        )
        return 1

    polly = boto3.client("polly", region_name=args.region)
    s3 = boto3.client("s3", region_name=args.region) if args.s3_bucket else None
    print(f"Generando {len(tareas)} audios con Amazon Polly (voz: {args.voice}, región: {args.region})...")

    for indice, (texto, destino) in enumerate(tareas, start=1):
        sintetizar_texto(polly, texto, destino, args.voice, args.engine)
        rel_web = destino.relative_to(DIR_WEB).as_posix()
        print(f"[{indice}/{len(tareas)}] Generado: {destino.relative_to(RAIZ_PROYECTO)}")
        if s3 and args.s3_bucket:
            s3.upload_file(
                str(destino),
                args.s3_bucket,
                rel_web,
                ExtraArgs={"ContentType": "audio/mpeg"},
            )
            print(f"    Subido a s3://{args.s3_bucket}/{rel_web}")

    print("Listo. Los audios quedaron guardados en web/assets/audio/.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
