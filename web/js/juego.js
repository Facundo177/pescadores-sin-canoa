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

const POOL_LETRAS_DISTRACTORAS = [
  'A', 'E', 'I', 'O', 'U', 'L', 'M', 'P', 'R', 'S', 'T', 'N', 'C', 'D', 'G', 'B', 'V', 'F'
];

function normalizarLetra(letra) {
  return String(letra || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase();
}

/**
 * Genera opciones de letras para completar un hueco específico de la palabra.
 * @param {string} letraCorrecta
 * @param {number} cantidadOpciones
 * @param {() => number} [rng=Math.random]
 * @returns {Array<object>}
 */
export function generarOpcionesLetra(letraCorrecta, cantidadOpciones = 4, rng = Math.random) {
  const correcta = normalizarLetra(letraCorrecta);
  if (!correcta) {
    throw new Error('La letra correcta es obligatoria.');
  }

  const limite = Math.max(2, Math.min(cantidadOpciones || 4, POOL_LETRAS_DISTRACTORAS.length));
  const candidatas = POOL_LETRAS_DISTRACTORAS.filter((l) => l !== correcta);
  const distractoras = mezclarLista(candidatas, rng).slice(0, limite - 1);

  return mezclarLista([correcta, ...distractoras], rng).map((letra) => ({
    id: `letra-${letra}`,
    etiqueta: letra,
    letra,
    valorVisual: letra
  }));
}

/**
 * Construye los huecos progresivos de una palabra para el modo "Completar palabra".
 * @param {object} objetivo
 * @param {number} cantidadOpciones
 * @param {boolean} modoCognitivo
 * @param {() => number} [rng=Math.random]
 */
export function generarPasosCompletarPalabra(
  objetivo,
  cantidadOpciones = 4,
  modoCognitivo = false,
  rng = Math.random
) {
  const palabraObjetivo = String(objetivo?.etiquetaObjetivo || objetivo?.etiqueta || '').trim();
  const caracteres = Array.from(palabraObjetivo).map((c) => c.toUpperCase());
  const indicesLetras = [];

  caracteres.forEach((c, idx) => {
    if (/[A-ZÁÉÍÓÚÜÑÇÃÕÂÊÔ]/.test(c)) {
      indicesLetras.push(idx);
    }
  });

  if (indicesLetras.length === 0) {
    throw new Error(`El ítem "${objetivo?.id || 'sin-id'}" no contiene letras válidas para completar.`);
  }

  const cantidadHuecos = modoCognitivo
    ? 1
    : indicesLetras.length <= 4
      ? Math.min(2, indicesLetras.length)
      : Math.min(3, Math.max(2, Math.floor(indicesLetras.length / 2)));

  const candidatos =
    indicesLetras.length > cantidadHuecos ? indicesLetras.slice(1) : indicesLetras;
  const huecos = mezclarLista(candidatos, rng)
    .slice(0, cantidadHuecos)
    .sort((a, b) => a - b);

  const pasosHuecos = huecos.map((indiceCaracter) => {
    const letraCorrecta = normalizarLetra(caracteres[indiceCaracter]);
    return {
      indiceCaracter,
      letraCorrecta,
      letraMostrada: caracteres[indiceCaracter],
      opciones: generarOpcionesLetra(letraCorrecta, cantidadOpciones, rng)
    };
  });

  return {
    palabraObjetivo,
    caracteres,
    huecos,
    pasosHuecos
  };
}

/**
 * Genera las opciones de una ronda asegurando que el objetivo esté incluido una sola vez.
 * @param {Array<object>} items
 * @param {object} objetivo
 * @param {number} cantidadOpciones
 * @param {() => number} [rng=Math.random]
 * @param {string} [tipoObjetivo='palabra']
 * @returns {Array<object>}
 */
export function generarOpcionesRonda(
  items,
  objetivo,
  cantidadOpciones,
  rng = Math.random,
  tipoObjetivo = 'palabra'
) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error('Se necesita al menos un ítem para generar opciones.');
  }
  if (!objetivo || !objetivo.id) {
    throw new Error('El objetivo de la ronda es obligatorio.');
  }

  if (
    tipoObjetivo === 'ortografia' &&
    Array.isArray(objetivo.erroresOrtograficos) &&
    objetivo.erroresOrtograficos.length > 0
  ) {
    const etiquetaCorrecta = objetivo.etiquetaObjetivo || objetivo.etiqueta;
    const limite = Math.max(
      2,
      Math.min(cantidadOpciones || 4, objetivo.erroresOrtograficos.length + 1)
    );
    const opcionCorrecta = {
      ...objetivo,
      etiqueta: etiquetaCorrecta,
      valorVisual: etiquetaCorrecta,
      esCorrecta: true
    };
    const distractores = mezclarLista(objetivo.erroresOrtograficos, rng)
      .slice(0, limite - 1)
      .map((textoMal, idx) => ({
        id: `${objetivo.id}__err_${idx}`,
        etiqueta: textoMal,
        valorVisual: textoMal,
        esCorrecta: false
      }));

    return mezclarLista([opcionCorrecta, ...distractores], rng);
  }

  const limite = Math.max(1, Math.min(cantidadOpciones || items.length, items.length));
  const distractores = mezclarLista(
    items.filter((item) => item.id !== objetivo.id),
    rng
  ).slice(0, limite - 1);

  return mezclarLista([objetivo, ...distractores], rng);
}

export const OPCIONES_CANTIDAD_RONDAS = [6, 9, 12];

export function obtenerOpcionesCantidadRondas(cantidadItems) {
  const total = Number.isFinite(cantidadItems) ? cantidadItems : 0;
  if (total <= 0) return [];
  if (total < 6) return [total];
  const disponibles = OPCIONES_CANTIDAD_RONDAS.filter((cantidad) => cantidad <= total);
  return disponibles.length > 0 ? disponibles : [total];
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

  const opcionesRondas = obtenerOpcionesCantidadRondas(nivel.items.length);
  const solicitadas = Number(config.cantidadRondas);
  const cantidadRondas =
    opcionesRondas.includes(solicitadas)
      ? solicitadas
      : (opcionesRondas[opcionesRondas.length - 1] ?? nivel.items.length);
  const tieneLotesGenerados = nivel.items.some((item) => Number.isInteger(item.loteGeneracion));
  let objetivosOrdenados;

  if (!tieneLotesGenerados) {
    objetivosOrdenados = mezclarLista(nivel.items, rng).slice(0, cantidadRondas);
  } else {
    const itemsPorLote = new Map();
    for (const item of nivel.items) {
      const lote = Number.isInteger(item.loteGeneracion) ? item.loteGeneracion : 0;
      const itemsDelLote = itemsPorLote.get(lote) || [];
      itemsDelLote.push(item);
      itemsPorLote.set(lote, itemsDelLote);
    }

    const seleccionados = [];
    const lotesOrdenados = [...itemsPorLote.entries()].sort(([loteA], [loteB]) => loteB - loteA);
    for (const [, itemsDelLote] of lotesOrdenados) {
      const restantes = cantidadRondas - seleccionados.length;
      if (restantes <= 0) break;
      seleccionados.push(...mezclarLista(itemsDelLote, rng).slice(0, restantes));
    }
    objetivosOrdenados = mezclarLista(seleccionados, rng);
  }
  const rondas = objetivosOrdenados.map((objetivo, indice) => {
    if (nivel.tipoObjetivo === 'completar') {
      const estructura = generarPasosCompletarPalabra(
        objetivo,
        opcionesPorRonda,
        modoCognitivo,
        rng
      );
      return {
        numero: indice + 1,
        total: objetivosOrdenados.length,
        objetivo,
        ...estructura,
        opciones: estructura.pasosHuecos[0]?.opciones || []
      };
    }

    return {
      numero: indice + 1,
      total: objetivosOrdenados.length,
      objetivo,
      opciones: generarOpcionesRonda(
        nivel.items,
        objetivo,
        opcionesPorRonda,
        rng,
        nivel.tipoObjetivo
      )
    };
  });

  return {
    nivelId: nivel.id,
    nivelTitulo: nivel.titulo,
    tipoObjetivo: nivel.tipoObjetivo,
    modoCognitivo,
    rondas,
    indiceRondaActual: 0,
    indiceHuecoActual: 0,
    huecosCompletados: [],
    aciertos: 0,
    errores: 0,
    intentosRondaActual: 0,
    opcionesDescartadas: [],
    itemsAprendidos: [],
    estado: 'jugando',
    ultimoResultado: null,
    iniciadoEn: Date.now(),
    tiempoInicioRonda: Date.now(),
    tiempoRondas: [],
    aciertosEnPrimerIntento: 0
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
 * Devuelve las opciones activas de la ronda (adaptado al hueco actual en "completar").
 * @param {object} estado
 * @returns {Array<object>}
 */
export function obtenerOpcionesActivas(estado) {
  const ronda = obtenerRondaActual(estado);
  if (!ronda) return [];
  if (estado.tipoObjetivo === 'completar' && Array.isArray(ronda.pasosHuecos)) {
    const paso = ronda.pasosHuecos[estado.indiceHuecoActual];
    return paso ? paso.opciones : [];
  }
  return ronda.opciones || [];
}

function evaluarSeleccionCompletar(estado, ronda, opcionId) {
  const pasoActual = ronda.pasosHuecos?.[estado.indiceHuecoActual];
  if (!pasoActual) {
    return {
      estado,
      resultado: { valido: false, motivo: 'sin_paso_actual' }
    };
  }

  const opcionSeleccionada = pasoActual.opciones.find((op) => op.id === opcionId);
  if (!opcionSeleccionada) {
    return {
      estado,
      resultado: { valido: false, motivo: 'opcion_invalida' }
    };
  }

  const esAcierto = opcionSeleccionada.letra === pasoActual.letraCorrecta;

  if (!esAcierto) {
    const descartadas = estado.opcionesDescartadas.includes(opcionId)
      ? estado.opcionesDescartadas
      : [...estado.opcionesDescartadas, opcionId];
    const mensaje = estado.modoCognitivo
      ? `La letra ${opcionSeleccionada.letra} no va ahí. Probá otra letra.`
      : `Elegiste la letra ${opcionSeleccionada.letra}. Probá otra opción para completar ${ronda.palabraObjetivo.length} letras.`;

    const resultado = {
      valido: true,
      acierto: false,
      rondaCompletada: false,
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

  const huecosActualizados = [...(estado.huecosCompletados || []), pasoActual.indiceCaracter];
  const siguienteHueco = estado.indiceHuecoActual + 1;
  const palabraCompleta = siguienteHueco >= ronda.pasosHuecos.length;

  if (!palabraCompleta) {
    const resultado = {
      valido: true,
      acierto: true,
      rondaCompletada: false,
      letraCompletada: pasoActual.letraMostrada,
      objetivo: ronda.objetivo,
      mensaje: `¡Bien! Pusiste la letra ${pasoActual.letraMostrada}. Ahora completá la siguiente letra.`
    };

    return {
      estado: {
        ...estado,
        indiceHuecoActual: siguienteHueco,
        huecosCompletados: huecosActualizados,
        intentosRondaActual: estado.intentosRondaActual + 1,
        opcionesDescartadas: [],
        ultimoResultado: resultado
      },
      resultado
    };
  }

  const esUltimaRonda = estado.indiceRondaActual >= estado.rondas.length - 1;
  const aprendidosActualizados = estado.itemsAprendidos.includes(ronda.objetivo.id)
    ? estado.itemsAprendidos
    : [...estado.itemsAprendidos, ronda.objetivo.id];

  const tiempoRonda = Math.round((Date.now() - (estado.tiempoInicioRonda ?? Date.now())) / 1000);
  const esPrimerIntento = estado.intentosRondaActual === ronda.pasosHuecos.length - 1;

  const resultado = {
    valido: true,
    acierto: true,
    rondaCompletada: true,
    objetivo: ronda.objetivo,
    aprendizaje: ronda.objetivo.aprendizaje,
    esUltimaRonda,
    intentosEnRonda: estado.intentosRondaActual + 1
  };

  return {
    estado: {
      ...estado,
      huecosCompletados: huecosActualizados,
      aciertos: estado.aciertos + 1,
      aciertosEnPrimerIntento: estado.aciertosEnPrimerIntento + (esPrimerIntento ? 1 : 0),
      intentosRondaActual: estado.intentosRondaActual + 1,
      tiempoRondas: [...(estado.tiempoRondas || []), tiempoRonda],
      itemsAprendidos: aprendidosActualizados,
      estado: 'ronda_resuelta',
      ultimoResultado: resultado
    },
    resultado
  };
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

  if (estado.tipoObjetivo === 'completar') {
    return evaluarSeleccionCompletar(estado, ronda, opcionId);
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

    const tiempoRonda = Math.round((Date.now() - (estado.tiempoInicioRonda ?? Date.now())) / 1000);
    const esPrimerIntento = estado.intentosRondaActual === 0;

    const resultado = {
      valido: true,
      acierto: true,
      rondaCompletada: true,
      objetivo: ronda.objetivo,
      aprendizaje: ronda.objetivo.aprendizaje,
      esUltimaRonda,
      intentosEnRonda: estado.intentosRondaActual + 1
    };

    return {
      estado: {
        ...estado,
        aciertos: estado.aciertos + 1,
        aciertosEnPrimerIntento: estado.aciertosEnPrimerIntento + (esPrimerIntento ? 1 : 0),
        intentosRondaActual: estado.intentosRondaActual + 1,
        tiempoRondas: [...(estado.tiempoRondas || []), tiempoRonda],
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

  let mensaje;
  if (estado.tipoObjetivo === 'ortografia') {
    mensaje = estado.modoCognitivo
      ? `"${opcionSeleccionada.etiqueta}" no está bien escrita. Probá otra.`
      : `"${opcionSeleccionada.etiqueta}" tiene un error de escritura. Observá la imagen y probá otra opción.`;
  } else {
    mensaje = estado.modoCognitivo
      ? `Esa opción es ${opcionSeleccionada.etiqueta}. Buscamos ${ronda.objetivo.etiqueta}.`
      : `Elegiste ${opcionSeleccionada.etiqueta}. Probá otra vez: buscamos ${ronda.objetivo.etiqueta}.`;
  }

  const resultado = {
    valido: true,
    acierto: false,
    rondaCompletada: false,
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
    indiceHuecoActual: 0,
    huecosCompletados: [],
    intentosRondaActual: 0,
    opcionesDescartadas: [],
    tiempoInicioRonda: Date.now(),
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
  const duracionSeg = estado.iniciadoEn
    ? Math.round((Date.now() - estado.iniciadoEn) / 1000)
    : null;
  const tiempoRondas = estado.tiempoRondas || [];
  const duracionSumaSeg = tiempoRondas.length ? tiempoRondas.reduce((a, b) => a + b, 0) : duracionSeg;
  return {
    nivelId: estado.nivelId,
    nivelTitulo: estado.nivelTitulo,
    aciertos: estado.aciertosEnPrimerIntento ?? estado.aciertos,
    aciertosTotal: estado.aciertos,
    errores: estado.errores,
    totalRondas: estado.rondas.length,
    itemsAprendidos: [...estado.itemsAprendidos],
    duracionSeg: duracionSumaSeg
  };
}
