/**
 * Lógica pura del juego "Reflejos accesibles: aprender jugando".
 * No depende del DOM ni de APIs del navegador para facilitar pruebas unitarias con Vitest.
 */

/**
 * Mezcla una copia de un arreglo usando Fisher-Yates.
 * @template T
 * @param {T[]} lista
 * @param {() => number} [rng=Math.random]
 * @returns {T[]}
 */
export function mezclarLista(lista, rng = Math.random) {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

/**
 * Genera las opciones de una ronda asegurando que el objetivo esté incluido una sola vez.
 * @param {Array<object>} items
 * @param {object} objetivo
 * @param {number} cantidadOpciones
 * @param {() => number} [rng=Math.random]
 * @returns {Array<object>}
 */
export function generarOpcionesRonda(items, objetivo, cantidadOpciones, rng = Math.random) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error('Se necesita al menos un ítem para generar opciones.');
  }
  if (!objetivo || !objetivo.id) {
    throw new Error('El objetivo de la ronda es obligatorio.');
  }

  const limite = Math.max(1, Math.min(cantidadOpciones || items.length, items.length));
  const distractores = mezclarLista(
    items.filter((item) => item.id !== objetivo.id),
    rng
  ).slice(0, limite - 1);

  return mezclarLista([objetivo, ...distractores], rng);
}

/**
 * Crea el estado inicial de una partida a partir de un nivel validado.
 * @param {object} nivel
 * @param {object} [config={}]
 * @param {boolean} [config.modoCognitivo=false]
 * @param {number} [config.opcionesPorRonda]
 * @param {() => number} [rng=Math.random]
 * @returns {object}
 */
export function crearPartida(nivel, config = {}, rng = Math.random) {
  if (!nivel || !Array.isArray(nivel.items) || nivel.items.length === 0) {
    throw new Error('El nivel debe contener al menos un ítem válido.');
  }

  const modoCognitivo = Boolean(config.modoCognitivo);
  const opcionesBase = config.opcionesPorRonda ?? nivel.opcionesPorRonda ?? 4;
  const opcionesPorRonda = modoCognitivo ? Math.min(opcionesBase, 3) : opcionesBase;

  const objetivosOrdenados = mezclarLista(nivel.items, rng);
  const rondas = objetivosOrdenados.map((objetivo, indice) => ({
    numero: indice + 1,
    total: objetivosOrdenados.length,
    objetivo,
    opciones: generarOpcionesRonda(nivel.items, objetivo, opcionesPorRonda, rng)
  }));

  return {
    nivelId: nivel.id,
    nivelTitulo: nivel.titulo,
    tipoObjetivo: nivel.tipoObjetivo,
    modoCognitivo,
    rondas,
    indiceRondaActual: 0,
    aciertos: 0,
    errores: 0,
    intentosRondaActual: 0,
    opcionesDescartadas: [],
    itemsAprendidos: [],
    estado: 'jugando',
    ultimoResultado: null
  };
}

/**
 * Devuelve la ronda activa del estado actual, o null si la partida terminó.
 * @param {object} estado
 * @returns {object|null}
 */
export function obtenerRondaActual(estado) {
  if (!estado || !Array.isArray(estado.rondas)) {
    return null;
  }
  if (estado.indiceRondaActual < 0 || estado.indiceRondaActual >= estado.rondas.length) {
    return null;
  }
  return estado.rondas[estado.indiceRondaActual];
}

/**
 * Evalúa la opción seleccionada por el jugador y retorna un nuevo estado junto al resultado.
 * @param {object} estado
 * @param {string} opcionId
 * @returns {{ estado: object, resultado: object }}
 */
export function evaluarSeleccion(estado, opcionId) {
  if (!estado || estado.estado !== 'jugando') {
    return {
      estado,
      resultado: {
        valido: false,
        motivo: 'ronda_no_activa'
      }
    };
  }

  const ronda = obtenerRondaActual(estado);
  if (!ronda) {
    return {
      estado,
      resultado: {
        valido: false,
        motivo: 'sin_ronda_actual'
      }
    };
  }

  const opcionSeleccionada = ronda.opciones.find((op) => op.id === opcionId);
  if (!opcionSeleccionada) {
    return {
      estado,
      resultado: {
        valido: false,
        motivo: 'opcion_invalida'
      }
    };
  }

  const esAcierto = opcionSeleccionada.id === ronda.objetivo.id;

  if (esAcierto) {
    const esUltimaRonda = estado.indiceRondaActual >= estado.rondas.length - 1;
    const aprendidosActualizados = estado.itemsAprendidos.includes(ronda.objetivo.id)
      ? estado.itemsAprendidos
      : [...estado.itemsAprendidos, ronda.objetivo.id];

    const resultado = {
      valido: true,
      acierto: true,
      objetivo: ronda.objetivo,
      aprendizaje: ronda.objetivo.aprendizaje,
      esUltimaRonda,
      intentosEnRonda: estado.intentosRondaActual + 1
    };

    return {
      estado: {
        ...estado,
        aciertos: estado.aciertos + 1,
        intentosRondaActual: estado.intentosRondaActual + 1,
        itemsAprendidos: aprendidosActualizados,
        estado: 'ronda_resuelta',
        ultimoResultado: resultado
      },
      resultado
    };
  }

  const descartadas = estado.opcionesDescartadas.includes(opcionId)
    ? estado.opcionesDescartadas
    : [...estado.opcionesDescartadas, opcionId];

  const mensaje = estado.modoCognitivo
    ? `Esa opción es ${opcionSeleccionada.etiqueta}. Buscamos ${ronda.objetivo.etiqueta}.`
    : `Elegiste ${opcionSeleccionada.etiqueta}. Probá otra vez: buscamos ${ronda.objetivo.etiqueta}.`;

  const resultado = {
    valido: true,
    acierto: false,
    opcionSeleccionada,
    objetivo: ronda.objetivo,
    mensaje
  };

  return {
    estado: {
      ...estado,
      errores: estado.errores + 1,
      intentosRondaActual: estado.intentosRondaActual + 1,
      opcionesDescartadas: descartadas,
      ultimoResultado: resultado
    },
    resultado
  };
}

/**
 * Avanza a la siguiente ronda o marca la partida como completada si era la última.
 * @param {object} estado
 * @returns {object}
 */
export function avanzarRonda(estado) {
  if (!estado || estado.estado !== 'ronda_resuelta') {
    return estado;
  }

  const siguienteIndice = estado.indiceRondaActual + 1;
  if (siguienteIndice >= estado.rondas.length) {
    return {
      ...estado,
      estado: 'completado',
      ultimoResultado: null
    };
  }

  return {
    ...estado,
    indiceRondaActual: siguienteIndice,
    intentosRondaActual: 0,
    opcionesDescartadas: [],
    estado: 'jugando',
    ultimoResultado: null
  };
}

/**
 * Resume las métricas finales de una partida.
 * @param {object} estado
 * @returns {{ nivelId: string, nivelTitulo: string, aciertos: number, errores: number, totalRondas: number, itemsAprendidos: string[] }}
 */
export function obtenerResumenPartida(estado) {
  return {
    nivelId: estado.nivelId,
    nivelTitulo: estado.nivelTitulo,
    aciertos: estado.aciertos,
    errores: estado.errores,
    totalRondas: estado.rondas.length,
    itemsAprendidos: [...estado.itemsAprendidos]
  };
}
