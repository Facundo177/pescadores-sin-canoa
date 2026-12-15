# Arquitectura del proyecto

## Enfoque técnico

El proyecto combina un **frontend web accesible sin frameworks** (HTML, CSS con variables y JavaScript modular con Vite) con una **arquitectura serverless en AWS** definida en [infra/template.yaml](file:///C:/Users/PC/Desktop/aws-codigo/pescadores-sin-canoa/infra/template.yaml). Además, puede ejecutarse en modo local sin credenciales AWS usando respaldos locales (`Web Speech API` y `localStorage`).

## Componentes del frontend y navegador

1. **Contrato de datos (`data/niveles.json`):**
   - Define los niveles (`colores`, `vocabulario`, `letras`, `numeros`), consignas, ayudas visuales, aprendizajes y rutas de audio.
   - `vite.config.js` expone `/data/niveles.json` en desarrollo y lo copia a `dist/data/niveles.json` al compilar.
2. **Núcleo puro del juego (`web/js/juego.js`):**
   - Funciones puras (`crearPartida`, `generarOpcionesRonda`, `evaluarSeleccion`, `avanzarRonda`, `obtenerResumenPartida`) testeadas con Vitest.
3. **Accesibilidad visual, motriz y cognitiva (`web/js/accesibilidad.js`, `web/css/accesibilidad.css`):**
   - Variables CSS para alto contraste y letra grande.
   - Escaneo secuencial para un solo botón / switch y navegación completa con teclado y ARIA.
4. **Voz híbrida (`web/js/voz.js`):**
   - Reproduce primero los MP3 pre-generados con **Amazon Polly** (`web/assets/audio/` / S3).
   - Si no hay archivo o falla la carga, usa la **Web Speech API** del navegador como respaldo.
5. **Vibración háptica (`web/js/haptica.js`):**
   - Usa la **Vibration API** del navegador en dispositivos móviles para reforzar aciertos, errores y escaneo en modo de baja visión.

## Servicios AWS integrados

| Servicio AWS | Rol en la arquitectura | Archivo relacionado |
| --- | --- | --- |
| **Amazon S3** | Almacena el sitio compilado (`dist/`: HTML, CSS, JS, `data/niveles.json`, `data/palabras-imagenes.json`) y los audios MP3 de Polly (`assets/audio/`). | `infra/template.yaml`, `vite.config.js` |
| **Amazon CloudFront** | Distribuye el sitio desde S3 con URL pública, caché y HTTPS mediante Origin Access Control (OAC). | `infra/template.yaml` |
| **Amazon Polly** | Pre-genera los audios MP3 de consignas y aprendizajes para evitar latencia y costo por partida. | `scripts/generar_audios.py` |
| **Amazon API Gateway** | Expone la HTTP API pública (`GET /puntajes`, `POST /puntajes`, `POST /palabras`). | `infra/template.yaml`, `web/js/api.js` |
| **AWS Lambda (Python 3.12)** | Ejecuta la lógica serverless para guardar puntajes, consultar ranking y generar palabras con Bedrock. | `backend/puntajes.py`, `backend/bedrock_palabras.py` |
| **Amazon DynamoDB** | Tabla `TablaPuntajes` sin servidores (`nivelId`, `id`, `apodo`, `puntaje`, `totalRondas`, `fecha`). | `infra/template.yaml`, `backend/puntajes.py` |
| **Amazon Bedrock (opcional)** | Genera palabras nuevas para el nivel de vocabulario (`POST /palabras`), con respaldo automático a la lista fija. | `backend/bedrock_palabras.py` |

## Mejora futura

- **Modo auditivo con pictogramas completos** para usuarios que requieran apoyo pictográfico integral en todas las rondas.
