# DESIGN.md — Sistema visual "Crema & Coral"

Guía de diseño de **Reflejos accesibles: aprender jugando**. Toma como referencia el estilo de la imagen [`docs/diseno/referencia.jpg`](docs/diseno/referencia.jpg) (landing tipo póster, tipografía condensada gigante, mascotas 3D y paleta crema + coral) y lo adapta a un juego **accesible primero**.

![Referencia visual](docs/diseno/referencia.jpg)

> **Regla de oro:** el estilo nunca le gana a la accesibilidad. Si un detalle visual de la referencia baja el contraste, quita el foco visible o agrega movimiento, se adapta (ver [§8](#8-accesibilidad-no-negociable)).

---

## 1. Personalidad

| Rasgo | Cómo se traduce |
| --- | --- |
| **Póster / editorial** | Titulares gigantes en mayúsculas, ocupando todo el ancho, con poco texto alrededor. |
| **Lúdico y cálido** | Fondo crema, coral como único color de acento, mascota 3D "pez coral" con ojos grandes. |
| **Aireado** | Mucho espacio en blanco, secciones separadas por formas (arco) o líneas finas coral. |
| **Suave** | Bordes muy redondeados (pastillas), sombras difusas y cálidas, nada de negro puro. |

---

## 2. Color

Todos los colores viven como variables CSS en `web/css/base.css` (`:root`). **No usar hex sueltos en componentes.**

| Token | Hex | Uso | Contraste sobre `--color-fondo` |
| --- | --- | --- | --- |
| `--color-fondo` | `#FFE6C4` | Fondo general (crema durazno). | — |
| `--color-superficie` | `#FFF4E2` | Arco, tarjetas, polaroids, inputs. | — |
| `--color-superficie-suave` | `#FFEED6` | Hover de tarjetas, filas alternas. | — |
| `--color-display` | `#E5432F` | **Solo** titulares ≥ 32 px (display). | 3,36:1 (AA texto grande) |
| `--color-primario` | `#B8321F` | Texto coral, links, botones, bordes activos. | 4,94:1 (AA) |
| `--color-primario-hover` | `#A82B1A` | Hover / pressed de botones. | 5,74:1 |
| `--color-acento-suave` | `#FF8A6E` | **Decorativo** (formas, sombras de color, ilustraciones). Nunca texto. | 1,9:1 ✗ |
| `--color-texto` | `#3B1D14` | Texto de cuerpo (marrón tinta, no negro). | 12,66:1 |
| `--color-texto-secundario` | `#6B3426` | Texto secundario, notas. | ≈ 8:1 |
| `--color-borde` | `#F2B79A` | Bordes sutiles, divisores. | — |
| `--color-foco` | `#1F5FD1` | Anillo de foco (azul, contrasta con crema y coral). | ≥ 4,5:1 |
| `--color-exito-*` | `#E3F5E1` / `#1F7A3A` | Feedback de acierto. | |
| `--color-intento-*` | `#FFF1D0` / `#9A5B00` | Feedback de intento / aviso. | |
| `--color-error-*` | `#FFE0DA` / `#A82B1A` | Errores. | |

Texto blanco sobre `--color-primario` = **5,98:1** → botones rellenos OK.

---

## 3. Tipografía

Fuentes auto-alojadas con `@fontsource` (se empaquetan en `dist/`, sin depender de CDNs externos).

| Rol | Fuente | Token | Estilo |
| --- | --- | --- | --- |
| **Display** | Anton | `--fuente-display` | Siempre MAYÚSCULAS, `line-height: 0.9`, `letter-spacing: -0.01em`. |
| **Cuerpo / UI** | Inter (variable) | `--fuente-texto` | Sentence case, `line-height: 1.6`. |
| **Etiquetas** | Inter 700 | `--fuente-texto` | MAYÚSCULAS, `letter-spacing: 0.08em`, 0.75–0.85 rem. |

Escala fluida (se multiplica por `--escala-texto` para el modo "Letra grande"):

| Token | Valor | Ejemplo en la referencia |
| --- | --- | --- |
| `--texto-mega` | `clamp(4.5rem, 17vw, 13rem)` | "NANO = MEGA", "A.I MATCHING" |
| `--texto-xxl` | `clamp(2.5rem, 7vw, 4.5rem)` | "TARGET A RELEVANT AUDIENCE" |
| `--texto-xl` | `clamp(1.6rem, 3.6vw, 2.4rem)` | Manifiesto dentro del arco |
| `--texto-lg` | `1.35rem` | Titulares de tarjeta |
| `--texto-base` | `1rem` | Párrafos |
| `--texto-sm` | `0.85rem` | Etiquetas, notas |

---

## 4. Espaciado, forma y profundidad

- **Espaciado** base 8 px: `--espacio-1: .5rem` … `--espacio-8: 6rem`. Las secciones de la landing usan `--espacio-7`/`--espacio-8` verticales.
- **Contenedor:** `max-width: 1200px` (landing) y `960px` (juego), `padding-inline: clamp(1rem, 4vw, 2.5rem)`.
- **Radios:** `--radio-sm: 12px` (inputs), `--radio: 20px` (tarjetas), `--radio-lg: 32px` (paneles), `--radio-pill: 999px` (botones, chips).
- **Sombras** cálidas, nunca grises:
  - `--sombra-suave: 0 6px 18px rgba(184, 50, 31, 0.10)`
  - `--sombra-media: 0 14px 40px rgba(184, 50, 31, 0.16)`
- **Bordes:** 2 px `--color-borde` en reposo, 2 px `--color-primario` en hover/activo.

---

## 5. Componentes

### Header
Logo tipográfico (Anton, coral, MAYÚSCULAS) a la izquierda; a la derecha **pastillas outline** pequeñas (`.btn--pill`) y una pastilla rellena para la acción principal ("Jugar"). `position: sticky` con fondo `--color-fondo`; al hacer scroll (o con el panel abierto) pasa a `.encabezado--elevado`: fondo sólido `--color-superficie`, borde inferior 2 px `--color-primario` (≥ 3:1) y `--sombra-media`. No se usan transparencias ni blur: bajan el contraste del texto para personas con baja visión.

### Botones
| Clase | Aspecto |
| --- | --- |
| `.btn--primario` | Pastilla rellena `--color-primario`, texto blanco, MAYÚSCULAS 700, `min-height: 48px`. |
| `.btn--secundario` | Pastilla outline 2 px `--color-primario`, fondo `--color-superficie`. |
| `.btn--pill` | Variante compacta del header (`min-height: 44px`, texto `--texto-sm`). |
| `.btn--blanco` | Pastilla blanca con texto coral, usada dentro de la burbuja coral. |

### Hero "mega titular"
Titular `--texto-mega` que ocupa el ancho; la mascota 3D se superpone en el centro (entre dos palabras) con `z-index` superior. Bajo el titular, una línea de etiqueta en MAYÚSCULAS espaciadas.

### Polaroids
Tarjetas `--color-superficie` con padding 10–12 px, sombra media y rotación (`-6deg`, `4deg`, `-2deg`). Contienen la imagen de la mascota. Al lado, bloque de texto `--texto-xxl` coral.

### Chips
Fila de cuadrados redondeados (`.chip`, 44×44 mín.) o pastillas con ícono + texto, fondo `--color-superficie`, borde sutil.

### Arco
Sección con fondo `--color-superficie` y `border-radius: 50% 50% 0 0 / 22vw 22vw 0 0` (semicírculo superior). Contiene la ilustración centrada y un **manifiesto** `--texto-xl` en Anton coral centrado.

### Columnas de características
3 columnas: título `--texto-sm` en MAYÚSCULAS coral + párrafo corto `--color-texto`. Separadas del resto por un divisor `1px solid --color-primario`.

### Titular bicolor
Variante del mega titular con una palabra en `--color-display` y otra en `--color-primario` (ej. "4 NIVELES").

### Burbuja CTA
Rectángulo `--color-primario`, `--radio-lg`, con "cola" inferior (pseudo-elemento triangular), texto blanco Anton MAYÚSCULAS y botón `.btn--blanco`.

### Footer
Fila de links grandes en Anton coral (`--texto-lg`), fila de links pequeños y barra inferior con texto `--texto-sm`.

### Componentes del juego
- **Tarjeta de nivel:** `--color-superficie`, `--radio`, sombra suave, título Anton, insignia en pastilla.
- **Opción del juego:** botón grande `--radio`, borde 3 px, número de atajo en pastilla coral; estados `--correcta` (verde), `--descartada` (punteado).
- **Consigna:** panel `--radio-lg` con texto Anton `--texto-xxl`.
- **Panel de accesibilidad:** se abre desde el header (botón con `aria-expanded`), grupos con `--radio` y legend en etiqueta MAYÚSCULAS.

---

## 6. Imágenes e ilustración

- Mascota **pez coral 3D** (render tipo juguete de vinilo, ojos grandes) sobre fondo plano `#FFE6C4` para que se funda con la página. Archivos en `web/assets/imagenes/`.
- Siempre con `alt` descriptivo; si es decorativa, `alt=""` + `aria-hidden="true"`.
- Formatos PNG/WebP, `loading="lazy"` salvo la del hero, ancho explícito para evitar saltos de layout.

---

## 7. Movimiento

- Por defecto: transiciones de 150–200 ms en color/sombra/`transform` de hover.
- Flotado suave de la mascota (`translateY` ±8 px, 6 s) **solo** si `prefers-reduced-motion: no-preference`.
- Prohibido: parpadeos, parallax intenso, autoplay de carruseles.

---

## 8. Accesibilidad (no negociable)

1. **Contraste:** texto normal ≥ 4,5:1 → usar `--color-primario` o `--color-texto`. `--color-display` solo para titulares ≥ 32 px. `--color-acento-suave` nunca en texto.
2. **Foco visible:** `outline: 4px solid var(--color-foco); outline-offset: 3px` en todo elemento interactivo.
3. **Objetivos táctiles** ≥ 44×44 px (botones de juego ≥ 156 px de alto).
4. **Titulares gigantes** son `<h1>/<h2>` reales; los adornos tipográficos (ej. "=") llevan `aria-hidden="true"`.
5. **Modos existentes** se mantienen y redefinen tokens: `pref-alto-contraste` (negro/amarillo), `pref-letra-grande` (`--escala-texto: 1.25`), `pref-modo-cognitivo` (oculta texto secundario), `pref-modo-switch` (anillo `.switch-foco`).
6. Las mayúsculas se aplican con `text-transform`, nunca escribiendo el texto en mayúsculas (los lectores de pantalla deletrean).
