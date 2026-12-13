/**
 * Retroalimentación háptica con Vibration API para dispositivos móviles
 * en modalidad de baja visión (sin impacto en navegadores de escritorio).
 */

export const PATRONES_VIBRACION = {
  acierto: [60, 45, 90],
  error: [140],
  foco: [25]
};

/**
 * Verifica si el navegador soporta Vibration API.
 * @param {Navigator | undefined} [nav]
 * @returns {boolean}
 */
export function soportaVibracion(nav = typeof navigator !== 'undefined' ? navigator : undefined) {
  return Boolean(nav && typeof nav.vibrate === 'function');
}

/**
 * Ejecuta una vibración breve según el tipo de evento si la preferencia está activa.
 * @param {'acierto' | 'error' | 'foco'} tipo
 * @param {{ habilitado?: boolean, nav?: Navigator }} [opciones]
 * @returns {{ ejecutado: boolean, patron: number[] }}
 */
export function vibrar(tipo, opciones = {}) {
  const {
    habilitado = false,
    nav = typeof navigator !== 'undefined' ? navigator : undefined
  } = opciones;

  const patron = PATRONES_VIBRACION[tipo] || PATRONES_VIBRACION.foco;
  if (!habilitado || !soportaVibracion(nav)) {
    return { ejecutado: false, patron };
  }

  try {
    const ok = nav.vibrate(patron);
    return { ejecutado: Boolean(ok), patron };
  } catch {
    return { ejecutado: false, patron };
  }
}
