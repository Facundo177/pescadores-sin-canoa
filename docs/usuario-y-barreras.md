# Usuario objetivo y barreras de accesibilidad

Este documento funciona como plantilla viva para responder las preguntas clave de validación de producto e impacto social del MVP **Reflejos accesibles: aprender jugando**.

---

## 1. ¿Quién es el usuario objetivo?

> **Guía para completar:** Definí un perfil primario concreto (edad o contexto, situación de uso, dispositivo) y perfiles secundarios si aplica. Evitá responder "todas las personas".

- **Perfil primario:**
  - *Completar:* <!-- Ej.: Personas con baja visión o ceguera leve/moderada, y personas con movilidad reducida en miembros superiores que usan teclado adaptado o un switch único, en contextos educativos o de estimulación en el hogar. -->
- **Perfil secundario:**
  - *Completar:* <!-- Ej.: Personas que necesitan interfaces con baja carga cognitiva (instrucciones simples, un estímulo a la vez y sin reloj apurando). -->
- **Contexto de uso:**
  - *Completar:* <!-- Ej.: Navegador web en computadora o tablet, con acompañamiento inicial o uso autónomo, sin requerir conexión permanente a un backend. -->

---

## 2. ¿Qué barrera de accesibilidad resuelve?

> **Guía para completar:** Conectá cada barrera concreta con una decisión implementada en el código.

| Modalidad | Barrera en juegos tradicionales | Cómo la resuelve este MVP |
| --- | --- | --- |
| **Visual (prioridad alta)** | Tipografía chica, bajo contraste, información comunicada solo por color (sin forma ni etiqueta) y falta de lectura en voz alta. | Modo **Alto contraste**, modo **Letra grande**, colores acompañados de **símbolo distintivo y etiqueta**, atributos ARIA (`aria-live`) y voz con **Amazon Polly** (respaldo **Web Speech API**). |
| **Motriz (prioridad alta)** | Juegos que exigen velocidad contra reloj, puntería fina con mouse, arrastrar y soltar o doble clic. | **Sin tiempo por defecto**, botones grandes, navegación completa con **teclado** (`Tab`, flechas, `1-4`, `Enter`, `Espacio`) y **Modo un botón / Switch** con escaneo secuencial. |
| **Cognitiva (prioridad media)** | Pantallas sobrecargadas, múltiples instrucciones simultáneas y presión temporal que genera frustración. | **Modo cognitivo**: lenguaje simple, una instrucción a la vez, máximo 3 opciones por ronda, retroalimentación amable ante errores y temporizador bloqueado en apagado. |

- **Resumen para presentar ante el jurado:**
  - *Completar:* <!-- Redactar en 2 o 3 oraciones cómo el jugador elige su propia combinación de accesibilidad sin quedar excluido por el ritmo del juego. -->

---

## 3. ¿Qué aprendizaje obtiene la persona?

> **Guía para completar:** Explicá el doble valor: qué aprende sobre el contenido del nivel y qué refuerzo positivo recibe en cada ronda.

- **Contenido educativo por nivel (`data/niveles.json`):**
  - **Colores (completo en MVP):** reconocimiento de 6 colores básicos (`Rojo`, `Azul`, `Amarillo`, `Verde`, `Naranja`, `Violeta`) junto a su forma asociada y un dato cotidiano al acertar.
  - **Vocabulario básico, Letras y Números:** estructura base definida y jugable para ampliar progresivamente el aprendizaje.
- **Mecanismo pedagógico:**
  - *Completar:* <!-- Ej.: Cada acierto no solo suma puntos: detiene la ronda y entrega una micro-explicación escrita y hablada para consolidar el concepto antes de pasar a la siguiente consigna. -->
- **Impacto esperado en la persona:**
  - *Completar:* <!-- Ej.: Refuerza la asociación visual/auditiva, la autonomía digital y la confianza al eliminar penalizaciones punitivas por tiempo o error. -->

---

## 4. ¿Cómo se demuestra que la solución es accesible?

> **Guía para completar:** Documentá evidencias concretas y reproducibles (pruebas con teclado, lector de pantalla, switch, contraste y tests).

### Evidencias verificables en la demo

1. **Prueba sin mouse (100% teclado):**
   - Completar el nivel *Colores* usando solo `Tab`, flechas, teclas `1-4`, `R` para repetir audio y `Enter`/`Espacio`.
2. **Prueba con un solo botón (Modo Switch):**
   - Activar `Modo un botón / Switch`, elegir velocidad de escaneo y completar una ronda presionando únicamente `Espacio` (o haciendo clic en el botón único).
3. **Prueba visual y auditiva:**
   - Activar `Alto contraste` + `Letra grande` y comprobar legibilidad, foco visible y lectura por voz (MP3 de Polly o respaldo Web Speech API).
4. **Prueba con lector de pantalla (NVDA / Narrador de Windows / VoiceOver):**
   - *Resultado observado:* <!-- Registrar aquí qué lector se probó, qué anunció en la región aria-live y si hubo algún ajuste necesario. -->
5. **Verificación de contraste y movimiento reducido:**
   - *Resultado observado:* <!-- Registrar aquí chequeo de contraste WCAG AA/AAA y ausencia de parpadeos o animaciones intensas. -->
6. **Pruebas automatizadas de lógica:**
   - Ejecutar `npm test` para validar aciertos, errores, opciones, modo cognitivo y contrato `data/niveles.json`.
