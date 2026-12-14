"""
Utilidades compartidas para la generación, validación, revisión y aprobación
de imágenes de palabras con AWS Bedrock.
"""

from __future__ import annotations

import html
import json
from pathlib import Path
from typing import Any


RAIZ_PROYECTO = Path(__file__).resolve().parent.parent
RUTA_PALABRAS = RAIZ_PROYECTO / "data" / "palabras-imagenes.json"
DIR_WEB = RAIZ_PROYECTO / "web"
DIR_PUBLICO = DIR_WEB / "assets" / "imagenes" / "palabras"
RUTA_CATALOGO = DIR_PUBLICO / "catalogo.json"
DIR_PENDING = RAIZ_PROYECTO / "pending" / "imagenes"
RUTA_MANIFIESTO = DIR_PENDING / "manifiesto.json"
RUTA_REVISION_HTML = DIR_PENDING / "revision.html"

TIPOS_VALIDOS = {"sustantivo", "verbo", "adjetivo", "concepto"}
TIPOS_HINT_OBLIGATORIO = {"verbo", "adjetivo", "concepto"}
IDIOMAS_ALT = ("es", "en", "pt")


def leer_json(ruta: Path, defecto: Any = None) -> Any:
    if not ruta.exists():
        return defecto
    return json.loads(ruta.read_text(encoding="utf-8"))


def escribir_json(ruta: Path, datos: Any) -> None:
    ruta.parent.mkdir(parents=True, exist_ok=True)
    ruta.write_text(json.dumps(datos, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def es_placeholder(texto: str | None) -> bool:
    limpio = str(texto or "").strip()
    return not limpio or limpio.startswith("[PEGAR AQUÍ")


def validar_palabras(data: dict[str, Any]) -> list[dict[str, Any]]:
    """Valida la estructura de data/palabras-imagenes.json y devuelve la lista de palabras."""
    if not isinstance(data, dict) or not isinstance(data.get("palabras"), list):
        raise ValueError("El archivo fuente debe contener una lista 'palabras'.")

    errores: list[str] = []
    ids_vistos: set[str] = set()
    palabras_validas: list[dict[str, Any]] = []

    for idx, entrada in enumerate(data["palabras"]):
        if not isinstance(entrada, dict):
            errores.append(f"Entrada #{idx + 1}: debe ser un objeto JSON.")
            continue

        palabra_id = str(entrada.get("id") or "").strip()
        if not palabra_id:
            errores.append(f"Entrada #{idx + 1}: falta 'id'.")
            continue
        if palabra_id in ids_vistos:
            errores.append(f"Palabra '{palabra_id}': 'id' duplicado.")
        ids_vistos.add(palabra_id)

        tipo = str(entrada.get("tipo") or "").strip().lower()
        if tipo not in TIPOS_VALIDOS:
            errores.append(
                f"Palabra '{palabra_id}': 'tipo' inválido ({tipo!r}). Debe ser uno de {sorted(TIPOS_VALIDOS)}."
            )

        for campo_idioma in ("es", "en", "pt"):
            if not str(entrada.get(campo_idioma) or "").strip():
                errores.append(f"Palabra '{palabra_id}': falta traducción '{campo_idioma}'.")

        alt = entrada.get("alt")
        if not isinstance(alt, dict):
            errores.append(f"Palabra '{palabra_id}': falta objeto 'alt' con es/en/pt.")
        else:
            for idioma in IDIOMAS_ALT:
                if not str(alt.get(idioma) or "").strip():
                    errores.append(f"Palabra '{palabra_id}': falta 'alt.{idioma}'.")

        visual_hint = str(entrada.get("visual_hint") or "").strip()
        if tipo in TIPOS_HINT_OBLIGATORIO and not visual_hint:
            errores.append(
                f"Palabra '{palabra_id}' (tipo '{tipo}'): 'visual_hint' es obligatorio para evitar imágenes ambiguas."
            )

        palabras_validas.append(entrada)

    if errores:
        raise ValueError("Errores en lista de palabras:\n- " + "\n- ".join(errores))

    return palabras_validas


def construir_prompt(
    palabra: dict[str, Any],
    prompts_cfg: dict[str, Any],
    *,
    permitir_placeholder: bool = False,
) -> tuple[str, str]:
    """Construye (prompt, negative_prompt) según el tipo de palabra."""
    palabra_id = str(palabra["id"])
    tipo = str(palabra["tipo"]).strip().lower()
    en = str(palabra["en"]).strip()
    visual_hint = str(palabra.get("visual_hint") or "").strip()

    prompt_base = str(prompts_cfg.get("base") or "").strip()
    negative = str(prompts_cfg.get("negative") or "").strip()
    personaje_base = str(prompts_cfg.get("personaje_base") or "").strip()

    if not permitir_placeholder and es_placeholder(prompt_base):
        raise ValueError(
            "Falta definir 'prompts.base' en data/palabras-imagenes.json antes de invocar Bedrock."
        )

    if tipo in TIPOS_HINT_OBLIGATORIO and not visual_hint:
        raise ValueError(
            f"La palabra '{palabra_id}' de tipo '{tipo}' requiere 'visual_hint'."
        )

    if tipo == "sustantivo":
        sujeto = visual_hint or en
        prompt = f"{prompt_base}, {sujeto}"
    elif tipo == "verbo":
        if not permitir_placeholder and es_placeholder(personaje_base):
            raise ValueError(
                f"La palabra '{palabra_id}' es un verbo y falta definir 'prompts.personaje_base'."
            )
        prompt = (
            f"{prompt_base}, {personaje_base} {visual_hint}, "
            "full body, action clearly visible, plain background"
        )
    elif tipo == "adjetivo":
        prompt = f"{prompt_base}, {visual_hint}, the quality clearly visible, plain background"
    elif tipo == "concepto":
        prompt = f"{prompt_base}, {visual_hint}, simple scene, one main subject"
    else:
        raise ValueError(f"Tipo de palabra no soportado: {tipo!r}")

    if es_placeholder(negative):
        negative = (
            "text, letters, numbers, words, watermark, signature, gradients, shadows, "
            "3d render, photorealistic, realistic textures, blurry, sketchy lines, "
            "complex background, multiple subjects, cropped, scary, dark"
        )

    return prompt, negative


def generar_html_revision(
    dir_pending: Path,
    palabras_por_id: dict[str, dict[str, Any]],
    manifiesto: dict[str, Any],
    ruta_html: Path | None = None,
) -> Path:
    """Genera una página HTML local para revisar cómodamente las imágenes pendientes."""
    destino = ruta_html or (dir_pending / "revision.html")
    destino.parent.mkdir(parents=True, exist_ok=True)

    archivos = sorted(dir_pending.glob("*.webp"))
    tarjetas: list[str] = []

    for archivo in archivos:
        palabra_id = archivo.stem
        palabra = palabras_por_id.get(palabra_id, {})
        meta = manifiesto.get("pendientes", {}).get(palabra_id, {})
        alt = palabra.get("alt") or meta.get("alt") or {}
        prompt_usado = meta.get("prompt", "")
        modelo = meta.get("modelo", "")

        tarjetas.append(
            f"""
            <article class="card">
              <div class="img-wrap">
                <img src="{html.escape(archivo.name)}" alt="{html.escape(str(alt.get('es', palabra_id)))}" width="256" height="256" />
              </div>
              <div class="info">
                <h2>{html.escape(palabra_id)} <span class="badge">{html.escape(str(palabra.get('tipo', '')))}</span></h2>
                <p><strong>ES:</strong> {html.escape(str(palabra.get('es', '-')))} ·
                   <strong>EN:</strong> {html.escape(str(palabra.get('en', '-')))} ·
                   <strong>PT:</strong> {html.escape(str(palabra.get('pt', '-')))}</p>
                <p><strong>alt (ES):</strong> {html.escape(str(alt.get('es', '-')))}</p>
                <p><strong>alt (EN):</strong> {html.escape(str(alt.get('en', '-')))}</p>
                <p><strong>alt (PT):</strong> {html.escape(str(alt.get('pt', '-')))}</p>
                <details>
                  <summary>Prompt y modelo ({html.escape(str(modelo or 'local'))})</summary>
                  <pre>{html.escape(str(prompt_usado))}</pre>
                </details>
                <p class="cmd">Aprobar: <code>python3 scripts/aprobar_imagenes.py --id {html.escape(palabra_id)}</code></p>
                <p class="cmd">Rechazar: <code>python3 scripts/aprobar_imagenes.py --rechazar {html.escape(palabra_id)}</code></p>
              </div>
            </article>
            """
        )

    cuerpo = (
        "\n".join(tarjetas)
        if tarjetas
        else "<p class='empty'>No hay imágenes pendientes de revisión.</p>"
    )

    pagina = f"""<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Revisión de imágenes pendientes</title>
  <style>
    body {{ font-family: system-ui, sans-serif; background: #ffe6c4; color: #3b1d14; margin: 0; padding: 2rem; }}
    h1 {{ margin-top: 0; color: #b8321f; }}
    .checklist {{ background: #fff4e2; border: 2px solid #d9b89c; border-radius: 12px; padding: 1rem 1.25rem; margin-bottom: 1.5rem; }}
    .grid {{ display: grid; grid-template-columns: repeat(auto-fit, minmax(340px, 1fr)); gap: 1.25rem; }}
    .card {{ background: #fff4e2; border: 2px solid #d9b89c; border-radius: 16px; padding: 1rem; display: flex; flex-direction: column; gap: 0.75rem; }}
    .img-wrap {{ background: #ffffff; border-radius: 12px; padding: 0.75rem; display: flex; justify-content: center; }}
    .img-wrap img {{ width: 256px; height: 256px; object-fit: contain; }}
    .badge {{ background: #b8321f; color: #ffffff; font-size: 0.75rem; padding: 0.15rem 0.5rem; border-radius: 999px; vertical-align: middle; }}
    pre {{ white-space: pre-wrap; background: #ffe6c4; padding: 0.5rem; border-radius: 8px; font-size: 0.85rem; }}
    code {{ background: #ffe6c4; padding: 0.15rem 0.35rem; border-radius: 4px; }}
    .empty {{ font-size: 1.1rem; }}
  </style>
</head>
<body>
  <h1>Revisión de imágenes pendientes ({len(archivos)})</h1>
  <section class="checklist">
    <strong>Criterios antes de aprobar:</strong>
    <ul>
      <li>Sin texto, letras, números ni marcas de agua.</li>
      <li>Se entiende de un vistazo en celular, con un único protagonista y fondo simple.</li>
      <li>Anatomía correcta, acción/objeto inequívoco, apto para chicos y estilo coherente.</li>
      <li>Tiene <code>alt</code> en ES, EN y PT sin regalar la respuesta en juegos de escritura.</li>
    </ul>
  </section>
  <main class="grid">
    {cuerpo}
  </main>
</body>
</html>
"""
    destino.write_text(pagina, encoding="utf-8")
    return destino
