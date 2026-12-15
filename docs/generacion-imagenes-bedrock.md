# Generación de Imágenes con AWS Bedrock

## Idea general

Las imágenes del juego se generan **una sola vez** usando AWS Bedrock, se almacenan en S3 y se sirven al juego de forma estática a través de CloudFront. **Bedrock nunca se invoca mientras alguien está jugando.**

* **Aplica a:** Vocabulario, completar palabra y cómo se escribe.
* **No aplica a:** Colores, letras y números (se resuelven con muestras de color y tipografía en la UI).
* **Multi-idioma:** Una misma imagen sirve para español, inglés y portugués. Lo que cambia por idioma es la palabra y el texto alternativo, no la imagen.
* **Tipos de palabra:** el sistema soporta sustantivos concretos, verbos (ej. "correr"), adjetivos y conceptos. Cada tipo se dibuja de forma distinta (ver [Tipos de palabra](#tipos-de-palabra)).

---

## Flujo paso a paso

1. **Mantener la lista de palabras (`data/palabras-imagenes.json`)**
   * Un único archivo fuente con todas las palabras ilustrables, sus traducciones (`es`, `en`, `pt`), su `tipo` (`sustantivo`, `verbo`, `adjetivo`, `concepto`), su `alt` en los tres idiomas y, cuando hace falta, un `visual_hint` (ver [Estructura de cada palabra](#estructura-de-cada-palabra)).
   * Los niveles en `data/niveles.json` (`vocabulario`, `completar-palabra`, `como-se-escribe`) referencian cada palabra mediante `imagenId`.

2. **Definir un estilo común**
   * Usar un prompt base fijo + *negative prompt* en `data/palabras-imagenes.json` para que todas las imágenes mantengan coherencia visual (ver [Prompt de generación](#prompt-de-generación)).

3. **Generar solo lo que falta (`scripts/generar_imagenes.py`)**
   * El script recorre `data/palabras-imagenes.json` y verifica qué palabras ya tienen imagen aprobada en `web/assets/imagenes/palabras/catalogo.json` o esperando revisión en `pending/imagenes/`.
   * Si la palabra ya tiene imagen aprobada, **se saltea** (no se vuelve a generar ni se vuelve a cobrar).
   * Si falta (o se pide `--regenerar <id>`), valida que tenga `alt` en los tres idiomas y `visual_hint` cuando corresponda, llama a Bedrock, optimiza la imagen a **WebP 512×512**, la guarda en `pending/imagenes/<id>.webp` y arma `pending/imagenes/revision.html` para revisarla visualmente.

4. **Revisión y aprobación (`pending/imagenes/` → `web/assets/imagenes/palabras/`)**
   * Las imágenes nuevas **no salen directo al juego**.
   * Un humano revisa las imágenes en `pending/imagenes/` (abriendo `revision.html`) con la [lista de criterios de revisión](#criterios-de-revisión).
   * Al aprobar con `scripts/aprobar_imagenes.py`, la imagen pasa a `web/assets/imagenes/palabras/<id>-v<N>.webp` con versión incrementada y se actualiza `web/assets/imagenes/palabras/catalogo.json`.

5. **Consumo desde la app**
   * La app lee `assets/imagenes/palabras/catalogo.json` y muestra la imagen aprobada desde CloudFront. Si una palabra todavía no tiene imagen aprobada, hace fallback al SVG/emoji del nivel sin romper la UI.
   * Si una imagen sale mala: se rechaza en `pending/` o se ejecuta `scripts/generar_imagenes.py --regenerar <id>`, se aprueba la nueva y se incrementa su versión en el catálogo.

---

## Tipos de palabra

No todas las palabras se dibujan igual. El campo `tipo` decide cómo se arma el prompt.

| Tipo | Ejemplos | Qué se dibuja | `visual_hint` |
|---|---|---|---|
| **Sustantivo concreto** | pato, manzana, casa | El objeto o animal solo, centrado, fondo liso | Opcional (solo si la palabra es ambigua, ej. "banco", "gato" vs. "gata") |
| **Verbo** | correr, saltar, comer, dormir | Un personaje simple (niño/a o animal) realizando la acción, con el cuerpo claramente en movimiento o en la postura de la acción | **Obligatorio**: describe la escena exacta |
| **Adjetivo** | grande, feliz, frío | Una escena de contraste o una cara/objeto que muestre claramente la cualidad | **Obligatorio** |
| **Concepto abstracto** | amistad, miedo | Una escena simple que lo represente | **Obligatorio**; considerar si conviene incluirlo (son los más difíciles de dibujar sin ambigüedad) |

**Reglas para verbos:**

* Dibujar siempre a **un solo personaje** haciendo la acción, sin fondo complejo, para que la acción sea lo único que se lee.
* Evitar verbos difíciles de distinguir entre sí en una imagen (ej. "caminar" vs. "pasear", "hablar" vs. "gritar"). Si se incluyen ambos, el `visual_hint` debe marcar la diferencia (ej. "boca muy abierta y manos junto a la boca").
* Usar el infinitivo como palabra del juego ("correr"), pero la imagen muestra a alguien corriendo.
* Preferir verbos con acción **visible y de cuerpo entero** (correr, saltar, nadar, comer). Evitar verbos mentales (pensar, recordar) salvo con un `visual_hint` muy claro.

**Si no se puede dibujar sin ambigüedad:** mejor no incluir la palabra que mostrar una imagen que confunda al chico.

---

## Estructura de cada palabra

Ejemplo de entradas en el archivo fuente (`data/palabras-imagenes.json`):

```json
{
  "version": "1.0.0",
  "prompts": {
    "base": "Flat vector illustration for a children's educational game, bold black outline of uniform thickness, solid flat colors with no gradients, simple rounded shapes, minimal details, cute and friendly, single centered subject, plain white background, sticker style, high contrast",
    "negative": "text, letters, numbers, words, watermark, signature, gradients, shadows, 3d render, photorealistic, realistic textures, blurry, sketchy lines, complex background, multiple subjects, cropped, scary, dark",
    "personaje_base": "a simple cartoon child with a round head, dot eyes, small smile, plain colored clothes"
  },
  "palabras": [
    {
      "id": "pato",
      "tipo": "sustantivo",
      "es": "pato",
      "en": "duck",
      "pt": "pato",
      "alt": {
        "es": "Ave amarilla con pico ancho nadando en el agua",
        "en": "Yellow bird with a wide beak swimming in water",
        "pt": "Ave amarela com bico largo nadando na água"
      },
      "visual_hint": null
    },
    {
      "id": "correr",
      "tipo": "verbo",
      "es": "correr",
      "en": "run",
      "pt": "correr",
      "alt": {
        "es": "Un niño corriendo hacia adelante",
        "en": "A child running forward",
        "pt": "Uma criança correndo para a frente"
      },
      "visual_hint": "a happy child running to the right, mid-stride, one foot off the ground, arms swinging"
    }
  ]
}
```

* **`id`**: identificador único y estable. Es el que se usa para el nombre del archivo, para `imagenId` en `data/niveles.json` y para saber si la imagen ya existe.
* **`tipo`**: `sustantivo`, `verbo`, `adjetivo` o `concepto`.
* **`alt`**: texto alternativo en los tres idiomas, para lectores de pantalla (la app es de accesibilidad, así que **todas** las imágenes deben tenerlo).
* **`visual_hint`**: descripción en inglés de la escena exacta (los modelos de imagen responden mejor en inglés). Obligatorio para verbos, adjetivos y conceptos.

---

## Puntos clave para evitar problemas

* **Caché de CloudFront al reemplazar imágenes:**
  Nunca sobrescribas una imagen con el mismo nombre de archivo, porque CloudFront puede seguir sirviendo la versión anterior hasta que expire el TTL. Usá nombres versionados (`<id>-v1.webp`, `<id>-v2.webp`) y actualizá la ruta en `catalogo.json`, o invalidá `catalogo.json` en CloudFront al aprobar.

* **Fallback mientras una palabra está en `pending/imagenes/`:**
  El catálogo público (`web/assets/imagenes/palabras/catalogo.json`) solo apunta a imágenes ya aprobadas. Si agregás palabras nuevas al archivo fuente antes de aprobar sus imágenes, la app hace fallback automático al SVG existente o al emoji (`simbolo`) para no romper la UI.

* **Cero texto dentro de la imagen:**
  La imagen nunca debe contener letras, palabras ni números. Además de molestar visualmente, puede regalar la respuesta en juegos de ortografía o de completar palabra. Va en el negative prompt y se verifica en la revisión manual.

* **Texto alternativo en todos los idiomas:**
  Sin `alt` en `es`, `en` y `pt` no se aprueba la imagen. Debe describir lo que se ve sin nombrar la palabra del juego cuando eso regale la respuesta (ej. "Ave amarilla con pico ancho nadando" en vez de "Un pato").

* **Palabras ambiguas o abstractas:**
  Para sustantivos concretos ("pato", "manzana") alcanza con pasar la palabra. Para verbos, adjetivos o conceptos ("correr", "grande", "feliz"), usá el campo `visual_hint` para describir la escena exacta que debe dibujar Bedrock.

* **Consistencia visual y peso:**
  Fijá siempre la misma resolución y relación de aspecto en las llamadas a Bedrock (`512×512`), usá *negative prompts* explícitos (sin texto, sin marcas de agua, sin fotorrealismo) y convertí las salidas a **WebP** antes de subirlas a S3 para que carguen rápido en móviles.

* **Personajes consistentes (verbos):**
  Para que los verbos no parezcan de otro juego, usar siempre el mismo tipo de personaje descrito en `prompts.personaje_base` (ej. "a simple cartoon child with a round head"). Aceptar que la IA no va a dibujar exactamente el mismo niño cada vez; lo importante es que el estilo sea coherente.

* **Acceso al modelo y región:**
  Antes de correr el script hay que habilitar el modelo de imágenes en la región de AWS elegida (Bedrock → Model access). Verificar también que la región soporte el modelo y que el rol que ejecuta el script tenga permiso para invocarlo (`bedrock:InvokeModel`) y escribir en S3.

* **Qué hacer con la generación de palabras actual (`POST /palabras`):**
  En la UI se elimina el reemplazo en memoria de `vocabulario` desde `POST /palabras` para que el catálogo de palabras e imágenes sea único y revisado. El endpoint `backend/bedrock_palabras.py` queda desacoplado de la pantalla principal (puede mantenerse como herramienta opcional de sugerencias fuera del catálogo en vivo).

* **Cuándo ejecutar la generación:**
  Dado que hay una revisión manual en `pending/imagenes/`, se ejecuta `scripts/generar_imagenes.py` **antes** del deploy, se revisa en `pending/imagenes/revision.html`, se aprueba con `scripts/aprobar_imagenes.py`, y recién entonces se compila y despliega `dist/` a S3/CloudFront.

* **Regenerar una imagen puntual:**
  Correr `python3 scripts/generar_imagenes.py --regenerar <id>` y luego aprobar la nueva versión con `python3 scripts/aprobar_imagenes.py --id <id>`. Se crea `<id>-v<N+1>.webp` y se elimina la versión anterior.

---

## Criterios de revisión

Antes de aprobar una imagen, verificar:

* [ ] No contiene texto, letras, números ni marcas de agua.
* [ ] Se entiende de un vistazo, también en pantalla chica de celular.
* [ ] Una sola cosa o un solo personaje como protagonista; fondo liso o simple.
* [ ] Anatomía correcta (manos, patas, ojos, cantidad de miembros).
* [ ] Verbos: la acción se reconoce y no se confunde con otro verbo de la lista.
* [ ] No puede interpretarse como otra palabra del mismo juego (ej. "gato" que parece "tigre").
* [ ] Apta para chicos: sin elementos violentos, inquietantes ni inapropiados.
* [ ] Estilo coherente con el resto de las imágenes aprobadas.
* [ ] Tiene `alt` en español, inglés y portugués.

---

## Prompt de generación

Estos son los prompts configurados en `data/palabras-imagenes.json` para mantener coherencia visual en todo el juego:

### Prompt base (estilo común)
```text
Flat vector illustration for a children's educational game, bold black outline of uniform thickness, solid flat colors with no gradients, simple rounded shapes, minimal details, cute and friendly, single centered subject, plain white background, sticker style, high contrast
```

### Personaje base (para verbos)
```text
a simple cartoon child with a round head, dot eyes, small smile, plain colored clothes
```

### Negative prompt
```text
text, letters, numbers, words, watermark, signature, gradients, shadows, 3d render, photorealistic, realistic textures, blurry, sketchy lines, complex background, multiple subjects, cropped, scary, dark
```

### Cómo armar el prompt por palabra

La plantilla depende del `tipo`:

```text
Sustantivo:  "{prompt_base}, {visual_hint || palabra_en_ingles}"

Verbo:       "{prompt_base}, {personaje_base} {visual_hint}, full body,
              action clearly visible, plain background"

Adjetivo:    "{prompt_base}, {visual_hint}, the quality clearly visible,
              plain background"

Concepto:    "{prompt_base}, {visual_hint}, simple scene, one main subject"
```

* `{palabra_en_ingles}` sale del campo `en` de `data/palabras-imagenes.json`.
* `{personaje_base}` es una descripción fija del personaje que hace las acciones (se define junto con el estilo).
* Si un `visual_hint` falta en un verbo, adjetivo o concepto, `scripts/generar_imagenes.py` **falla con un aviso** en vez de generar una imagen a ciegas.

### Prompts preparados para elementos pendientes

Los prompts completos de Gato y de los elementos nuevos que todavía no tienen
imagen aprobada están reunidos en
[prompts-imagenes-nuevas.md](prompts-imagenes-nuevas.md). Cada entrada usa el
prompt base, el negative prompt y el `en` del registro correspondiente.

---

## Comandos rápidos

```bash
# 1. Simular qué imágenes faltan y ver los prompts armados (sin llamar a AWS)
python3 scripts/generar_imagenes.py --dry-run

# 2. Generar en pending/imagenes/ solo las palabras que faltan
python3 scripts/generar_imagenes.py

# 3. Regenerar una palabra puntual que salió mal
python3 scripts/generar_imagenes.py --regenerar pato

# 4. Aprobar una o varias palabras (mueve a web/assets/imagenes/palabras/ y versiona catalogo.json)
python3 scripts/aprobar_imagenes.py --id pato casa
# o aprobar todas las pendientes:
python3 scripts/aprobar_imagenes.py --todas

# 5. Rechazar una imagen pendiente para volver a generarla luego
python3 scripts/aprobar_imagenes.py --rechazar pato
```
