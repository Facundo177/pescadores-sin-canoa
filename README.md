# Reflejos Accesibles

> Un juego de vocabulario donde gana quien sabe la respuesta, no quien mueve la mano más rápido.

## La idea

**Reflejos Accesibles** es un juego web educativo con 6 niveles jugables. En la pantalla aparecen consignas, colores, números, letras, palabras incompletas o imágenes para aprender vocabulario y ortografía con apoyo visual y sonoro. La interfaz está en español de forma predeterminada, mientras que el contenido de aprendizaje puede seleccionarse en español, inglés o portugués. Cada partida suma puntaje y puede entrar en una tabla de líderes.

A diferencia de un juego de reflejos tradicional, el tiempo se puede ajustar o desactivar y se puede jugar con mouse, pantalla táctil, teclado o un solo botón. Así, cada persona juega a su ritmo y lo que cuenta es lo que aprendió.

Está pensado para chicos de 6 a 10 años con dificultades motrices y se publica en la web con servicios de AWS.

### Frontend y navegador
- **React** con **Vite**, **CSS** y **JavaScript modular** (`web/src/` para la interfaz en componentes y `web/js/` para la lógica del juego, API y accesibilidad).
- **CSS con variables** para alto contraste y letra grande.
- **Sistema visual "Crema & Coral"** documentado en [`DESIGN.md`](DESIGN.md): landing tipo póster, tipografías auto-alojadas **Anton** + **Inter** (`@fontsource`) y mascota 3D en `web/assets/imagenes/`. El plan de aplicación está en [`PLAN.md`](PLAN.md) y la skill `.agents/skills/diseno-crema-coral/` guía a los agentes para respetar el diseño en nuevos componentes.
- **ARIA y navegación por teclado** para lector de pantalla y uso sin mouse.
- **Web Speech API** como respaldo de lectura por voz cuando no hay MP3 de Polly disponible.
- **Vibration API** (`web/js/haptica.js`) para retroalimentación háptica en celulares en modalidad de baja visión.

### Editar datos del equipo (footer)
Los nombres, usuarios y textos del pie de página se leen de [`data/equipo.json`](data/equipo.json). Editá ese archivo (`integrantes[].nombre`, `usuario` y opcionalmente `enlace` para convertir el usuario en link) y Vite lo recarga en desarrollo; en producción basta con `npm run build`.

## 1. Preguntas clave

### ¿Quién es el usuario objetivo?

Chicos de 6 a 10 años con dificultades motrices, que no pueden usar bien el mouse o la pantalla táctil, o necesitan más tiempo para responder.

### ¿Qué barrera de accesibilidad resolvemos?

Los juegos de reflejos suelen exigir rapidez y precisión, así que quien se mueve distinto pierde aunque sepa la respuesta. La propuesta es tiempo ajustable (o sin límite), objetivos grandes, juego completo con teclado y un modo de un solo botón que recorre las opciones.

### ¿Qué aprendizaje concreto obtiene la persona?

Aprender vocabulario asociándolo con imágenes y sonidos. Como sección inicial, el juego incluye 12 palabras básicas divididas en colores y números.

Antes de empezar, la persona podrá elegir el idioma del contenido que quiere practicar:

- Inglés.
- Español.
- Portugués.

La interfaz principal seguirá estando en español. Las consignas, instrucciones, ayuda y aprendizajes también estarán en español. Solo cambiarán las palabras objetivo y las opciones entre inglés, español o portugués. El funcionamiento será similar a una práctica de vocabulario tipo Duolingo: el usuario reconoce el significado en español y elige la palabra correcta en el idioma seleccionado.

Para comprobar el aprendizaje, se hace la misma prueba corta antes y después de jugar. Sin ese dato, decimos que el juego "busca enseñar", no que "enseña".

### Juegos y niveles actuales (`data/niveles.json`)

Actualmente el proyecto cuenta con **6 modos/niveles jugables** en español, inglés y portugués:

| Nivel / Juego | `id` / `tipoObjetivo` | Mecánica | Contenido y accesibilidad |
| --- | --- | --- | --- |
| **Colores** *(completo MVP)* | `colores` / `color` | Seleccionar el color pedido entre 4 opciones (máx. 3 en modo cognitivo). | 6 colores básicos (`Rojo`, `Azul`, `Amarillo`, `Verde`, `Naranja`, `Violeta`) acompañados de símbolo geométrico único y etiqueta. |
| **Vocabulario básico** | `vocabulario` / `palabra` | Asociar palabras cotidianas con su pictograma y significado. | 4 palabras iniciales (`Agua`, `Casa`, `Libro`, `Sol`) + generación opcional de palabras nuevas con Amazon Bedrock. |
| **Letras** | `letras` / `letra` | Reconocer vocales y consonantes iniciales. | 4 letras (`A`, `E`, `M`, `S`) con lectura clara y apoyo sonoro. |
| **Números** | `numeros` / `numero` | Identificar números básicos y su representación cotidiana. | 6 números (`Uno` al `Seis`). |
| **Completar palabra** | `completar-palabra` / `completar` | Aparece una ilustración (`IlustracionPalabra`) y la palabra incompleta en casillas (ej. `C _ S _`); se va completando **letra por letra**. | 6 palabras (`Casa`, `Gato`, `Luna`, `Mesa`, `Pato`, `Flor`). En modo cognitivo reduce a 1 hueco y máx. 3 opciones. Jugable con clic, teclas `1–4`, teclado alfabético o modo Switch. |
| **¿Cómo se escribe?** | `como-se-escribe` / `ortografia` | Se muestra una ilustración sin revelar el nombre escrito y se pregunta cómo se escribe entre opciones con errores ortográficos comunes (ej. `Vaca` vs `Baca`, `Vaka`, `Baka`). | 6 desafíos (`Vaca`, `Jirafa`, `Llave`, `Queso`, `Huevo`, `Zapato`) con distractores en `es`, `en` y `pt`, tipografía legible y deletreo letra por letra en `aria-label` para lectores de pantalla. |

### Progresión de niveles

- **Nivel de entrada:** colores y números. Son conceptos básicos, visuales y fáciles de asociar con una imagen y una palabra.
- **Nivel medio:** vocabulario cotidiano, letras, completar palabras letra por letra y desafío de ortografía con imágenes (`¿Cómo se escribe?`).
- **Nivel avanzado:** frases y situaciones cotidianas. La persona relaciona varias palabras, elige la respuesta adecuada según una imagen o audio y completa asociaciones simples de significado.

### Contenido inicial: 12 palabras

El nivel de entrada combina seis colores y seis números. Estas palabras serán el conjunto base verificable en los tres idiomas disponibles.

| Español | Inglés | Portugués |
| --- | --- | --- |
| Rojo | Red | Vermelho |
| Azul | Blue | Azul |
| Amarillo | Yellow | Amarelo |
| Verde | Green | Verde |
| Naranja | Orange | Laranja |
| Violeta | Purple | Roxo |
| Uno | One | Um |
| Dos | Two | Dois |
| Tres | Three | Três |
| Cuatro | Four | Quatro |
| Cinco | Five | Cinco |
| Seis | Six | Seis |

La interfaz principal puede seguir en español, mientras el usuario selecciona qué idioma desea practicar. Cada palabra conservará su imagen, símbolo, sonido y aprendizaje asociado.

### ¿Cómo demostramos que es accesible?

- Tomar como referencia WCAG 2.2 nivel AA y mostrar una tabla con cada criterio revisado: teclado, contraste, tiempo ajustable, tamaño de los objetivos y ausencia de destellos.
- Pasar Lighthouse o axe DevTools, aclarando que las herramientas automáticas detectan solo una parte de los problemas.
- Probar a mano solo con teclado y con un lector de pantalla (NVDA o TalkBack).
- Si se puede, probar con 3 a 5 personas del público objetivo, o con docentes o terapistas ocupacionales. Anotar qué falló y qué se cambió.

### Alcance

El foco es la accesibilidad motriz. Se suman adaptaciones visuales y auditivas básicas (contraste, texto grande, avisos con imagen y sonido). Los modos completos quedan como próximos pasos.

> **A definir en el equipo:** el plan de la sección 3 contempla cuatro modos (visual, auditivo, motriz y cognitivo). Conviene ajustarlo a este alcance o confirmar que llegan con los cuatro.

## 2. Tecnologías

### Frontend

- **HTML, CSS y JavaScript:** la base del juego. Todo lo que se ve y se toca en el navegador.
- **React + TypeScript (opcional):** para organizar mejor los niveles, los modos de accesibilidad y el estado del juego. Para un prototipo rápido, JavaScript puro alcanza.
- **Vite:** levanta el proyecto en local y genera la versión para publicar.
- **Web Speech API (opcional):** para que el navegador lea textos sin depender de Polly.
- **Vibration API:** vibración en celulares, en el modo de baja visión. Safari en iPhone no la admite, así que no puede ser la única señal de nada.

### Accesibilidad

- **ARIA y navegación por teclado:** para jugar con lector de pantalla y sin mouse.
- **CSS con variables:** alto contraste y letra grande, cambiando clases según el modo elegido.

### Backend y AWS

- **Amazon S3:** guarda los archivos del juego (HTML, CSS, JS) y los audios de Polly.
- **Amazon CloudFront:** distribuye el sitio con una URL pública y HTTPS.
- **Amazon Polly:** genera los audios de palabras, números o colores. Conviene generarlos una vez y guardarlos en S3, así el juego no depende de la API en cada partida.
- **Amazon API Gateway:** expone los endpoints para guardar y leer puntajes.
- **AWS Lambda (Python o Node.js):** guarda el puntaje y devuelve el ranking.
- **Amazon DynamoDB:** tabla de líderes con apodo, puntaje y fecha, sin administrar servidores.
- **Amazon Bedrock (opcional):** genera palabras nuevas por nivel en español, inglés o portugués. La Lambda exige palabra y explicación tanto en el idioma de práctica como en español; filtra campos faltantes, textos extensos y duplicados. Si la respuesta no cumple el contrato o Bedrock falla, usa una lista fija por idioma. La seguridad para niños y la corrección lingüística deben seguir revisándose; esta validación de estructura no garantiza por sí sola una traducción correcta. La conexión real a AWS todavía requiere despliegue y credenciales.

### Herramientas de desarrollo

- **Git y GitHub:** control de versiones y colaboración.
- **AWS CLI o consola de AWS:** para crear los recursos.
- **AWS SAM o CDK (opcional):** infraestructura como código, para desplegar de forma repetible.

### Orden sugerido

1. El juego en local, con una sola mecánica y un solo nivel.
2. Los modos de accesibilidad.
3. Subir el sitio a S3 con CloudFront.
4. Sumar Polly, la tabla de líderes y, si hay tiempo, Bedrock.

**Tareas compartidas**

- Definir al principio el contrato de datos (formato de un nivel y de un puntaje) para evitar retrabajo.
- Pruebas finales con personas que usen teclado, lector de pantalla o celular.
- Presentación y video.

### Estructura de carpetas

```
reflejos-accesibles/
├── README.md
├── docs/
│   ├── arquitectura.md
│   └── guia-accesibilidad.md
├── web/                      # Frontend React + Vite + módulos JS/CSS
│   ├── index.html
│   ├── src/
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── components/
│   │       ├── IlustracionPalabra.jsx
│   │       ├── VistaInicio.jsx
│   │       ├── VistaJuego.jsx
│   │       ├── VistaResumen.jsx
│   │       ├── PanelAccesibilidad.jsx
│   │       └── TablaRanking.jsx
│   ├── css/
│   │   ├── base.css
│   │   ├── landing.css
│   │   └── accesibilidad.css
│   ├── js/
│   │   ├── juego.js
│   │   ├── niveles.js
│   │   ├── accesibilidad.js
│   │   ├── voz.js
│   │   ├── haptica.js
│   │   ├── progreso.js
│   │   └── api.js
│   └── assets/
│       ├── audio/            # generados por Polly
│       └── imagenes/
├── data/
│   └── niveles.json          # contrato de datos compartido (6 niveles)
├── backend/                  # Persona 3
│   ├── lambda_puntajes/
│   │   └── handler.py
│   └── bedrock_palabras/     # opcional
│       └── handler.py
├── infra/                    # Persona 3
│   └── template.yaml         # SAM o CloudFormation
└── scripts/
    └── generar_audios.py     # Polly
```
