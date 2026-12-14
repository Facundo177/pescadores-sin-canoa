# Auditoría de juegos y variedad

## Alcance y reglas comunes

La app activa carga la interfaz React desde [web/index.html](../web/index.html) y [web/src/main.jsx](../web/src/main.jsx). El catálogo fijo está en [data/niveles.json](../data/niveles.json), dentro de `niveles[]`, con los elementos jugables en cada `nivel.items[]`. [web/js/niveles.js](../web/js/niveles.js) valida el catálogo y aplica `traducciones.en.etiqueta` o `traducciones.pt.etiqueta` a `etiquetaObjetivo`; si no encuentra traducción, conserva `etiqueta` en español.

La lógica activa de partidas está en [web/js/juego.js](../web/js/juego.js):

- `crearPartida` copia y mezcla todos los elementos con Fisher–Yates (`mezclarLista`, cuyo generador por defecto es `Math.random`) y crea una ronda por elemento.
- `nivel.items.length` es el número de rondas. No hay `slice` que recorte los objetivos ni filtros por dificultad.
- Cada ronda normal ofrece cuatro opciones; el modo cognitivo puede reducirlas a tres, pero no reduce los objetivos ni las rondas.
- Los objetivos no se repiten dentro de una partida. No hay historial que evite repetirlos entre partidas.
- `Math.random` no usa una semilla fija en la app. Las pruebas sí pueden inyectar un generador determinista.
- Los rótulos `completo`/`base` describen el estado del nivel, no filtran los elementos al iniciar una partida.

Los conteos siguientes se calcularon sobre el catálogo y sus traducciones actuales. Todos los elementos fijos tienen una etiqueta única en español, inglés y portugués.

## 1. Colores (`tipoObjetivo: color`)

1. **Funcionamiento:** se muestra una consigna y el usuario elige el color correcto entre opciones visuales. Se acierta cuando selecciona el elemento objetivo; una opción distinta cuenta como error y permite volver a intentar.
2. **Fuente:** [data/niveles.json](../data/niveles.json), `niveles[id="colores"].items`; traducciones en el campo `traducciones`.
3. **Cantidad por idioma:** español 6, inglés 6, portugués 6; no hay etiquetas duplicadas. Los elementos son rojo/Red/Vermelho, azul/Blue/Azul, amarillo/Yellow/Amarelo, verde/Green/Verde, naranja/Orange/Laranja y violeta/Purple/Roxo.
4. **Rondas:** 6 por partida, una por cada color, en orden aleatorio. Cada ronda muestra 4 opciones elegidas del conjunto; los colores usados como distractores pueden repetirse en otras rondas. No se repiten objetivos en la misma partida; sí pueden repetirse entre partidas.
5. **Variedad:** no encontré un error de selección aleatoria ni un filtro que reduzca los objetivos. El límite real es que el catálogo contiene 6 colores, no 12; además, no hay rotación anti-repetición entre partidas.

## 2. Vocabulario básico (`tipoObjetivo: palabra`)

1. **Funcionamiento:** el usuario elige la palabra asociada con el objetivo visual o pictográfico. La selección correcta completa la ronda; una incorrecta suma un error y permite otro intento.
2. **Fuente:** lista fija en [data/niveles.json](../data/niveles.json), `niveles[id="vocabulario"].items`. Opcionalmente, el botón de generación reemplaza esa lista con elementos de `POST /palabras`, solicitado desde [web/js/api.js](../web/js/api.js) y atendido por [backend/bedrock_palabras.py](../backend/bedrock_palabras.py).
3. **Cantidad por idioma:** lista fija: español 4, inglés 4, portugués 4. El respaldo fijo del backend también tiene 4 por idioma. La interfaz solicita 4 elementos a Bedrock; la validación del backend puede dejar entre 2 y 4. El número exacto de una respuesta real de Bedrock no se puede confirmar sin consultar esa respuesta.
4. **Rondas:** lista fija o respaldo: 4 rondas. Si Bedrock devuelve entre 2 y 4 elementos, la partida tendrá esa misma cantidad. Los objetivos se mezclan y se usan una vez cada uno en la partida; no hay historial entre partidas.
5. **Variedad:** la lista fija es pequeña. La generación reemplaza los cuatro elementos en memoria, no los suma a la lista. Si se cambia el idioma, [web/src/App.jsx](../web/src/App.jsx) vuelve a localizar `catalogoOriginal`, por lo que las palabras generadas se pierden. El backend elimina duplicados dentro de una respuesta, pero no compara palabras con solicitudes anteriores. Además, el respaldo portugués etiqueta `Árvore` como `etiqueta_espanol`; es un dato de traducción incorrecto.

## 3. Letras (`tipoObjetivo: letra`)

1. **Funcionamiento:** el usuario elige la letra indicada; solo la opción con el mismo `id` que el objetivo es correcta. Las demás opciones cuentan como error y se puede reintentar.
2. **Fuente:** [data/niveles.json](../data/niveles.json), `niveles[id="letras"].items`.
3. **Cantidad por idioma:** español 4, inglés 4, portugués 4. En los tres idiomas son las mismas letras: A, E, M y S.
4. **Rondas:** 4 por partida, una por letra, en orden aleatorio. Hay 4 opciones normales y hasta 3 en modo cognitivo. No se repite objetivo dentro de la partida; puede repetirse en la siguiente.
5. **Variedad:** no encontré un filtro ni un fallo de aleatoriedad. El conjunto fijo solo tiene cuatro letras y no se mantiene historial entre partidas.

## 4. Números (`tipoObjetivo: numero`)

1. **Funcionamiento:** el usuario elige la palabra del número solicitado. Se acierta al seleccionar el objetivo y se permite reintentar tras una opción incorrecta.
2. **Fuente:** [data/niveles.json](../data/niveles.json), `niveles[id="numeros"].items`.
3. **Cantidad por idioma:** español 6, inglés 6, portugués 6; todas las etiquetas están traducidas y son únicas.
4. **Rondas:** 6 por partida, una por número, mezcladas al comenzar. Hay 4 opciones normales o hasta 3 en modo cognitivo. Los objetivos no se repiten en una partida; sí entre partidas.
5. **Variedad:** no encontré recorte ni filtro del conjunto objetivo. La repetición entre partidas es posible porque cada partida vuelve a mezclar el mismo catálogo y no consulta historial.

## 5. Completar palabra (`tipoObjetivo: completar`)

1. **Funcionamiento:** aparece una palabra incompleta y se elige la letra faltante, avanzando por sus huecos. Cada letra correcta avanza al siguiente hueco; una incorrecta cuenta como error y se puede elegir otra. La ronda termina al completar todos los huecos.
2. **Fuente:** palabras y traducciones en [data/niveles.json](../data/niveles.json), `niveles[id="completar-palabra"].items`. Los distractores de letras salen de `POOL_LETRAS_DISTRACTORAS`, en [web/js/juego.js](../web/js/juego.js).
3. **Cantidad por idioma:** español 6, inglés 6, portugués 6; no hay etiquetas duplicadas.
4. **Rondas:** 6 por partida, una por palabra, en orden aleatorio. Cada palabra tiene uno o más pasos de letra: modo cognitivo usa un hueco; normalmente se eligen 2 huecos en palabras de hasta 4 letras y 2 o 3 en palabras más largas. Si hay más letras que huecos, no se elige la primera posición. La cantidad de opciones es 4 o hasta 3 en modo cognitivo. Cada objetivo aparece una vez en la partida, pero puede volver en otra. Las letras con diacríticos se normalizan a su letra base al comparar la respuesta.
5. **Variedad:** no hay un filtro que quite palabras. Los distractores de letras no reducen el conjunto de palabras objetivo. La lista tiene 6 palabras y no hay historial entre partidas.

## 6. ¿Cómo se escribe? (`tipoObjetivo: ortografia`)

1. **Funcionamiento:** se observa el objetivo y se elige su escritura correcta entre la forma válida y errores ortográficos preparados. La forma correcta completa la ronda; las otras cuentan como error y permiten reintentar.
2. **Fuente:** elementos y errores por idioma en [data/niveles.json](../data/niveles.json), `niveles[id="como-se-escribe"].items`, especialmente `erroresOrtograficos` y `traducciones`.
3. **Cantidad por idioma:** español 6, inglés 6, portugués 6 objetivos. Cada uno tiene tres errores preparados por idioma.
4. **Rondas:** 6 por partida, una por objetivo, en orden aleatorio. Normalmente hay 4 opciones: la correcta y tres errores. El modo cognitivo reduce las opciones a 3: la correcta y dos errores elegidos al azar. No se repiten objetivos dentro de la partida; sí pueden repetirse entre partidas.
5. **Variedad:** no encontré filtros del pool ni repetición de objetivos dentro de la partida. Se usa siempre el mismo conjunto de seis objetivos y no se guarda historial entre partidas; los errores son distractores, no elementos adicionales del catálogo.

## Caso específico: colores

En el archivo actual hay **6 colores**, no 12, y sus etiquetas son únicas en los tres idiomas. Los seis se usan como objetivo durante una partida completa: `crearPartida` mezcla la lista y crea exactamente una ronda por cada `item`. Lo que se ve limitado a cuatro son las **opciones de cada ronda**, no la cantidad total de colores usados.

No encontré un índice fijo, semilla de producción, filtro por dificultad, duplicados ni recorte de objetivos. El modo cognitivo reduce las opciones por ronda, no los colores. Es posible ver distractores repetidos entre rondas y que una partida nueva presente un orden parecido, porque el pool es pequeño y no existe una lista de elementos usados recientemente.

## Tabla resumen

“Sí” indica una limitación de variedad o una inconsistencia de datos, no un fallo del mezclador dentro de una partida.

| Juego | Fuente de datos | Cantidad por idioma | Cómo elige la ronda | Problema detectado |
|---|---|---:|---|---|
| Colores | `data/niveles.json` → `niveles[colores].items` | ES 6 · EN 6 · PT 6 | Baraja los 6 objetivos; uno por ronda | Sí: pool de 6 y sin anti-repetición entre partidas |
| Vocabulario básico | JSON fijo; opcionalmente API Gateway/Lambda/Bedrock | Fijo/respaldo: ES 4 · EN 4 · PT 4; Bedrock: 2–4 validables | Baraja cada elemento recibido | Sí: pool fijo pequeño; el conjunto generado reemplaza y se pierde al cambiar idioma |
| Letras | `data/niveles.json` → `niveles[letras].items` | ES 4 · EN 4 · PT 4 | Baraja los 4 objetivos | Sí: pool fijo pequeño y sin anti-repetición entre partidas |
| Números | `data/niveles.json` → `niveles[numeros].items` | ES 6 · EN 6 · PT 6 | Baraja los 6 objetivos | Sí: se puede repetir entre partidas |
| Completar palabra | `data/niveles.json` → `niveles[completar-palabra].items` | ES 6 · EN 6 · PT 6 | Baraja las 6 palabras; letras faltantes se sortean por palabra | Sí: se puede repetir entre partidas |
| ¿Cómo se escribe? | `data/niveles.json` → `niveles[como-se-escribe].items` | ES 6 · EN 6 · PT 6 | Baraja los 6 objetivos; sortea distractores ortográficos | Sí: se puede repetir entre partidas |

## Problemas y sugerencias, por prioridad

1. **P1 — Colores: hay 6 elementos, no 12.** Si se esperan 12, agregar seis elementos con etiquetas traducidas en `traducciones.en` y `traducciones.pt`.
2. **P2 — No hay anti-repetición entre partidas.** Si se busca evitar repeticiones consecutivas, conservar un historial reciente de IDs por juego e idioma y usarlo al crear la siguiente partida.
3. **P2 — Vocabulario generado no persiste al cambiar idioma.** Guardar los conjuntos generados por idioma junto con `catalogoOriginal`, en vez de reemplazarlos solo en el catálogo visible.
4. **P2 — Etiqueta española incorrecta en el respaldo portugués de vocabulario.** Corregir `etiqueta_espanol` de `Árvore` a `Árbol` en `PALABRAS_RESPALDO_POR_IDIOMA`.
5. **P3 — Pools pequeños en vocabulario y letras.** Ampliar sus elementos traducidos si se necesita mayor variedad; la mezcla ya aleatoriza correctamente el orden.

**Límite de verificación:** los elementos estáticos y los respaldos se contaron desde el código. No se consultó una instancia desplegada de API Gateway/Bedrock, por lo que no se puede afirmar qué palabras concretas devolvería Bedrock en una solicitud real.
