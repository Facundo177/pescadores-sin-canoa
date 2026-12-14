# Guía de accesibilidad aplicada

Este documento resume las decisiones implementadas para cumplir con las prioridades del proyecto.

## 1. Prioridad alta: Accesibilidad visual

- **CSS con variables para alto contraste y letra grande:**
  - Alto contraste en `web/css/accesibilidad.css` (`#000000` fondo, `#FFFFFF` texto, `#FFE600` primario, `#00FFFF` foco).
  - Letra grande (`--escala-texto: 1.25`) y tarjetas ampliadas.
- **No depender solo del color:** en el nivel *Colores*, cada muestra combina color, símbolo geométrico único (`●`, `▲`, `★`, `■`, `◆`, `✚`) y etiqueta textual.
- **Retroalimentación por voz y lector de pantalla:**
  - Región viva `#status-live` (`aria-live="polite"`, `aria-atomic="true"`).
  - Audios pre-generados con **Amazon Polly** (alojados en S3 / `web/assets/audio/`) y respaldo automático con **Web Speech API**.
- **Ayudas contextuales:**
  - Cada opción del panel de accesibilidad muestra su descripción al pasar el cursor o al recibir foco.
  - En pantallas táctiles, un toque muestra la ayuda; tocar otra opción o fuera de ella la cierra.
  - Solo se muestra una ayuda a la vez; el contenido desaparece suavemente al retirar el cursor o el foco.
- **Vibration API para celulares (baja visión):**
  - Opción activable en el panel *Visual* (`web/js/haptica.js`), emitiendo patrones breves distintos para acierto (`[60, 45, 90]`), error (`[140]`) y foco de escaneo (`[25]`).
- **Modo pictográfico (básico):**
  - Agranda los símbolos y emojis existentes sin reemplazar las etiquetas de texto.
  - Todavía no incorpora una colección especializada de pictogramas.
- **Lectura por voz:**
  - Se activa de forma independiente en el panel visual; anuncia consignas y retroalimentación en español.
  - La pronunciación de la palabra objetivo en inglés o portugués aún no está integrada.

## 2. Prioridad alta: Accesibilidad motriz

- **Sin temporizador por defecto:** jugar sin presión temporal es el comportamiento estándar.
- **Ritmo configurable:** ofrece sin tiempo, 10, 20 o 30 segundos.
- **Aviso antes del cierre:** el temporizador anuncia 5 segundos restantes y no bloquea el uso del juego.
- **Sin gestos complejos:** no hay arrastrar ni doble clic. Todos los botones superan los 44–48 px de área interactiva.
- **Navegación completa con teclado:** `Tab`, flechas direccionales, teclas `1–4`, `R` para repetir audio, `Enter` y `Espacio`.
- **Modo un botón / Switch:** escanea automáticamente las opciones activas con velocidad configurable (`3,2 s`, `2,2 s`, `1,5 s`).

## 3. Prioridad media: Accesibilidad cognitiva

- **Lenguaje simple y una instrucción por vez:** primero elegir el objetivo; al acertar, leer o escuchar el aprendizaje y avanzar manualmente.
- **Menor carga visual:** oculta textos secundarios, reduce opciones a un máximo de 3 por ronda y bloquea el temporizador en apagado.

## 4. Seguridad sensorial

- Sin luces parpadeantes ni animaciones intensas, respetando `@media (prefers-reduced-motion: reduce)`.
