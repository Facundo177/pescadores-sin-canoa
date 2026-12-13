# Usuario objetivo y barreras de accesibilidad

Este documento funciona como plantilla viva para responder las preguntas clave de validación de producto e impacto social del MVP **Reflejos accesibles: aprender jugando**.

---

## 1. ¿Quién es el usuario objetivo?

> **Guía para completar:** Definí un perfil primario concreto (edad o contexto, situación de uso, dispositivo) y perfiles secundarios si aplica. Evitá responder "todas las personas".

- **Perfil primario:** chicos de 6 a 10 años con dificultades motrices que necesitan más tiempo, botones grandes o una entrada alternativa al mouse y la pantalla táctil.
- **Perfil secundario:** personas con baja visión, carga cognitiva o necesidad de apoyo auditivo y pictográfico.
- **Contexto de uso:** navegador web en computadora, tablet o celular, en el aula o en el hogar, con acompañamiento inicial o uso autónomo.

---

## 2. ¿Qué barrera de accesibilidad resuelve?

> **Guía para completar:** Conectá cada barrera concreta con una decisión implementada en el código.

| Modalidad | Barrera en juegos tradicionales | Cómo la resuelve este MVP |
| --- | --- | --- |
| **Visual (prioridad alta)** | Tipografía chica, bajo contraste, información comunicada solo por color (sin forma ni etiqueta) y falta de lectura en voz alta. | Modo **Alto contraste**, modo **Letra grande**, colores acompañados de **símbolo distintivo y etiqueta**, atributos ARIA (`aria-live`) y voz con **Amazon Polly** (respaldo **Web Speech API**). |
| **Motriz (prioridad alta)** | Juegos que exigen velocidad contra reloj, puntería fina con mouse, arrastrar y soltar o doble clic. | **Sin tiempo por defecto**, botones grandes, navegación completa con **teclado** (`Tab`, flechas, `1-4`, `Enter`, `Espacio`) y **Modo un botón / Switch** con escaneo secuencial. |
| **Cognitiva (prioridad media)** | Pantallas sobrecargadas, múltiples instrucciones simultáneas y presión temporal que genera frustración. | **Modo cognitivo**: lenguaje simple, una instrucción a la vez, máximo 3 opciones por ronda, retroalimentación amable ante errores y temporizador bloqueado en apagado. |

- **Resumen para presentar ante el jurado:** Reflejos Accesibles permite elegir ritmo, contenido, voz, contraste y forma de entrada sin convertir la rapidez en requisito. Las decisiones de accesibilidad se combinan, por lo que la persona conserva el control y puede aprender a su propio ritmo.

---

## 3. ¿Qué aprendizaje obtiene la persona?

> **Guía para completar:** Explicá el doble valor: qué aprende sobre el contenido del nivel y qué refuerzo positivo recibe en cada ronda.

- **Contenido educativo por nivel (`data/niveles.json`):**
  - **Colores (completo en MVP):** reconocimiento de 6 colores básicos (`Rojo`, `Azul`, `Amarillo`, `Verde`, `Naranja`, `Violeta`) junto a su forma asociada y un dato cotidiano al acertar.
  - **Vocabulario básico, Letras y Números:** estructura base definida y jugable para ampliar progresivamente el aprendizaje.
- **Mecanismo pedagógico:** cada acierto detiene la ronda y entrega una micro-explicación escrita y hablada antes de permitir continuar.
- **Impacto esperado en la persona:** refuerza asociaciones visuales, auditivas y lingüísticas, reduce la presión por velocidad y mejora la autonomía digital.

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
   - *Resultado observado:* Pendiente de validación manual. Registrar el lector probado, el idioma seleccionado y si los anuncios de ronda, acierto y error se entienden sin exploración adicional.
5. **Verificación de contraste y movimiento reducido:**
   - *Resultado observado:* Pendiente de medición con una herramienta como axe o Lighthouse. Verificar contraste normal y alto contraste, foco visible y ausencia de parpadeos o animaciones intensas.
6. **Pruebas automatizadas de lógica:**
   - Ejecutar `npm test` para validar aciertos, errores, opciones, modo cognitivo y contrato `data/niveles.json`.
