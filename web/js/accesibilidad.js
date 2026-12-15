/**
 * Gestión de preferencias y modalidades de accesibilidad:
 * - Visual (alto contraste, letra grande, lectura por voz)
 * - Motriz (modo un botón / switch con escaneo secuencial y velocidad configurable)
 * - Cognitiva (lenguaje simple, una instrucción por vez, sin temporizador)
 * - Temporizador opcional (desactivado por defecto)
 */

const STORAGE_KEY = 'reflejos_accesibles_preferencias_v1';

export const PREFERENCIAS_POR_DEFECTO = {
  altoContraste: false,
  letraGrande: false,
  lecturaVoz: true,
  vibracionBajaVision: false,
  modoPictografico: false,
  modoSwitch: false,
  velocidadEscaneoMs: 2200,
  modoCognitivo: false,
  temporizadorActivo: false,
  duracionTemporizadorSeg: 0,
  cantidadRondas: 6,
  idiomaContenido: 'es'
};

/**
 * Normaliza preferencias asegurando reglas de accesibilidad (ej. modo cognitivo sin temporizador).
 * @param {Partial<typeof PREFERENCIAS_POR_DEFECTO>} raw
 * @returns {typeof PREFERENCIAS_POR_DEFECTO}
 */
export function normalizarPreferencias(raw = {}) {
  const combinadas = {
    ...PREFERENCIAS_POR_DEFECTO,
    ...(raw && typeof raw === 'object' ? raw : {})
  };

  combinadas.altoContraste = Boolean(combinadas.altoContraste);
  combinadas.letraGrande = Boolean(combinadas.letraGrande);
  combinadas.lecturaVoz = Boolean(combinadas.lecturaVoz);
  combinadas.vibracionBajaVision = Boolean(combinadas.vibracionBajaVision);
  combinadas.modoPictografico = Boolean(combinadas.modoPictografico);
  combinadas.modoSwitch = Boolean(combinadas.modoSwitch);
  combinadas.modoCognitivo = Boolean(combinadas.modoCognitivo);

  const velocidad = Number(combinadas.velocidadEscaneoMs);
  combinadas.velocidadEscaneoMs = [1500, 2200, 3200].includes(velocidad) ? velocidad : 2200;

  const duracionTemporizador = Number(combinadas.duracionTemporizadorSeg);
  combinadas.duracionTemporizadorSeg = [0, 10, 20, 30].includes(duracionTemporizador)
    ? duracionTemporizador
    : (combinadas.temporizadorActivo ? 20 : 0);
  combinadas.temporizadorActivo =
    combinadas.duracionTemporizadorSeg > 0 && !combinadas.modoCognitivo;

  combinadas.idiomaContenido = ['es', 'en', 'pt'].includes(combinadas.idiomaContenido)
    ? combinadas.idiomaContenido
    : 'es';

  combinadas.cantidadRondas = [6, 9, 12].includes(Number(combinadas.cantidadRondas))
    ? Number(combinadas.cantidadRondas)
    : 6;

  // Regla de accesibilidad cognitiva: nunca forzar temporizador activo.
  if (combinadas.modoCognitivo) {
    combinadas.temporizadorActivo = false;
  }

  return combinadas;
}

/**
 * Carga preferencias guardadas en localStorage.
 * @returns {typeof PREFERENCIAS_POR_DEFECTO}
 */
export function cargarPreferencias() {
  try {
    const guardado = window.localStorage.getItem(STORAGE_KEY);
    if (!guardado) {
      return { ...PREFERENCIAS_POR_DEFECTO };
    }
    return normalizarPreferencias(JSON.parse(guardado));
  } catch {
    return { ...PREFERENCIAS_POR_DEFECTO };
  }
}

/**
 * Guarda preferencias en localStorage.
 * @param {typeof PREFERENCIAS_POR_DEFECTO} prefs
 * @returns {typeof PREFERENCIAS_POR_DEFECTO}
 */
export function guardarPreferencias(prefs) {
  const normalizadas = normalizarPreferencias(prefs);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(normalizadas));
  } catch {
    // Si localStorage está bloqueado, el juego sigue funcionando en memoria.
  }
  return normalizadas;
}

/**
 * Aplica clases y atributos al elemento raíz del documento para los estilos accesibles.
 * @param {typeof PREFERENCIAS_POR_DEFECTO} prefs
 * @param {HTMLElement} [root=document.documentElement]
 */
export function aplicarPreferenciasDOM(prefs, root = document.documentElement) {
  if (!root) return;
  root.classList.toggle('pref-alto-contraste', Boolean(prefs.altoContraste));
  root.classList.toggle('pref-letra-grande', Boolean(prefs.letraGrande));
  root.classList.toggle('pref-modo-pictografico', Boolean(prefs.modoPictografico));
  root.classList.toggle('pref-modo-switch', Boolean(prefs.modoSwitch));
  root.classList.toggle('pref-modo-cognitivo', Boolean(prefs.modoCognitivo));
}
