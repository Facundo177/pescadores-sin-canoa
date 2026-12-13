# PLAN.md — Rediseño "Crema & Coral"

Plan para aplicar [DESIGN.md](DESIGN.md) a todo el frontend React sin romper la lógica del juego, las pruebas ni la accesibilidad.

## Objetivo

1. Reemplazar la apariencia actual (azul institucional) por el sistema **Crema & Coral** de la referencia.
2. Convertir la vista de inicio en una **landing page** tipo póster que presenta el juego y lleva a la selección de niveles.
3. Restilizar las vistas de juego y resumen con los mismos tokens.
4. Dejar una **skill** en `.agents/skills/` para que futuros componentes respeten el diseño.

## Alcance y archivos

| Paso | Archivos | Detalle |
| --- | --- | --- |
| 1. Assets | `web/assets/imagenes/*.jpg`, `package.json` | Mascota pez coral 3D (hero, auriculares, trofeo). Fuentes `@fontsource/anton` y `@fontsource-variable/inter` (auto-alojadas). |
| 2. Tokens y base | `web/css/base.css` | Nuevas variables (§2–4 de DESIGN.md), reset, tipografía, botones (`primario`, `secundario`, `pill`, `blanco`), foco, utilidades (`.texto-mega`, `.etiqueta`, `.contenedor--ancho`). |
| 3. Landing | `web/css/landing.css`, `web/src/components/landing/*.jsx` | Secciones: `Hero` (mega titular + mascota), `SeccionModos` (polaroids + chips), `SeccionArco` (manifiesto + 3 columnas), `SeccionNiveles` (titular bicolor + texto + mascota), `BurbujaCTA`. |
| 4. Layout global | `web/src/components/Encabezado.jsx`, `PiePagina.jsx`, `App.jsx` | Header sticky con logo + pastillas (Niveles, Ranking, Accesibilidad, Jugar). Footer con links grandes. El panel de accesibilidad pasa a ser desplegable desde el header (`aria-expanded`, `aria-controls`), disponible en todas las vistas. |
| 5. Vistas existentes | `VistaInicio.jsx`, `TablaRanking.jsx`, `VistaJuego.jsx`, `VistaResumen.jsx`, `PanelAccesibilidad.jsx` | Se mantienen IDs, roles ARIA y handlers. Solo cambian clases/markup de presentación. `VistaInicio` incorpora la landing arriba de la grilla de niveles (`#niveles`) y el ranking (`#ranking`). |
| 6. Modos de accesibilidad | `web/css/accesibilidad.css` | Alto contraste redefine los nuevos tokens (negro/amarillo, sin imágenes de fondo, titulares en amarillo). Letra grande escala también `--texto-mega`. Cognitivo oculta adornos y secciones decorativas de la landing. Reduced motion desactiva el flotado de la mascota. |
| 7. Skill | `.agents/skills/diseno-crema-coral/SKILL.md` | Checklist y snippets para crear componentes nuevos con los tokens. |
| 8. Documentación | `README.md` | Mencionar DESIGN.md, la skill y las fuentes. |

## Orden de ejecución

```mermaid
flowchart LR
  A["Assets y fuentes"] --> B["Tokens en base.css"]
  B --> C["Header, footer y panel desplegable"]
  C --> D["Landing (secciones)"]
  D --> E["Restyle juego y resumen"]
  E --> F["Modos de accesibilidad"]
  F --> G["Skill + README"]
  G --> H["Verificación"]
```

## Reglas durante la implementación

- No tocar `web/js/*.js` (lógica + pruebas) salvo necesidad.
- Mantener todos los `id` usados por estilos, pruebas manuales y lectores (`status-live`, `contenido-principal`, `grid-opciones`, etc.).
- Texto normal siempre en `--color-primario` o `--color-texto` (≥ 4,5:1). `--color-display` solo en titulares grandes.
- Mayúsculas vía `text-transform`, nunca escritas a mano.
- Imágenes decorativas con `alt=""`; las informativas con `alt` descriptivo.

## Verificación

1. `npm test` (Vitest) sigue en verde.
2. `npm run build` compila y copia `assets/imagenes` a `dist/`.
3. Revisión visual en `npm run dev`: landing, juego, resumen; en escritorio y móvil (≤ 480 px).
4. Revisión de modos: alto contraste, letra grande, cognitivo, switch, `prefers-reduced-motion`.
5. Navegación completa por teclado (Tab, 1–4, R, flechas) y foco visible en todos los controles.
