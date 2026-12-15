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
                {
                    "etiqueta": "Bridge",
                    "etiqueta_espanol": "Puente",
                    "simbolo": "🌉",
                    "aprendizaje": "A bridge connects two roads.",
                    "aprendizaje_espanol": "Un puente une dos caminos.",
                },
                {
                    "etiqueta": "River",
                    "etiqueta_espanol": "Río",
                    "simbolo": "🏞️",
                    "aprendizaje": "A river carries fresh water.",
                    "aprendizaje_espanol": "El río lleva agua dulce.",
                },
                {
                    "etiqueta": "Boat",
                    "etiqueta_espanol": "Barco",
                    "simbolo": "⛵",
                    "aprendizaje": "A boat travels on water.",
                    "aprendizaje_espanol": "Un barco navega por el agua.",
                },
            ]
        )
        return {"output": {"message": {"content": [{"text": texto}]}}}


class BedrockFalsoError:
    def converse(self, **_kwargs):
        raise RuntimeError("Bedrock no disponible")


class BedrockFalsoSinTraduccion:
    def converse(self, **_kwargs):
        texto = json.dumps([
            {"etiqueta": "Book", "simbolo": "📖", "aprendizaje": "A book has stories."},
            {"etiqueta": "Chair", "simbolo": "🪑", "aprendizaje": "A chair is for sitting."},
        ])
        return {"output": {"message": {"content": [{"text": texto}]}}}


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
        self.assertEqual(body_ok["items"][0]["etiqueta_espanol"], "Puente")

        respaldo = generar_palabras({"body": json.dumps({"cantidad": 4})}, bedrock_client=BedrockFalsoError())
        self.assertEqual(respaldo["statusCode"], 200)
        body_respaldo = json.loads(respaldo["body"])
        self.assertEqual(body_respaldo["origen"], "lista_fija_respaldo")
        self.assertEqual(len(body_respaldo["items"]), 4)
        self.assertEqual(body_respaldo["idioma"], "es")

    def test_bedrock_curacion_filtra_textos_extensos(self):
        texto = json.dumps([
            {
                "etiqueta": "Sun",
                "etiqueta_espanol": "Sol",
                "simbolo": "☀️",
                "aprendizaje": "The sun gives light.",
                "aprendizaje_espanol": "El sol brinda luz.",
            },
            {
                "etiqueta": "PalabraDemasiadoLargaParaUnaTarjetaDelJuego",
                "etiqueta_espanol": "Palabra",
                "simbolo": "⚠️",
                "aprendizaje": "This explanation is safe.",
                "aprendizaje_espanol": "Esta explicación es segura.",
            },
            {
                "etiqueta": "River",
                "etiqueta_espanol": "Río",
                "simbolo": "🌊",
                "aprendizaje": "This learning text contains more than eighteen words and should be filtered because a very long explanation makes the game difficult to use.",
                "aprendizaje_espanol": "Este aprendizaje contiene más de dieciocho palabras y debería filtrarse porque una explicación muy larga dificulta la lectura y el uso accesible del juego.",
            },
            {
                "etiqueta": "Sunshine",
                "etiqueta_espanol": "Sol",
                "simbolo": "🌞",
                "aprendizaje": "Sunshine is bright.",
                "aprendizaje_espanol": "El sol brilla.",
            },
            {
                "etiqueta": "Moon",
                "etiqueta_espanol": "Luna",
                "simbolo": "🌙",
                "aprendizaje": "The moon lights the night.",
                "aprendizaje_espanol": "La luna ilumina la noche.",
            },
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

        portugues = generar_palabras(
            {"body": json.dumps({"cantidad": 4, "idioma": "pt"})},
            bedrock_client=BedrockFalsoError(),
        )
        body_portugues = json.loads(portugues["body"])
        self.assertEqual(body_portugues["idioma"], "pt")
        self.assertEqual(body_portugues["items"][0]["etiqueta"], "Árvore")
        self.assertEqual(body_portugues["items"][0]["etiqueta_espanol"], "Árbol")

    def test_bedrock_usa_respaldo_si_faltan_traducciones_espanolas(self):
        respuesta = generar_palabras(
            {"body": json.dumps({"cantidad": 4, "idioma": "en"})},
            bedrock_client=BedrockFalsoSinTraduccion(),
        )
        body = json.loads(respuesta["body"])
        self.assertEqual(body["origen"], "lista_fija_respaldo")
        self.assertEqual(body["items"][0]["etiqueta_espanol"], "Árbol")


if __name__ == "__main__":
    unittest.main()
