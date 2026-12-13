import { useCallback, useEffect, useRef, useState } from 'react';
import { obtenerRondaActual } from '../../js/juego.js';
import { vibrar } from '../../js/haptica.js';
import { hablar, hablarSecuencia } from '../../js/voz.js';

export function VistaJuego({
  partida,
  preferencias,
  onSeleccionarOpcion,
  onAvanzarRonda,
  onVolverInicio,
  onAnunciar
}) {
  const ronda = obtenerRondaActual(partida);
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
    [ronda, preferencias.idiomaContenido, preferencias.lecturaVoz]
  );

  // Al iniciar una ronda, leer la instrucción y pronunciar el objetivo en su idioma.
  useEffect(() => {
    if (!ronda || partida.estado !== 'jugando') return;

    setFeedback(null);
    setSegundosRestantes(preferencias.duracionTemporizadorSeg);

    hablarConsigna();
    onAnunciar(`Ronda ${ronda.numero} de ${ronda.total}. ${ronda.objetivo.consigna}`);

    if (!preferencias.modoSwitch && gridRef.current) {
      const primeraOpcion = gridRef.current.querySelector('button.opcion-btn');
      if (primeraOpcion) primeraOpcion.focus();
    }
  }, [
    partida.rondaActual,
    partida.nivelId,
    partida.estado,
    ronda,
    preferencias.duracionTemporizadorSeg,
    hablarConsigna,
    onAnunciar,
    preferencias.modoSwitch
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
          const aviso = `Se acabó el tiempo opcional. Seguimos sin apuro: buscá ${ronda.objetivo.etiqueta}.`;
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
  }, [timerActivo, ronda, preferencias.lecturaVoz, mostrarFeedback]);

  // Escaneo automático en modo switch / un botón
  const cantidadTargetsSwitch =
    partida.estado === 'jugando'
      ? (ronda?.opciones?.length || 0)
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
    partida.rondaActual,
    partida.estado
  ]);

  const manejarClickOpcion = useCallback(
    (opcionId) => {
      const resultado = onSeleccionarOpcion(opcionId);
      if (!resultado || !resultado.valido) return;

      if (resultado.acierto) {
        mostrarFeedback({
          tipo: 'exito',
          titulo: `¡Correcto: ${resultado.objetivo.etiqueta}!`,
          texto: resultado.aprendizaje
        });
        if (preferencias.idiomaContenido === 'es') {
          hablar({
            texto: resultado.aprendizaje,
            audioUrl: resultado.objetivo.audioAprendizaje,
            habilitado: preferencias.lecturaVoz,
            idioma: 'es'
          });
        } else {
          hablarSecuencia({
            segmentos: [
              { texto: resultado.aprendizaje, idioma: 'es' },
              {
                texto: resultado.objetivo.etiquetaObjetivo || resultado.objetivo.etiqueta,
                idioma: preferencias.idiomaContenido
              }
            ],
            habilitado: preferencias.lecturaVoz
          });
        }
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
    [onSeleccionarOpcion, mostrarFeedback, preferencias]
  );

  const activarElementoSwitchActual = useCallback(() => {
    if (!preferencias.modoSwitch) return;
    if (partida.estado === 'ronda_resuelta') {
      onAvanzarRonda();
      return;
    }
    if (partida.estado === 'jugando' && ronda) {
      const opcion = ronda.opciones[switchIndice] || ronda.opciones[0];
      if (opcion) {
        manejarClickOpcion(opcion.id);
      }
    }
  }, [preferencias.modoSwitch, partida.estado, ronda, switchIndice, onAvanzarRonda, manejarClickOpcion]);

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
  }, [preferencias.modoSwitch, partida.estado, activarElementoSwitchActual]);

  if (!ronda) return null;

  const resuelta = partida.estado === 'ronda_resuelta';
  const esUltimaRonda = partida.rondaActual + 1 >= partida.rondas.length;

  let etiquetaSwitchActual = '';
  if (preferencias.modoSwitch) {
    if (resuelta) {
      etiquetaSwitchActual = esUltimaRonda ? 'Ver resumen final' : 'Siguiente ronda';
    } else if (ronda.opciones[switchIndice]) {
      const op = ronda.opciones[switchIndice];
      etiquetaSwitchActual = `${op.etiqueta}${op.pista ? ` (${op.pista})` : ''} - Tecla ${switchIndice + 1}`;
    }
  }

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
        <p id="consigna-texto" className="consigna-texto">
          {ronda.objetivo.consigna}
        </p>
        <p
          id="pista-objetivo"
          className="pista-objetivo"
          hidden={preferencias.modoCognitivo || !ronda.objetivo.pista}
        >
          {ronda.objetivo.pista ? `Referencia accesible: ${ronda.objetivo.pista}` : ''}
        </p>
      </div>

      <div ref={gridRef} id="grid-opciones" className="grid-opciones" role="group" aria-label="Opciones para elegir">
        {ronda.opciones.map((opcion, indice) => {
          const yaDescartada = partida.opcionesDescartadas.includes(opcion.id);
          const esCorrecta = resuelta && opcion.id === ronda.objetivo.id;
          const esFocoSwitch =
            preferencias.modoSwitch && partida.estado === 'jugando' && switchIndice === indice;

          const clases = ['opcion-btn'];
          if (yaDescartada) clases.push('opcion-btn--descartada');
          if (esCorrecta) clases.push('opcion-btn--correcta');
          if (esFocoSwitch) clases.push('switch-foco');

          return (
            <button
              key={opcion.id}
              type="button"
              className={clases.join(' ')}
              data-opcion-id={opcion.id}
              disabled={resuelta}
              aria-label={`${opcion.etiqueta}${opcion.pista ? ` (${opcion.pista})` : ''}${yaDescartada ? '. Opción ya intentada' : ''} - Tecla ${indice + 1}`}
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
              ) : (
                <span className="opcion-muestra-texto" aria-hidden="true">
                  {opcion.simbolo || opcion.valorVisual || opcion.etiqueta}
                </span>
              )}
              <span className="opcion-btn__etiqueta">{opcion.etiqueta}</span>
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
