/**
 * Carga y validación del contrato de datos compartido (data/niveles.json).
 */

const CAMPOS_NIVEL_OBLIGATORIOS = ['id', 'titulo', 'tipoObjetivo', 'items'];
const CAMPOS_ITEM_OBLIGATORIOS = ['id', 'etiqueta', 'consigna', 'aprendizaje'];

function crearConsignaLocalizada(item, etiquetaTraducida) {
  if (typeof item.consigna !== 'string' || typeof item.etiqueta !== 'string') {
    return item.consigna;
  }

  const etiquetaEscapada = item.etiqueta.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const consignaPlantilla = item.consigna.replace(
    new RegExp(`(^|[^\\p{L}\\p{N}_])${etiquetaEscapada}(?=$|[^\\p{L}\\p{N}_])`, 'iu'),
    '$1{palabra}'
  );
  return consignaPlantilla.replace('{palabra}', etiquetaTraducida);
}

/**
 * Valida la estructura de un nivel individual.
 * @param {unknown} nivel
 * @returns {{ valido: boolean, errores: string[] }}
 */
export function validarNivel(nivel) {
  const errores = [];

  if (!nivel || typeof nivel !== 'object') {
    return { valido: false, errores: ['El nivel debe ser un objeto válido.'] };
  }

  for (const campo of CAMPOS_NIVEL_OBLIGATORIOS) {
    if (!nivel[campo]) {
      errores.push(`Falta el campo obligatorio "${campo}" en el nivel.`);
    }
  }

  const tieneReferencias =
    ['vocabulario', 'completar-palabra', 'como-se-escribe'].includes(nivel.id) &&
    Array.isArray(nivel.palabrasIds) &&
    nivel.palabrasIds.length > 0;

  if (!tieneReferencias && (!Array.isArray(nivel.items) || nivel.items.length === 0)) {
    errores.push(`El nivel "${nivel.id || 'sin-id'}" debe tener al menos un ítem.`);
  } else if (!tieneReferencias) {
    nivel.items.forEach((item, indice) => {
      if (!item || typeof item !== 'object') {
        errores.push(`El ítem #${indice + 1} del nivel "${nivel.id}" no es un objeto válido.`);
        return;
      }
      for (const campo of CAMPOS_ITEM_OBLIGATORIOS) {
        if (!item[campo] || typeof item[campo] !== 'string') {
          errores.push(
            `Falta el campo de texto "${campo}" en el ítem #${indice + 1} del nivel "${nivel.id}".`
          );
        }
      }
    });
  }

  return {
    valido: errores.length === 0,
    errores
  };
}

/**
 * Valida el catálogo completo de niveles.
 * @param {unknown} data
 * @returns {{ valido: boolean, errores: string[], niveles: Array<object> }}
 */
export function validarCatalogoNiveles(data) {
  if (!data || typeof data !== 'object' || !Array.isArray(data.niveles)) {
    return {
      valido: false,
      errores: ['El archivo niveles.json debe contener un arreglo "niveles".'],
      niveles: []
    };
  }

  const errores = [];
  const nivelesValidos = [];

  for (const nivel of data.niveles) {
    const resultado = validarNivel(nivel);
    if (resultado.valido) {
      nivelesValidos.push(nivel);
    } else {
      errores.push(...resultado.errores);
    }
  }

  return {
    valido: errores.length === 0 && nivelesValidos.length > 0,
    errores,
    niveles: nivelesValidos
  };
}

/**
 * Carga niveles desde /data/niveles.json y los valida.
 * @param {string} [url='/data/niveles.json']
 * @returns {Promise<{ version: string, idioma: string, niveles: Array<object> }>}
 */
export function localizarCatalogo(catalogo, idioma) {
  if (!Array.isArray(catalogo)) return [];

  const localizado = catalogo.map((nivel) => {
    if (idioma === 'es') {
      return {
        ...nivel,
        items: nivel.items.map((item) => ({ ...item }))
      };
    }

    return {
      ...nivel,
      items: nivel.items.map((item) => {
        const traduccion = item.traducciones && item.traducciones[idioma];
        if (!traduccion) return { ...item };

        return {
          ...item,
          etiquetaObjetivo: traduccion.etiqueta,
          consigna: crearConsignaLocalizada(item, traduccion.etiqueta),
          ...(Array.isArray(traduccion.erroresOrtograficos)
            ? { erroresOrtograficos: [...traduccion.erroresOrtograficos] }
            : {}),
          audioObjetivo: undefined,
          audioAprendizaje: undefined
        };
      })
    };
  });

  return localizado.map((nivel) => {
    if (nivel.id !== 'completar-palabra') return nivel;

    const items = nivel.items.filter((item) => {
      const palabra = String(item.etiquetaObjetivo || item.etiqueta || '');
      const letras = Array.from(palabra.normalize('NFD').replace(/[\u0300-\u036f]/g, ''));
      return letras.length >= 3 && letras.length <= 6;
    });
    return { ...nivel, items };
  });
}

function normalizarClaveItem(valor) {
  return String(valor || '')
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export function combinarItemsSinDuplicados(itemsExistentes, itemsNuevos) {
  const idsExistentes = new Set();
  const etiquetasExistentes = new Set();
  const nuevos = [];

  const obtenerEtiquetas = (item) =>
    [item.etiqueta, item.etiquetaObjetivo, item.etiqueta_espanol]
      .map(normalizarClaveItem)
      .filter(Boolean);

  for (const item of itemsExistentes) {
    const id = normalizarClaveItem(item.id);
    if (id) idsExistentes.add(id);
    obtenerEtiquetas(item).forEach((etiqueta) => etiquetasExistentes.add(etiqueta));
  }

  for (const item of itemsNuevos) {
    const id = normalizarClaveItem(item.id);
    const etiquetas = obtenerEtiquetas(item);
    if (
      (id && idsExistentes.has(id)) ||
      etiquetas.some((etiqueta) => etiquetasExistentes.has(etiqueta))
    ) {
      continue;
    }

    if (id) idsExistentes.add(id);
    etiquetas.forEach((etiqueta) => etiquetasExistentes.add(etiqueta));
    nuevos.push(item);
  }

  return [...nuevos, ...itemsExistentes];
}

/**
 * Expande las referencias de palabras comunes a los items que consume cada nivel.
 * @param {Array<object>} niveles
 * @param {unknown} palabrasBase
 * @returns {Array<object>}
 */
export function expandirCatalogoComun(niveles, palabrasBase) {
  if (!Array.isArray(palabrasBase?.palabras)) {
    throw new Error('El catálogo común debe contener un arreglo "palabras".');
  }

  const porId = new Map(palabrasBase.palabras.map((palabra) => [palabra.id, palabra]));

  return niveles.map((nivel) => {
    if (!['vocabulario', 'completar-palabra', 'como-se-escribe'].includes(nivel.id)) {
      return nivel;
    }

    const items = (nivel.palabrasIds || [])
      .map((palabraId) => porId.get(palabraId))
      .filter(Boolean)
      .map((palabra) => {
        if (nivel.id === 'vocabulario') {
          const juego = palabra.juegos?.vocabulario;
          const es = typeof juego === 'object' ? juego.es : null;
          return {
            id: palabra.id,
            etiqueta: palabra.es,
            traducciones: {
              en: { etiqueta: palabra.en, ...(juego?.en ? { consigna: juego.en.consigna, pista: juego.en.pista, aprendizaje: juego.en.aprendizaje } : {}) },
              pt: { etiqueta: palabra.pt, ...(juego?.pt ? { consigna: juego.pt.consigna, pista: juego.pt.pista, aprendizaje: juego.pt.aprendizaje } : {}) }
            },
            consigna: es?.consigna || `Elegí la palabra ${palabra.es}`,
            valorVisual: palabra.es,
            simbolo: palabra.emoji || '',
            imagenId: palabra.id,
            pista: es?.pista || 'Palabra cotidiana',
            aprendizaje: es?.aprendizaje || `¡Muy bien! ${palabra.es} es una palabra útil.`,
            audioObjetivo: `assets/audio/vocabulario-${palabra.id}-objetivo.mp3`,
            audioAprendizaje: `assets/audio/vocabulario-${palabra.id}-aprendizaje.mp3`
          };
        }

        if (nivel.id === 'completar-palabra') {
          const juego = palabra.juegos?.['completar-palabra'];
          const es = typeof juego === 'object' ? juego.es : null;
          return {
            id: `comp-${palabra.id}`,
            etiqueta: palabra.es,
            traducciones: {
              en: { etiqueta: palabra.en, ...(juego?.en || {}) },
              pt: { etiqueta: palabra.pt, ...(juego?.pt || {}) }
            },
            consigna: es?.consigna || `Completá la palabra ${palabra.es}`,
            valorVisual: palabra.es,
            simbolo: palabra.emoji || '',
            imagenId: palabra.id,
            descripcionImagen: es?.descripcionImagen || `Ilustración sencilla de ${palabra.es}.`,
            pista: es?.pista || 'Palabra cotidiana',
            descripcionAcierto: es?.descripcionAcierto || `nombra ${palabra.es.toLowerCase()} de forma correcta.`,
            aprendizaje: es?.aprendizaje || `¡Muy bien! ${palabra.es} se escribe correctamente.`,
            audioObjetivo: undefined,
            audioAprendizaje: undefined
          };
        }

        const juego = palabra.juegos?.['como-se-escribe'];
        const es = typeof juego === 'object' ? juego.es : null;
        return {
          id: `ort-${palabra.id}`,
          etiqueta: palabra.es,
          erroresOrtograficos: es?.erroresOrtograficos || [],
          traducciones: {
            en: {
              etiqueta: palabra.en,
              erroresOrtograficos: juego?.en?.erroresOrtograficos || [],
              consigna: juego?.en?.consigna,
              pista: juego?.en?.pista,
              aprendizaje: juego?.en?.aprendizaje
            },
            pt: {
              etiqueta: palabra.pt,
              erroresOrtograficos: juego?.pt?.erroresOrtograficos || [],
              consigna: juego?.pt?.consigna,
              pista: juego?.pt?.pista,
              aprendizaje: juego?.pt?.aprendizaje
            }
          },
          consigna: es?.consigna || `¿Cómo se escribe ${palabra.es}?`,
          valorVisual: palabra.es,
          simbolo: palabra.emoji || '',
          imagenId: palabra.id,
          descripcionImagen: palabra.alt?.es || `Ilustración sencilla de ${palabra.es}.`,
          pista: es?.pista || 'Palabra cotidiana',
          aprendizaje: es?.aprendizaje || `¡Muy bien! ${palabra.es} se escribe correctamente.`
        };
      });

    return { ...nivel, items };
  });
}

export async function cargarNiveles(url = '/data/niveles.json') {
  const [respuesta, respuestaPalabras] = await Promise.all([
    fetch(url, { headers: { Accept: 'application/json' } }),
    fetch('/data/palabras-imagenes.json', { headers: { Accept: 'application/json' } })
  ]);

  if (!respuesta.ok) {
    throw new Error(`No se pudieron cargar los niveles (HTTP ${respuesta.status}).`);
  }
  if (!respuestaPalabras.ok) {
    throw new Error(`No se pudo cargar el catálogo común (HTTP ${respuestaPalabras.status}).`);
  }

  const data = await respuesta.json();
  const palabrasBase = await respuestaPalabras.json();
  const validacion = validarCatalogoNiveles(data);

  if (!validacion.valido) {
    throw new Error(`Error en data/niveles.json: ${validacion.errores.join(' ')}`);
  }

  return {
    version: data.version || '1.0.0',
    idioma: data.idioma || 'es-AR',
    niveles: expandirCatalogoComun(validacion.niveles, palabrasBase)
  };
}

/**
 * Carga el catálogo público de imágenes aprobadas (generadas con Bedrock).
 * Si no existe o falla, devuelve un mapa vacío para usar el respaldo SVG/emoji.
 * @param {string} [url='/assets/imagenes/palabras/catalogo.json']
 * @param {typeof fetch} [fetchImpl=globalThis.fetch]
 * @returns {Promise<Record<string, { archivo: string, version?: number, alt?: Record<string, string> }>>}
 */
export async function cargarCatalogoImagenes(
  url = '/assets/imagenes/palabras/catalogo.json',
  fetchImpl = globalThis.fetch
) {
  if (typeof fetchImpl !== 'function') return {};
  try {
    const respuesta = await fetchImpl(url, {
      headers: { Accept: 'application/json' }
    });
    if (!respuesta.ok) return {};
    const data = await respuesta.json();
    if (!data || typeof data !== 'object' || !data.imagenes || typeof data.imagenes !== 'object') {
      return {};
    }
    return data.imagenes;
  } catch {
    return {};
  }
}
