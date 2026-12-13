---
name: diseno-crema-coral
description: >-
  Sistema visual "Crema & Coral" de Reflejos accesibles. Usar SIEMPRE que se cree,
  modifique o revise un componente React, una vista, una sección de landing o CSS
  del frontend (web/src, web/css), para respetar tokens, tipografía, componentes y
  reglas de accesibilidad definidos en DESIGN.md.
---

# Skill: Diseño "Crema & Coral"

La fuente de verdad es [`DESIGN.md`](../../../DESIGN.md) (raíz del repo). La referencia visual original está en `docs/diseno/referencia.jpg`. Leé DESIGN.md antes de tocar estilos si no lo tenés en contexto.

## Dónde vive cada cosa

| Qué | Dónde |
| --- | --- |
| Tokens (color, tipografía, espaciado, radios, sombras) | `web/css/base.css` → `:root` |
| Componentes base (botones, tarjetas, juego, ranking, footer) | `web/css/base.css` |
| Secciones de landing (hero, polaroids, arco, bicolor, burbuja) | `web/css/landing.css` + `web/src/components/landing/Landing.jsx` |
| Modos de accesibilidad (contraste, letra grande, cognitivo, switch) | `web/css/accesibilidad.css` |
| Fuentes | `@fontsource/anton` + `@fontsource-variable/inter`, importadas en `web/src/main.jsx` |
| Ilustraciones (mascota pez coral 3D) | `web/assets/imagenes/` (se referencian como `assets/imagenes/<archivo>`) |

## Procedimiento para un componente nuevo

1. **Reutilizá antes de crear.** Buscá en `base.css`/`landing.css` una clase existente (`.btn--primario`, `.btn--secundario`, `.btn--pill`, `.btn--blanco`, `.tarjeta-nivel`, `.pildora`, `.chip`, `.polaroid`, `.burbuja`, `.texto-mega`, `.texto-xxl`, `.etiqueta`, `.contenedor`, `.contenedor--juego`).
2. **Si necesitás CSS nuevo:**
   - Solo `var(--token)`; **nunca** hex, `px` de color o sombras grises sueltas. Si falta un token, agregalo en `:root` **y** su override en `html.pref-alto-contraste` (accesibilidad.css), y documentalo en DESIGN.md.
   - Nombres de clase en español, estilo BEM (`.bloque__elemento--modificador`).
   - Estilos de landing → `landing.css`; el resto → `base.css`.
3. **Tipografía:**
   - Titulares (`h1`–`h3`) ya salen en Anton MAYÚSCULAS coral. Titulares grandes: `.texto-mega` / `.texto-xxl` / `--texto-xl`.
   - Etiquetas: `.etiqueta` (Inter 700, mayúsculas espaciadas).
   - Mayúsculas **siempre** con `text-transform`, nunca escribiendo el texto en mayúsculas.
4. **Color y contraste (obligatorio):**
   - Texto normal: `--color-texto`, `--color-texto-secundario` o `--color-primario`.
   - `--color-display` solo en texto ≥ 32 px. `--color-acento-suave` nunca en texto.
   - Sobre fondo `--color-primario` usar `--color-texto-invertido`.
5. **Forma:** botones y chips en pastilla (`--radio-pill`), tarjetas `--radio`, paneles grandes `--radio-lg`, sombras `--sombra-suave` / `--sombra-media`.
6. **Interacción y accesibilidad:**
   - Elementos interactivos = `<button>`/`<a>` reales, mínimo 44×44 px, foco visible (ya global: `outline: 4px solid var(--color-foco)`).
   - Imágenes decorativas: `alt="" aria-hidden="true"`; informativas: `alt` descriptivo. Ancho/alto explícitos y `loading="lazy"` fuera del hero. Si la imagen tiene fondo crema plano, agregá `.img-fundida`.
   - Adornos tipográficos (ej. "=") con `aria-hidden="true"` y equivalente `sr-only` si aporta significado.
   - Elementos puramente decorativos llevan `.solo-decorativo` (se ocultan en modo cognitivo).
   - Animaciones solo dentro de `@media (prefers-reduced-motion: no-preference)`; nada que parpadee.
   - No romper IDs/roles existentes usados por el juego (`status-live`, `contenido-principal`, `grid-opciones`, `panel-accesibilidad`, etc.).

## Plantilla rápida (sección de landing)

```jsx
<section id="mi-seccion" className="mi-seccion contenedor" aria-labelledby="titulo-mi-seccion" tabIndex={-1}>
  <p className="etiqueta">Etiqueta corta</p>
  <h2 id="titulo-mi-seccion" className="texto-xxl">Titular de la sección</h2>
  <p className="mi-seccion__texto">Texto de cuerpo en lenguaje simple.</p>
  <button type="button" className="btn btn--primario">Acción principal</button>
</section>
```

```css
/* landing.css */
.mi-seccion {
  padding-block: var(--espacio-6);
}

.mi-seccion__texto {
  max-width: 52ch;
  margin-top: var(--espacio-3);
  color: var(--color-texto-secundario);
}
```

## Checklist antes de terminar

- [ ] Sin colores/sombras hardcodeados; solo tokens.
- [ ] Se ve bien con **Alto contraste**, **Letra grande** y **Modo cognitivo** activados (panel "Accesibilidad" del header).
- [ ] Sin scroll horizontal a 390 px de ancho.
- [ ] Navegable solo con teclado y con foco visible.
- [ ] `npm test` y `npm run build` pasan.
- [ ] Si agregaste tokens o patrones nuevos, actualizaste `DESIGN.md`.
