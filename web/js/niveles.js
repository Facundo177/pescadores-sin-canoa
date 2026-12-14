/**
 * Carga y validación del contrato de datos compartido (data/niveles.json).
 */

const CAMPOS_NIVEL_OBLIGATORIOS = ['id', 'titulo', 'tipoObjetivo', 'items'];
const CAMPOS_ITEM_OBLIGATORIOS = ['id', 'etiqueta', 'consigna', 'aprendizaje'];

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

  if (!Array.isArray(nivel.items) || nivel.items.length === 0) {
    errores.push(`El nivel "${nivel.id || 'sin-id'}" debe tener al menos un ítem.`);
  } else {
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
  if (!Array.isArray(catalogo) || idioma === 'es') {
    return catalogo.map((nivel) => ({
      ...nivel,
      items: nivel.items.map((item) => ({ ...item }))
    }));
  }

  return catalogo.map((nivel) => ({
    ...nivel,
    items: nivel.items.map((item) => {
      const traduccion = item.traducciones && item.traducciones[idioma];
      if (!traduccion) return { ...item };

      const consignaLocalizada =
        typeof item.consigna === 'string'
          ? item.consigna.replace(item.etiqueta, traduccion.etiqueta)
          : item.consigna;

      return {
        ...item,
        etiquetaObjetivo: traduccion.etiqueta,
        consigna: consignaLocalizada,
        ...(Array.isArray(traduccion.erroresOrtograficos)
          ? { erroresOrtograficos: [...traduccion.erroresOrtograficos] }
          : {}),
        audioObjetivo: undefined,
        audioAprendizaje: undefined
      };
    })
  }));
}

export async function cargarNiveles(url = '/data/niveles.json') {
  const respuesta = await fetch(url, {
    headers: { Accept: 'application/json' }
  });

  if (!respuesta.ok) {
    throw new Error(`No se pudieron cargar los niveles (HTTP ${respuesta.status}).`);
  }

  const data = await respuesta.json();
  const validacion = validarCatalogoNiveles(data);

  if (!validacion.valido) {
    throw new Error(`Error en data/niveles.json: ${validacion.errores.join(' ')}`);
  }

  return {
    version: data.version || '1.0.0',
    idioma: data.idioma || 'es-AR',
    niveles: validacion.niveles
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
