import json
import sys
import unittest
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
if str(RAIZ) not in sys.path:
    sys.path.insert(0, str(RAIZ))

from backend.bedrock_palabras import extraer_items_desde_texto, generar_palabras
from backend.puntajes import guardar_puntaje, listar_puntajes


class TablaDynamoMemoria:
    def __init__(self):
        self.items = []

    def put_item(self, Item):
        self.items.append(dict(Item))

    def query(self, **kwargs):
        nivel_id = kwargs.get("nivelId")
        if nivel_id is None:
            return {"Items": list(self.items)}
        return {"Items": [i for i in self.items if i.get("nivelId") == nivel_id]}


class BedrockFalsoExito:
    def converse(self, **_kwargs):
        texto = json.dumps(
            [
                {"etiqueta": "Puente", "simbolo": "🌉", "aprendizaje": "Un puente une dos caminos."},
                {"etiqueta": "Río", "simbolo": "🏞️", "aprendizaje": "El río lleva agua dulce."},
                {"etiqueta": "Barco", "simbolo": "⛵", "aprendizaje": "Un barco navega por el agua."},
            ]
        )
        return {"output": {"message": {"content": [{"text": texto}]}}}


class BedrockFalsoError:
    def converse(self, **_kwargs):
        raise RuntimeError("Bedrock no disponible")


class TestBackendAWS(unittest.TestCase):
    def test_guardar_y_listar_puntajes_dynamodb(self):
        tabla = TablaDynamoMemoria()

        res1 = guardar_puntaje(
            {"body": json.dumps({"apodo": "Mati", "puntaje": 4, "totalRondas": 6, "nivelId": "colores"})},
            tabla=tabla,
        )
        self.assertEqual(res1["statusCode"], 201)

        res2 = guardar_puntaje(
            {"body": json.dumps({"apodo": "Camila", "puntaje": 6, "totalRondas": 6, "nivelId": "colores"})},
            tabla=tabla,
        )
        self.assertEqual(res2["statusCode"], 201)

        lista = listar_puntajes(
            {"queryStringParameters": {"nivel": "colores", "limite": "10"}},
            tabla=tabla,
        )
        self.assertEqual(lista["statusCode"], 200)
        body = json.loads(lista["body"])
        self.assertEqual(len(body["ranking"]), 2)
        self.assertEqual(body["ranking"][0]["apodo"], "Camila")

    def test_rechaza_apodo_vacio(self):
        tabla = TablaDynamoMemoria()
        res = guardar_puntaje({"body": json.dumps({"apodo": "   ", "puntaje": 3})}, tabla=tabla)
        self.assertEqual(res["statusCode"], 400)

    def test_bedrock_genera_palabras_y_hace_respaldo_si_falla(self):
        ok = generar_palabras({"body": json.dumps({"cantidad": 3})}, bedrock_client=BedrockFalsoExito())
        self.assertEqual(ok["statusCode"], 200)
        body_ok = json.loads(ok["body"])
        self.assertEqual(body_ok["origen"], "bedrock")
        self.assertEqual(len(body_ok["items"]), 3)

        respaldo = generar_palabras({"body": json.dumps({"cantidad": 4})}, bedrock_client=BedrockFalsoError())
        self.assertEqual(respaldo["statusCode"], 200)
        body_respaldo = json.loads(respaldo["body"])
        self.assertEqual(body_respaldo["origen"], "lista_fija_respaldo")
        self.assertEqual(len(body_respaldo["items"]), 4)
        self.assertEqual(body_respaldo["idioma"], "es")

    def test_bedrock_curacion_filtra_textos_extensos(self):
        texto = json.dumps([
            {"etiqueta": "Sol", "simbolo": "☀️", "aprendizaje": "El sol brinda luz."},
            {
                "etiqueta": "PalabraDemasiadoLargaParaUnaTarjetaDelJuego",
                "simbolo": "⚠️",
                "aprendizaje": "Esta explicación es segura.",
            },
            {
                "etiqueta": "Río",
                "simbolo": "🌊",
                "aprendizaje": "Este aprendizaje contiene más de dieciocho palabras y debería filtrarse porque una explicación muy larga dificulta la lectura y el uso accesible del juego.",
            },
            {"etiqueta": "Luna", "simbolo": "🌙", "aprendizaje": "La luna ilumina la noche."},
        ])

        items = extraer_items_desde_texto(texto)
        self.assertEqual(len(items), 2)

    def test_bedrock_respalda_en_el_idioma_solicitado(self):
        ingles = generar_palabras(
            {"body": json.dumps({"cantidad": 4, "idioma": "en"})},
            bedrock_client=BedrockFalsoError(),
        )
        body_ingles = json.loads(ingles["body"])
        self.assertEqual(body_ingles["idioma"], "en")
        self.assertEqual(body_ingles["items"][0]["etiqueta"], "Tree")


if __name__ == "__main__":
    unittest.main()
