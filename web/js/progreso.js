/**
 * Persistencia de progreso del jugador en localStorage (sin backend en el MVP).
 */

const STORAGE_KEY = 'reflejos_accesibles_progreso_v1';

/**
 * Carga todo el progreso guardado.
 * @param {Storage} [storage]
 * @returns {{ niveles: Record<string, object> }}
 */
export function cargarProgreso(storage = typeof window !== 'undefined' ? window.localStorage : null) {
  if (!storage) {
    return { niveles: {} };
  }
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) {
      return { niveles: {} };
    }
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || typeof parsed.niveles !== 'object') {
      return { niveles: {} };
    }
    return parsed;
  } catch {
    return { niveles: {} };
  }
}

/**
 * Guarda el resultado de una partida completada para un nivel.
 * @param {object} resumen
 * @param {Storage} [storage]
 * @returns {{ niveles: Record<string, object> }}
 */
export function registrarResultadoNivel(
  resumen,
  storage = typeof window !== 'undefined' ? window.localStorage : null
) {
  const progreso = cargarProgreso(storage);
  const previo = progreso.niveles[resumen.nivelId] || {
    jugadas: 0,
    completadas: 0,
    mejorAciertos: 0,
    totalRondas: resumen.totalRondas,
    itemsAprendidos: []
  };

  const itemsUnicos = Array.from(
    new Set([...(previo.itemsAprendidos || []), ...(resumen.itemsAprendidos || [])])
  );

  progreso.niveles[resumen.nivelId] = {
    jugadas: previo.jugadas + 1,
    completadas: previo.completadas + 1,
    mejorAciertos: Math.max(previo.mejorAciertos, resumen.aciertos),
    ultimoPuntaje: resumen.aciertos,
    ultimoErrores: resumen.errores,
    totalRondas: resumen.totalRondas,
    itemsAprendidos: itemsUnicos,
    ultimaFechaISO: new Date().toISOString()
  };

  if (storage) {
    try {
      storage.setItem(STORAGE_KEY, JSON.stringify(progreso));
    } catch {
      // Ignorar si el almacenamiento está lleno o restringido
    }
  }

  return progreso;
}

/**
 * Obtiene el progreso guardado para un nivel específico.
 * @param {string} nivelId
 * @param {Storage} [storage]
 * @returns {object|null}
 */
export function obtenerProgresoNivel(
  nivelId,
  storage = typeof window !== 'undefined' ? window.localStorage : null
) {
  const progreso = cargarProgreso(storage);
  return progreso.niveles[nivelId] || null;
}

/**
 * Borra el progreso guardado.
 * @param {Storage} [storage]
 */
export function reiniciarProgreso(
  storage = typeof window !== 'undefined' ? window.localStorage : null
) {
  if (!storage) return;
  try {
    storage.removeItem(STORAGE_KEY);
  } catch {
    // Ignorar errores de almacenamiento
  }
}
