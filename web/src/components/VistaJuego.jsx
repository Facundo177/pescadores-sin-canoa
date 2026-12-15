import { useCallback, useEffect, useRef, useState } from 'react';
import { obtenerOpcionesActivas, obtenerRondaActual } from '../../js/juego.js';
import { vibrar } from '../../js/haptica.js';
import { hablar, hablarSecuencia, detenerVoz } from '../../js/voz.js';
import { IlustracionPalabra } from './IlustracionPalabra.jsx';

function deletrearParaLector(texto) {
  return Array.from(String(texto || ''))
    .filter((c) => c.trim().length > 0)
    .join(', ');
}

function describirHuecosParaLector(ronda, huecosCompletados = []) {
  if (!ronda || !Array.isArray(ronda.caracteres)) return '';
  const huecosSet = new Set(ronda.huecos || []);
  const completadosSet = new Set(huecosCompletados);
  return ronda.caracteres
    .map((letra, idx) => {
      if (!huecosSet.has(idx) || completadosSet.has(idx)) {
        return letra;
      }
      return 'espacio';
    })
    .join(', ');
}

const PLANTILLAS_ACIERTO = {
  color: '¡Muy bien! Elegiste {palabra}. {descripcion}',
  palabra: '¡Bien hecho! La palabra correcta es {palabra}. {descripcion}',
  letra: '¡Muy bien! Elegiste la letra {palabra}. {descripcion}',
  numero: '¡Genial! Elegiste el número {palabra}. {descripcion}',
  completar: '¡Bien hecho! {palabra} se escribe {letras} y {descripcion}',
  ortografia: '¡Correcto! La forma bien escrita es {palabra}.'
};

const DESCRIPCIONES_ACIERTO_FALLBACK = {
  color: 'Es un color que podemos reconocer en nuestro entorno.',
  palabra: 'Es una palabra nueva para aprender.',
  letra: 'Es una letra que ayuda a formar palabras.',
  numero: 'Representa una cantidad que podemos contar.',
  completar: 'es una palabra nueva para aprender.'
};

export function crearMensajeAcierto(tipoObjetivo, objetivo, aprendizaje) {
  const plantilla = PLANTILLAS_ACIERTO[tipoObjetivo];
  if (!plantilla) {
    throw new Error(`No hay una plantilla de acierto para "${tipoObjetivo}".`);
  }

  const palabra = String(objetivo?.etiquetaObjetivo || objetivo?.etiqueta || '').trim();
  const letras = Array.from(palabra.toLocaleUpperCase()).join('-');
  const descripcion =
    tipoObjetivo === 'completar'
      ? objetivo?.descripcionAcierto || DESCRIPCIONES_ACIERTO_FALLBACK.completar
      : String(objetivo?.descripcionAcierto || aprendizaje || '')
          .replace(/^¡[^!]+!\s*/, '')
          .trim() || DESCRIPCIONES_ACIERTO_FALLBACK[tipoObjetivo] || '';

  return plantilla.replace(/\{(\w+)\}/g, (_coincidencia, clave) =>
    String({ palabra, letras, descripcion }[clave] ?? '')
  );
}

function crearSegmentosVozAcierto(mensaje, palabra, tipoObjetivo, idioma) {
  if (idioma === 'es') return [{ texto: mensaje, idioma: 'es' }];

  const partesTraducidas = [
    { texto: palabra, idioma },
    ...(tipoObjetivo === 'completar'
      ? [{ texto: Array.from(palabra.toLocaleUpperCase()).join('-'), idioma }]
      : [])
  ];
  const segmentos = [];
  let cursor = 0;

  for (const parte of partesTraducidas) {
    const indice = mensaje.indexOf(parte.texto, cursor);
    if (indice < 0) continue;
    if (indice > cursor) segmentos.push({ texto: mensaje.slice(cursor, indice), idioma: 'es' });
    segmentos.push(parte);
    cursor = indice + parte.texto.length;
  }

  if (cursor < mensaje.length) segmentos.push({ texto: mensaje.slice(cursor), idioma: 'es' });
  return segmentos.filter((segmento) => segmento.texto.trim());
}

export function VistaJuego({
  partida,
  preferencias,
  catalogoImagenes = {},
  onSeleccionarOpcion,
  onAvanzarRonda,
  onVolverInicio,
  onAnunciar
}) {
  const ronda = obtenerRondaActual(partida);
  const opcionesActivas = obtenerOpcionesActivas(partida);
  const esCompletar = partida?.tipoObjetivo === 'completar';
  const esOrtografia = partida?.tipoObjetivo === 'ortografia';
  const [feedback, setFeedback] = useState(null);
  const [segundosRestantes, setSegundosRestantes] = useState(preferencias.duracionTemporizadorSeg);
  const [switchIndice, setSwitchIndice] = useState(0);

  const gridRef = useRef(null);
  const btnSiguienteRef = useRef(null);
  const btnRepetirVozRef = useRef(null);

  const timerActivo =
    preferencias.temporizadorActivo &&
    !preferencias.modoCognitivo &&
    partida.estado === 'jugando';

  const mostrarFeedback = useCallback(
    (nuevoFeedback) => {
      setFeedback(nuevoFeedback);
      if (nuevoFeedback) {
        onAnunciar(`${nuevoFeedback.titulo}. ${nuevoFeedback.texto}`);
      }
    },
    [onAnunciar]
  );

  const hablarConsigna = useCallback(
    (habilitado = preferencias.lecturaVoz) => {
      if (!ronda) return Promise.resolve({ metodo: 'silencio' });

      const idioma = preferencias.idiomaContenido;
      const etiquetaObjetivo = ronda.objetivo.etiquetaObjetivo || ronda.objetivo.etiqueta;

      if (esOrtografia) {
        return hablarSecuencia({
          segmentos: [
            { texto: 'Observá la imagen. ¿Cómo se escribe', idioma: 'es' },
            { texto: etiquetaObjetivo, idioma }
          ],
          audioUrl: idioma === 'es' ? ronda.objetivo.audioObjetivo : undefined,
          habilitado
        });
      }

      if (esCompletar) {
        return hablarSecuencia({
          segmentos: [
            { texto: 'Completá la palabra', idioma: 'es' },
            { texto: etiquetaObjetivo, idioma }
          ],
          audioUrl: idioma === 'es' ? ronda.objetivo.audioObjetivo : undefined,
          habilitado
        });
      }

      if (idioma === 'es') {
        return hablar({
          texto: ronda.objetivo.consigna,
          audioUrl: ronda.objetivo.audioObjetivo,
          habilitado,
          idioma: 'es'
        });
      }

      const instruccion = ronda.objetivo.consigna
        .replace(etiquetaObjetivo, '')
        .replace(/[\s:;,.-]+$/, '')
        .trim();

      return hablarSecuencia({
        segmentos: [
          { texto: instruccion, idioma: 'es' },
          { texto: etiquetaObjetivo, idioma }
        ],
        habilitado
      });
    },
    [ronda, preferencias.idiomaContenido, preferencias.lecturaVoz, esOrtografia, esCompletar]
  );

  // Al iniciar una ronda, leer la instrucción y pronunciar el objetivo en su idioma.
  useEffect(() => {
    if (!ronda || partida.estado !== 'jugando') return;

    setFeedback(null);
    setSegundosRestantes(preferencias.duracionTemporizadorSeg);

    const altObjetivo =
      catalogoImagenes?.[ronda.objetivo.imagenId]?.alt?.[preferencias.idiomaContenido] ||
      catalogoImagenes?.[ronda.objetivo.imagenId]?.alt?.es ||
      ronda.objetivo.descripcionImagen ||
      '';

    const timerVoz = window.setTimeout(() => {
      hablarConsigna();
    }, 0);
    const anuncioInicial = esOrtografia
      ? `Ronda ${ronda.numero} de ${ronda.total}. Observá la imagen. ${altObjetivo} ¿Cómo se escribe esta palabra?`
      : esCompletar
        ? `Ronda ${ronda.numero} de ${ronda.total}. Completá la palabra: ${describirHuecosParaLector(ronda, [])}.`
        : `Ronda ${ronda.numero} de ${ronda.total}. ${ronda.objetivo.consigna}`;
    onAnunciar(anuncioInicial);

    if (!preferencias.modoSwitch && gridRef.current) {
      const primeraOpcion = gridRef.current.querySelector('button.opcion-btn');
      if (primeraOpcion) primeraOpcion.focus();
    }

    return () => {
      window.clearTimeout(timerVoz);
      detenerVoz();
    };
  }, [
    partida.rondaActual,
    partida.indiceRondaActual,
    partida.nivelId,
    partida.estado,
    ronda,
    preferencias.duracionTemporizadorSeg,
    hablarConsigna,
    onAnunciar,
    preferencias.modoSwitch,
    esOrtografia,
    esCompletar,
    catalogoImagenes,
    preferencias.idiomaContenido
  ]);

  // Temporizador opcional
  useEffect(() => {
    if (!timerActivo || !ronda) return;

    const intervalId = window.setInterval(() => {
      setSegundosRestantes((prev) => {
        if (document.hidden) return prev;
        const siguiente = prev - 1;
        if (siguiente === 5) {
          const aviso = 'Quedan 5 segundos. Podés elegir una opción o desactivar el tiempo.';
          onAnunciar(aviso);
          hablar({ texto: aviso, habilitado: preferencias.lecturaVoz, idioma: 'es' });
          vibrar('foco', { habilitado: preferencias.vibracionBajaVision });
        }
        if (siguiente <= 0) {
          window.clearInterval(intervalId);
          const aviso = esOrtografia || esCompletar
            ? 'Se acabó el tiempo opcional. Seguimos sin apuro: tomate el tiempo que necesites.'
            : `Se acabó el tiempo opcional. Seguimos sin apuro: buscá ${ronda.objetivo.etiqueta}.`;
          mostrarFeedback({
            tipo: 'aviso',
            titulo: 'Tiempo cumplido',
            texto: aviso
          });
          hablar({
            texto: aviso,
            habilitado: preferencias.lecturaVoz,
            idioma: 'es'
          });
          return 0;
        }
        return siguiente;
      });
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, [timerActivo, ronda, preferencias.lecturaVoz, preferencias.vibracionBajaVision, mostrarFeedback, onAnunciar, esOrtografia, esCompletar]);

  // Escaneo automático en modo switch / un botón
  const cantidadTargetsSwitch =
    partida.estado === 'jugando'
      ? opcionesActivas.length
      : partida.estado === 'ronda_resuelta'
        ? 1
        : 0;

  useEffect(() => {
    if (!preferencias.modoSwitch || cantidadTargetsSwitch === 0) {
      return;
    }

    setSwitchIndice(0);
    vibrar('foco', { habilitado: preferencias.vibracionBajaVision });

    if (cantidadTargetsSwitch <= 1) return;

    let intervalId = null;
    const iniciarEscaneo = () => {
      if (intervalId) window.clearInterval(intervalId);
      intervalId = window.setInterval(() => {
        if (document.hidden) return;
        setSwitchIndice((prev) => {
          const next = (prev + 1) % cantidadTargetsSwitch;
          vibrar('foco', { habilitado: preferencias.vibracionBajaVision });
          return next;
        });
      }, preferencias.velocidadEscaneoMs);
    };
    const manejarVisibilidad = () => {
      if (document.hidden) {
        if (intervalId) window.clearInterval(intervalId);
        intervalId = null;
      } else {
        iniciarEscaneo();
      }
    };

    iniciarEscaneo();
    document.addEventListener('visibilitychange', manejarVisibilidad);
    return () => {
      if (intervalId) window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', manejarVisibilidad);
    };
  }, [
    preferencias.modoSwitch,
    preferencias.velocidadEscaneoMs,
    preferencias.vibracionBajaVision,
    cantidadTargetsSwitch,
    partida.indiceRondaActual,
    partida.indiceHuecoActual,
    partida.estado
  ]);

  const manejarClickOpcion = useCallback(
    (opcionId) => {
      const resultado = onSeleccionarOpcion(opcionId);
      if (!resultado || !resultado.valido) return;

      if (resultado.acierto && resultado.rondaCompletada === false) {
        mostrarFeedback({
          tipo: 'aviso',
          titulo: `¡Letra ${resultado.letraCompletada} correcta!`,
          texto: resultado.mensaje
        });
        hablar({
          texto: resultado.mensaje,
          habilitado: preferencias.lecturaVoz,
          idioma: 'es'
        });
        vibrar('foco', { habilitado: preferencias.vibracionBajaVision });

        if (!preferencias.modoSwitch && gridRef.current) {
          window.setTimeout(() => {
            const primera = gridRef.current?.querySelector('button.opcion-btn');
            primera?.focus();
          }, 0);
        }
        return;
      }

      if (resultado.acierto) {
        const nombreObjetivo = resultado.objetivo.etiquetaObjetivo || resultado.objetivo.etiqueta;
        const mensajeAcierto = crearMensajeAcierto(
          partida.tipoObjetivo,
          resultado.objetivo,
          resultado.aprendizaje
        );
        mostrarFeedback({
          tipo: 'exito',
          titulo: `¡Correcto: ${nombreObjetivo}!`,
          texto: mensajeAcierto
        });
        hablarSecuencia({
          segmentos: crearSegmentosVozAcierto(
            mensajeAcierto,
            nombreObjetivo,
            partida.tipoObjetivo,
            preferencias.idiomaContenido
          ),
          audioUrl: preferencias.idiomaContenido === 'es' ? resultado.objetivo.audioAprendizaje : undefined,
          habilitado: preferencias.lecturaVoz
        });
        vibrar('acierto', { habilitado: preferencias.vibracionBajaVision });

        if (!preferencias.modoSwitch) {
          window.setTimeout(() => {
            btnSiguienteRef.current?.focus();
          }, 0);
        }
      } else {
        mostrarFeedback({
          tipo: 'intento',
          titulo: 'Casi, probemos otra opción',
          texto: resultado.mensaje
        });
        hablar({
          texto: resultado.mensaje,
          habilitado: preferencias.lecturaVoz,
          idioma: 'es'
        });
        vibrar('error', { habilitado: preferencias.vibracionBajaVision });
      }
    },
    [onSeleccionarOpcion, mostrarFeedback, preferencias, partida.tipoObjetivo]
  );

  const activarElementoSwitchActual = useCallback(() => {
    if (!preferencias.modoSwitch) return;
    if (partida.estado === 'ronda_resuelta') {
      onAvanzarRonda();
      return;
    }
    if (partida.estado === 'jugando' && ronda) {
      const opcion = opcionesActivas[switchIndice] || opcionesActivas[0];
      if (opcion) {
        manejarClickOpcion(opcion.id);
      }
    }
  }, [preferencias.modoSwitch, partida.estado, ronda, opcionesActivas, switchIndice, onAvanzarRonda, manejarClickOpcion]);

  const repetirConsigna = useCallback(() => {
    hablarConsigna(true);
  }, [hablarConsigna]);

  // Atajos de teclado globales en la vista de juego
  useEffect(() => {
    function handleKeyDown(e) {
      const tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'SELECT') return;

      if (preferencias.modoSwitch && (e.code === 'Space' || e.key === 'Enter')) {
        e.preventDefault();
        activarElementoSwitchActual();
        return;
      }

      if (/^[1-9]$/.test(e.key) && partida.estado === 'jugando' && gridRef.current) {
        const botones = Array.from(gridRef.current.querySelectorAll('button.opcion-btn'));
        const idx = Number(e.key) - 1;
        if (botones[idx] && !botones[idx].disabled) {
          e.preventDefault();
          botones[idx].click();
        }
        return;
      }

      if (esCompletar && partida.estado === 'jugando' && /^[a-zA-ZñÑ]$/.test(e.key)) {
        const letraTecla = e.key.toUpperCase();
        const coincidencia = opcionesActivas.find((op) => op.letra === letraTecla);
        if (coincidencia) {
          e.preventDefault();
          manejarClickOpcion(coincidencia.id);
          return;
        }
      }

      if (e.key.toLowerCase() === 'r') {
        e.preventDefault();
        btnRepetirVozRef.current?.click();
        return;
      }

      if (['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'].includes(e.key) && gridRef.current) {
        const botones = Array.from(
          gridRef.current.querySelectorAll('button.opcion-btn:not(:disabled)')
        );
        const idxActual = botones.indexOf(document.activeElement);
        if (idxActual !== -1 && botones.length > 0) {
          e.preventDefault();
          const delta = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1;
          const siguiente = (idxActual + delta + botones.length) % botones.length;
          botones[siguiente].focus();
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [
    preferencias.modoSwitch,
    partida.estado,
    activarElementoSwitchActual,
    esCompletar,
    opcionesActivas,
    manejarClickOpcion
  ]);

  if (!ronda) return null;

  const resuelta = partida.estado === 'ronda_resuelta';
  const esUltimaRonda = partida.indiceRondaActual + 1 >= partida.rondas.length;

  let etiquetaSwitchActual = '';
  if (preferencias.modoSwitch) {
    if (resuelta) {
      etiquetaSwitchActual = esUltimaRonda ? 'Ver resumen final' : 'Siguiente ronda';
    } else if (opcionesActivas[switchIndice]) {
      const op = opcionesActivas[switchIndice];
      etiquetaSwitchActual = `${op.etiqueta}${op.pista && !esOrtografia ? ` (${op.pista})` : ''} - Tecla ${switchIndice + 1}`;
    }
  }

  const textoConsignaVisible = esOrtografia
    ? 'Observá la imagen: ¿cómo se escribe esta palabra?'
    : esCompletar
      ? 'Completá la palabra letra por letra'
      : ronda.objetivo.consigna;

  const pasoHuecoActual = esCompletar ? ronda.pasosHuecos?.[partida.indiceHuecoActual] : null;
  const huecosSet = esCompletar ? new Set(ronda.huecos || []) : null;
  const completadosSet = esCompletar ? new Set(partida.huecosCompletados || []) : null;

  return (
    <section
      id="vista-juego"
      className="vista-juego contenedor contenedor--juego"
      aria-labelledby="titulo-nivel-activo"
    >
      <div className="barra-juego">
        <div className="barra-juego__estado">
          <h2 id="titulo-nivel-activo">Nivel: {partida.nivelTitulo}</h2>
          <div className="indicadores" aria-label="Progreso de la partida">
            <span id="indicador-ronda" className="pildora">
              Ronda {ronda.numero} de {ronda.total}
            </span>
            <span id="indicador-puntaje" className="pildora">
              Aciertos: {partida.aciertos}
            </span>
            <span id="caja-temporizador" className="pildora pildora--timer" hidden={!timerActivo}>
              Tiempo opcional: <strong id="texto-temporizador">{Math.max(0, segundosRestantes)} s</strong>
            </span>
          </div>
        </div>

        <div className="barra-juego__acciones">
          <button
            ref={btnRepetirVozRef}
            type="button"
            id="btn-repetir-voz"
            className="btn btn--secundario"
            aria-label="Repetir consigna y palabra objetivo por voz (Tecla R)"
            onClick={repetirConsigna}
          >
            Escuchar consigna y palabra (R)
          </button>
          <button
            type="button"
            id="btn-volver-inicio"
            className="btn btn--secundario"
            onClick={onVolverInicio}
          >
            Cambiar de nivel
          </button>
        </div>
      </div>

      <div className="tarjeta-consigna" role="region" aria-label="Consigna actual">
        {(esCompletar || esOrtografia) && (
          <div className="tarjeta-imagen-juego">
            <IlustracionPalabra
              imagenId={ronda.objetivo.imagenId}
              imagen={ronda.objetivo.imagen}
              simbolo={ronda.objetivo.simbolo}
              etiqueta={ronda.objetivo.etiquetaObjetivo || ronda.objetivo.etiqueta}
              descripcion={
                catalogoImagenes?.[ronda.objetivo.imagenId]?.alt?.[preferencias.idiomaContenido] ||
                catalogoImagenes?.[ronda.objetivo.imagenId]?.alt?.es ||
                ronda.objetivo.descripcionImagen ||
                ronda.objetivo.pista ||
                ''
              }
              catalogoImagenes={catalogoImagenes}
              idioma={preferencias.idiomaContenido}
            />
          </div>
        )}

        <p id="consigna-texto" className="consigna-texto">
          {textoConsignaVisible}
        </p>

        {esCompletar && Array.isArray(ronda.caracteres) && (
          <div
            className="palabra-huecos"
            role="group"
            aria-label={`Palabra a completar: ${describirHuecosParaLector(ronda, partida.huecosCompletados)}`}
          >
            {ronda.caracteres.map((caracter, idx) => {
              const esHueco = huecosSet.has(idx);
              const estaCompletado = completadosSet.has(idx);
              const esActivo =
                !resuelta && pasoHuecoActual && pasoHuecoActual.indiceCaracter === idx;

              let claseCasilla = 'letra-casilla';
              let contenido = caracter;
              let etiquetaEstado = caracter;

              if (esHueco && !estaCompletado) {
                if (esActivo) {
                  claseCasilla += ' letra-casilla--activa';
                  contenido = '?';
                  etiquetaEstado = 'letra faltante actual';
                } else {
                  claseCasilla += ' letra-casilla--pendiente';
                  contenido = '_';
                  etiquetaEstado = 'letra pendiente';
                }
              } else if (esHueco && estaCompletado) {
                claseCasilla += ' letra-casilla--completada';
              } else {
                claseCasilla += ' letra-casilla--fija';
              }

              return (
                <span
                  key={`${idx}-${caracter}`}
                  className={claseCasilla}
                  aria-label={`Posición ${idx + 1}: ${etiquetaEstado}`}
                >
                  {contenido}
                </span>
              );
            })}
          </div>
        )}

        <p
          id="pista-objetivo"
          className="pista-objetivo"
          hidden={preferencias.modoCognitivo || !ronda.objetivo.pista}
        >
          {ronda.objetivo.pista ? `Referencia accesible: ${ronda.objetivo.pista}` : ''}
        </p>
      </div>

      <div ref={gridRef} id="grid-opciones" className="grid-opciones" role="group" aria-label="Opciones para elegir">
        {opcionesActivas.map((opcion, indice) => {
          const yaDescartada = partida.opcionesDescartadas.includes(opcion.id);
          const esCorrecta =
            resuelta &&
            (esCompletar
              ? opcion.letra === pasoHuecoActual?.letraCorrecta
              : opcion.id === ronda.objetivo.id);
          const esFocoSwitch =
            preferencias.modoSwitch && partida.estado === 'jugando' && switchIndice === indice;

          const clases = ['opcion-btn'];
          if (yaDescartada) clases.push('opcion-btn--descartada');
          if (esCorrecta) clases.push('opcion-btn--correcta');
          if (esFocoSwitch) clases.push('switch-foco');

          const ariaTexto = esOrtografia
            ? `${opcion.etiqueta} (${deletrearParaLector(opcion.etiqueta)})${yaDescartada ? '. Opción ya intentada' : ''} - Tecla ${indice + 1}`
            : `${opcion.etiqueta}${opcion.pista ? ` (${opcion.pista})` : ''}${yaDescartada ? '. Opción ya intentada' : ''} - Tecla ${indice + 1}`;

          return (
            <button
              key={opcion.id}
              type="button"
              className={clases.join(' ')}
              data-opcion-id={opcion.id}
              disabled={resuelta}
              aria-label={ariaTexto}
              onClick={() => manejarClickOpcion(opcion.id)}
            >
              <span className="opcion-btn__atajo" aria-hidden="true">
                {indice + 1}
              </span>
              {partida.tipoObjetivo === 'color' ? (
                <span
                  className="opcion-muestra-color"
                  style={{
                    backgroundColor: opcion.valorVisual,
                    color: opcion.contrasteTexto || '#FFFFFF'
                  }}
                  aria-hidden="true"
                >
                  <span className="opcion-muestra-simbolo">{opcion.simbolo || ''}</span>
                </span>
              ) : esOrtografia ? (
                <span className="opcion-muestra-ortografia" aria-hidden="true">
                  {opcion.etiqueta}
                </span>
              ) : (
                <span className="opcion-muestra-texto" aria-hidden="true">
                  {partida.tipoObjetivo === 'palabra' ? (
                    <IlustracionPalabra
                      imagenId={opcion.imagenId}
                      imagen={opcion.imagen}
                      simbolo={opcion.simbolo || opcion.valorVisual || opcion.etiqueta}
                      etiqueta={opcion.etiquetaObjetivo || opcion.etiqueta}
                      catalogoImagenes={catalogoImagenes}
                      idioma={preferencias.idiomaContenido}
                      decorativa={true}
                      usarSvgRespaldo={false}
                      className="ilustracion-opcion"
                    />
                  ) : (
                    opcion.simbolo || opcion.valorVisual || opcion.etiqueta
                  )}
                </span>
              )}
              {!esOrtografia && !esCompletar && (
                <span className="opcion-btn__etiqueta">{opcion.etiqueta}</span>
              )}
              {esCompletar && (
                <span className="opcion-btn__etiqueta">Letra {opcion.etiqueta}</span>
              )}
            </button>
          );
        })}
      </div>

      <div id="barra-switch" className="barra-switch" hidden={!preferencias.modoSwitch}>
        <button
          type="button"
          id="btn-unico-switch"
          className="btn btn--switch"
          onClick={activarElementoSwitchActual}
        >
          Activar elemento enfocado (Espacio / Enter / Clic)
        </button>
        <p id="texto-estado-switch" className="barra-switch__estado">
          {etiquetaSwitchActual
            ? `Elemento enfocado: ${etiquetaSwitchActual}. Pulsá Espacio, Enter o el botón único para seleccionarlo.`
            : ''}
        </p>
      </div>

      <div
        id="panel-feedback"
        className={feedback ? `panel-feedback panel-feedback--${feedback.tipo}` : 'panel-feedback'}
        role="status"
        aria-live="polite"
        hidden={!feedback}
      >
        <h3 id="feedback-titulo">{feedback?.titulo || ''}</h3>
        <p id="feedback-texto">{feedback?.texto || ''}</p>
        <button
          ref={btnSiguienteRef}
          type="button"
          id="btn-siguiente"
          className={`btn btn--primario${preferencias.modoSwitch && resuelta ? ' switch-foco' : ''}`}
          hidden={!resuelta}
          onClick={onAvanzarRonda}
        >
          {esUltimaRonda ? 'Ver resumen final' : 'Siguiente ronda'}
        </button>
      </div>
    </section>
  );
}
