import base64
import io
import json
from pathlib import Path
import sys
import tempfile
import unittest

try:
    from PIL import Image
except ImportError:
    Image = None

RAIZ = Path(__file__).resolve().parent.parent
SCRIPTS_DIR = RAIZ / "scripts"
for ruta in (RAIZ, SCRIPTS_DIR):
    if str(ruta) not in sys.path:
        sys.path.insert(0, str(ruta))

from scripts.aprobar_imagenes import aprobar_palabras, quitar_palabras, rechazar_palabras
from scripts.generar_imagenes import ejecutar_generacion
from scripts.imagenes_comun import construir_prompt, leer_json, validar_palabras


# PNG mínimo válido de 1x1 píxel para no depender de Pillow en CI
PNG_1X1_B64 = (
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8"
    "/x8AAwMCAO+X2ZkAAAAASUVORK5CYII="
)


def crear_png_falso_b64() -> str:
    if Image is None:
        return PNG_1X1_B64
    buf = io.BytesIO()
    Image.new("RGB", (256, 256), (255, 200, 100)).save(buf, format="PNG")
    return base64.b64encode(buf.getvalue()).decode("ascii")


def conversor_webp_simulado(imagen_bytes: bytes, destino_webp: Path, *, size: int = 512) -> Path:
    destino_webp.parent.mkdir(parents=True, exist_ok=True)
    destino_webp.write_bytes(b"RIFF\x00\x00\x00\x00WEBP" + imagen_bytes[:16])
    return destino_webp


class BedrockImagenFalso:
    def __init__(self):
        self.llamadas = []

    def invoke_model(self, **kwargs):
        self.llamadas.append(json.loads(kwargs["body"]))
        payload = json.dumps({"images": [crear_png_falso_b64()]}).encode("utf-8")
        return {"body": io.BytesIO(payload)}


class TestPipelineImagenesBedrock(unittest.TestCase):
    def test_fuente_real_es_valida_y_cubre_niveles(self):
        data_palabras = leer_json(RAIZ / "data" / "palabras-imagenes.json")
        palabras = validar_palabras(data_palabras)
        ids_palabras = {p["id"] for p in palabras}

        niveles = leer_json(RAIZ / "data" / "niveles.json")["niveles"]
        for nivel in niveles:
            if nivel["id"] in {"vocabulario", "completar-palabra", "como-se-escribe"}:
                for item in nivel["items"]:
                    self.assertIn(
                        item.get("imagenId"),
                        ids_palabras,
                        f"Falta imagenId '{item.get('imagenId')}' en data/palabras-imagenes.json",
                    )

    def test_rechaza_verbo_sin_visual_hint_o_sin_alt(self):
        with self.assertRaises(ValueError):
            validar_palabras(
                {
                    "palabras": [
                        {
                            "id": "correr",
                            "tipo": "verbo",
                            "es": "correr",
                            "en": "run",
                            "pt": "correr",
                            "alt": {"es": "Niño", "en": "Boy", "pt": "Menino"},
                            "visual_hint": None,
                        }
                    ]
                }
            )

        with self.assertRaises(ValueError):
            validar_palabras(
                {
                    "palabras": [
                        {
                            "id": "pato",
                            "tipo": "sustantivo",
                            "es": "pato",
                            "en": "duck",
                            "pt": "pato",
                            "alt": {"es": "Ave amarilla", "en": "Yellow bird"},
                        }
                    ]
                }
            )

    def test_construye_prompt_por_tipo_y_bloquea_placeholder(self):
        prompts = {
            "base": "flat vector kids illustration",
            "negative": "text, watermark",
            "personaje_base": "a round-headed cartoon child",
        }
        verbo = {
            "id": "correr",
            "tipo": "verbo",
            "es": "correr",
            "en": "run",
            "pt": "correr",
            "alt": {"es": "a", "en": "b", "pt": "c"},
            "visual_hint": "running happily",
        }
        prompt, neg = construir_prompt(verbo, prompts)
        self.assertIn("flat vector kids illustration", prompt)
        self.assertIn("a round-headed cartoon child running happily", prompt)
        self.assertEqual(neg, "text, watermark")

        with self.assertRaises(ValueError):
            construir_prompt(
                verbo,
                {"base": "[PEGAR AQUÍ EL PROMPT BASE DE ESTILO]", "personaje_base": "child"},
                permitir_placeholder=False,
            )

    def test_flujo_completo_generar_aprobar_versionar_y_rechazar(self):
        with tempfile.TemporaryDirectory() as tmp:
            base = Path(tmp)
            ruta_palabras = base / "palabras-imagenes.json"
            dir_web = base / "web"
            dir_publico = dir_web / "assets" / "imagenes" / "palabras"
            ruta_catalogo = dir_publico / "catalogo.json"
            dir_pending = base / "pending" / "imagenes"
            ruta_manifiesto = dir_pending / "manifiesto.json"

            ruta_palabras.write_text(
                json.dumps(
                    {
                        "version": "1.0.0",
                        "prompts": {
                            "base": "simple bright kids illustration, plain cream background",
                            "negative": "text, letters, watermark",
                            "personaje_base": "a simple cartoon child",
                        },
                        "palabras": [
                            {
                                "id": "pato",
                                "tipo": "sustantivo",
                                "es": "pato",
                                "en": "duck",
                                "pt": "pato",
                                "alt": {"es": "Ave amarilla", "en": "Yellow bird", "pt": "Ave amarela"},
                                "visual_hint": None,
                            },
                            {
                                "id": "correr",
                                "tipo": "verbo",
                                "es": "correr",
                                "en": "run",
                                "pt": "correr",
                                "alt": {"es": "Niño corriendo", "en": "Child running", "pt": "Criança correndo"},
                                "visual_hint": "running to the right",
                            },
                        ],
                    }
                ),
                encoding="utf-8",
            )

            conversor = None if Image is not None else conversor_webp_simulado
            bedrock = BedrockImagenFalso()
            res1 = ejecutar_generacion(
                ruta_palabras=ruta_palabras,
                ruta_catalogo=ruta_catalogo,
                dir_pending=dir_pending,
                dir_web=dir_web,
                ruta_manifiesto=ruta_manifiesto,
                bedrock_client=bedrock,
                conversor_webp=conversor,
            )
            self.assertEqual(res1["generadas"], ["pato", "correr"])
            self.assertEqual(len(bedrock.llamadas), 2)
            self.assertTrue((dir_pending / "pato.webp").exists())
            self.assertTrue((dir_pending / "revision.html").exists())

            if Image is not None:
                with Image.open(dir_pending / "pato.webp") as img:
                    self.assertEqual(img.format, "WEBP")
                    self.assertEqual(img.size, (512, 512))

            # Rechazar 'correr' lo quita de pending/
            rechazadas = rechazar_palabras(
                ["correr"],
                ruta_palabras=ruta_palabras,
                dir_pending=dir_pending,
                ruta_manifiesto=ruta_manifiesto,
            )
            self.assertEqual(rechazadas, ["correr"])
            self.assertFalse((dir_pending / "correr.webp").exists())

            # Aprobar 'pato' lo mueve a publico como v1 y actualiza catalogo.json
            aprobadas = aprobar_palabras(
                ["pato"],
                ruta_palabras=ruta_palabras,
                ruta_catalogo=ruta_catalogo,
                dir_pending=dir_pending,
                dir_publico=dir_publico,
                dir_web=dir_web,
                ruta_manifiesto=ruta_manifiesto,
            )
            self.assertEqual(len(aprobadas), 1)
            self.assertEqual(aprobadas[0]["version"], 1)
            self.assertTrue((dir_publico / "pato-v1.webp").exists())
            catalogo = leer_json(ruta_catalogo)
            self.assertEqual(catalogo["imagenes"]["pato"]["archivo"], "assets/imagenes/palabras/pato-v1.webp")

            # Re-ejecutar sin --regenerar saltea 'pato' y solo genera 'correr'
            res2 = ejecutar_generacion(
                ruta_palabras=ruta_palabras,
                ruta_catalogo=ruta_catalogo,
                dir_pending=dir_pending,
                dir_web=dir_web,
                ruta_manifiesto=ruta_manifiesto,
                bedrock_client=bedrock,
                conversor_webp=conversor,
            )
            self.assertEqual(res2["generadas"], ["correr"])

            # Regenerar 'pato' y aprobar crea v2 y borra v1 para evitar caché vieja de CloudFront
            ejecutar_generacion(
                ruta_palabras=ruta_palabras,
                ruta_catalogo=ruta_catalogo,
                dir_pending=dir_pending,
                dir_web=dir_web,
                ruta_manifiesto=ruta_manifiesto,
                filtro_ids={"pato"},
                regenerar=True,
                bedrock_client=bedrock,
                conversor_webp=conversor,
            )
            aprobadas_v2 = aprobar_palabras(
                ["pato"],
                ruta_palabras=ruta_palabras,
                ruta_catalogo=ruta_catalogo,
                dir_pending=dir_pending,
                dir_publico=dir_publico,
                dir_web=dir_web,
                ruta_manifiesto=ruta_manifiesto,
            )
            self.assertEqual(aprobadas_v2[0]["version"], 2)
            self.assertTrue((dir_publico / "pato-v2.webp").exists())
            self.assertFalse((dir_publico / "pato-v1.webp").exists())

            # Quitar 'pato' lo elimina del catálogo y borra el archivo público
            quitadas = quitar_palabras(["pato"], ruta_catalogo=ruta_catalogo, dir_web=dir_web)
            self.assertEqual(quitadas, ["pato"])
            self.assertFalse((dir_publico / "pato-v2.webp").exists())
            self.assertNotIn("pato", leer_json(ruta_catalogo)["imagenes"])


if __name__ == "__main__":
    unittest.main()
