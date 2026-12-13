# Reflejos accesibles: aprender jugando

MVP funcional para el **Hackathon (Reto 4: Videojuegos con impacto social)** desarrollado por el equipo **pescadores-sin-canoa**.

Un juego web accesible por niveles donde aparece un objetivo (color, palabra, letra o número) y la persona lo selecciona entre varias opciones. Cada acierto enseña algo breve y el jugador elige cómo jugar según sus necesidades, respaldado por una arquitectura serverless en **AWS**.

---

## Stack y servicios utilizados

### Frontend y navegador
- **React** con **Vite**, **CSS** y **JavaScript modular** (`web/src/` para la interfaz en componentes y `web/js/` para la lógica del juego, API y accesibilidad).
- **CSS con variables** para alto contraste y letra grande.
- **Sistema visual "Crema & Coral"** documentado en [`DESIGN.md`](DESIGN.md): landing tipo póster, tipografías auto-alojadas **Anton** + **Inter** (`@fontsource`) y mascota 3D en `web/assets/imagenes/`. El plan de aplicación está en [`PLAN.md`](PLAN.md) y la skill `.agents/skills/diseno-crema-coral/` guía a los agentes para respetar el diseño en nuevos componentes.
- **ARIA y navegación por teclado** para lector de pantalla y uso sin mouse.
- **Web Speech API** como respaldo de lectura por voz cuando no hay MP3 de Polly disponible.
- **Vibration API** (`web/js/haptica.js`) para retroalimentación háptica en celulares en modalidad de baja visión.

### Backend y AWS (`infra/template.yaml` + `backend/` + `scripts/`)
- **Amazon S3:** aloja el sitio estático (`dist/`: HTML, CSS, JS, `data/niveles.json`) y los audios MP3 generados por Polly.
- **Amazon CloudFront:** distribuye el sitio públicamente con HTTPS mediante Origin Access Control (OAC).
- **Amazon Polly:** pre-genera los audios MP3 de consignas y aprendizajes (`scripts/generar_audios.py`), evitando llamadas en tiempo real durante la partida.
- **Amazon API Gateway:** expone los endpoints HTTP `GET /puntajes`, `POST /puntajes` y `POST /palabras`.
- **AWS Lambda (Python 3.12):** ejecuta la lógica para guardar puntajes, listar el ranking (`backend/puntajes.py`) y generar palabras (`backend/bedrock_palabras.py`).
- **Amazon DynamoDB:** tabla de líderes `TablaPuntajes` con `apodo`, `puntaje`, `totalRondas`, `nivelId` y `fecha`.
- **Amazon Bedrock (opcional):** genera palabras nuevas para el nivel de vocabulario (`POST /palabras`), con respaldo automático a la lista fija de `data/niveles.json`.

---

## Cómo correr el proyecto en local

### Requisitos previos
- **Node.js** 18 o superior (`npm`).
- **Python 3** (para pruebas del backend Lambda y script de Polly; `boto3` opcional para llamar a AWS).

### Instalación y ejecución

```bash
npm install
npm run dev
```

Vite inicia el servidor en `http://localhost:5173`. Si todavía no desplegaste el backend AWS (`VITE_API_BASE_URL` vacío), la tabla de líderes funciona automáticamente en modo local con `localStorage` y el nivel de vocabulario usa la lista fija de `data/niveles.json`.

### Conectar el frontend con API Gateway (opcional en local / requerido en producción)

```bash
cp .env.example .env
# Editá .env y colocá la URL de salida ApiGatewayUrl de SAM:
# VITE_API_BASE_URL=https://tu-api.execute-api.us-east-1.amazonaws.com
```

### Pruebas y compilación

```bash
# Pruebas unitarias del juego, haptica y cliente API (Vitest)
npm test

# Pruebas unitarias de las funciones AWS Lambda (Python unittest)
python -m unittest discover -s tests -p "test_*.py"

# Compilar sitio estático en dist/
npm run build
```

---

## Cómo funciona cada modo de accesibilidad

El juego inicia **sin temporizador por defecto**.

1. **Visual (prioridad alta):**
   - **Alto contraste** y **Letra grande** mediante variables CSS.
   - **Retroalimentación por voz** con MP3 pre-generados por **Amazon Polly** (respaldo automático con **Web Speech API**).
   - **Vibration API** en celulares para confirmar aciertos, errores y foco de escaneo en baja visión.
   - En **Colores**, cada opción combina muestra de color, símbolo geométrico (`●`, `▲`, `★`, `■`, `◆`, `✚`) y texto.
2. **Motriz (prioridad alta):**
   - **Teclado completo:** `Tab`, flechas, teclas `1–4`, `R` para repetir audio, `Enter` y `Espacio`.
   - **Modo un botón / Switch:** escaneo secuencial automático con velocidad configurable (`3,2 s`, `2,2 s`, `1,5 s`). Sin arrastrar ni doble clic.
3. **Cognitiva (prioridad media):**
   - Lenguaje simple, una instrucción a la vez, máximo 3 opciones por ronda y temporizador bloqueado en apagado.
4. **Seguridad sensorial:**
   - Sin luces parpadeantes ni animaciones intensas (`prefers-reduced-motion: reduce`).

---

## Cómo generar los audios con Amazon Polly y desplegar en AWS

### 1. Generar audios con Amazon Polly (y subirlos opcionalmente a S3)

```bash
pip install boto3

# Previsualizar qué archivos se generarían sin llamar a AWS
python scripts/generar_audios.py --dry-run

# Generar MP3 localmente en web/assets/audio/
python scripts/generar_audios.py --nivel colores --voice Lupe --region us-east-1

# Generar todos los audios de todos los niveles
python scripts/generar_audios.py --voice Lupe --region us-east-1
```

### 2. Desplegar infraestructura y backend serverless (AWS SAM)

```bash
sam build --template-file infra/template.yaml
sam deploy --guided
```

`sam deploy` creará el bucket **S3**, la distribución **CloudFront**, la tabla **DynamoDB**, la **API Gateway** y las **AWS Lambda** (`GuardarPuntajeFunction`, `ListarPuntajesFunction`, `GenerarPalabrasFunction`).

### 3. Compilar el frontend con la API y publicar en S3 + CloudFront

```bash
# Usando el output ApiGatewayUrl del deploy de SAM:
VITE_API_BASE_URL=https://TU_API_ID.execute-api.us-east-1.amazonaws.com npm run build

# Subir dist/ (HTML, CSS, JS, data/niveles.json y web/assets/audio/*.mp3) al bucket S3:
aws s3 sync dist/ s3://TU_BUCKET_S3 --delete
```

Luego accedés desde la URL HTTPS de **CloudFront** (`CloudFrontUrl`).

---

## Próximas mejoras

- **Modo auditivo con pictogramas completos** para acompañar todas las consignas con iconografía pictográfica dedicada.
