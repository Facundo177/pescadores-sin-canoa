import { useCallback, useEffect, useRef, useState } from 'react';
import {
  avanzarRonda,
  crearPartida,
  evaluarSeleccion,
  obtenerResumenPartida
} from '../js/juego.js';
import {
  cargarCatalogoImagenes,
  cargarNiveles,
  combinarItemsSinDuplicados,
  localizarCatalogo
} from '../js/niveles.js';
import {
  aplicarPreferenciasDOM,
  cargarPreferencias,
  guardarPreferencias,
  normalizarPreferencias,
  obtenerCantidadRondasNivel
} from '../js/accesibilidad.js';
import { detenerVoz } from '../js/voz.js';
import { obtenerRanking, solicitarPalabrasBedrock } from '../js/api.js';
import {
  cargarProgreso,
  registrarResultadoNivel,
  reiniciarProgreso
} from '../js/progreso.js';
import { PanelAccesibilidad } from './components/PanelAccesibilidad.jsx';
import { Encabezado } from './components/Encabezado.jsx';
import { PiePagina } from './components/PiePagina.jsx';
import { VistaInicio } from './components/VistaInicio.jsx';
import { VistaJuego } from './components/VistaJuego.jsx';
import { VistaResumen } from './components/VistaResumen.jsx';

export default function App() {
  const [preferencias, setPreferencias] = useState(() => cargarPreferencias());
  const [catalogo, setCatalogo] = useState([]);
  const [catalogoOriginal, setCatalogoOriginal] = useState([]);
  const [catalogoImagenes, setCatalogoImagenes] = useState({});
  const [progreso, setProgreso] = useState(() => cargarProgreso());
  const [partida, setPartida] = useState(null);
  const [vista, setVista] = useState('inicio');
  const [errorCarga, setErrorCarga] = useState('');
  const [mensajeLive, setMensajeLive] = useState('');

  const [nivelRanking, setNivelRanking] = useState('colores');
  const [ranking, setRanking] = useState([]);
  const [errorRanking, setErrorRanking] = useState('');
  const [panelAbierto, setPanelAbierto] = useState(false);
  const [seccionPendiente, setSeccionPendiente] = useState(null);
  const secuenciaGeneracion = useRef(0);

  const anunciar = useCallback((mensaje) => {
    setMensajeLive('');
    window.setTimeout(() => {
      setMensajeLive(mensaje);
    }, 30);
  }, []);

  useEffect(() => {
    aplicarPreferenciasDOM(preferencias);
  }, [preferencias]);

  const cargarTablaRanking = useCallback(async (nivelId) => {
    setErrorRanking('');
    try {
      const { ranking: filas } = await obtenerRanking(nivelId, { limite: 10 });
      setRanking(filas);
    } catch (error) {
      setErrorRanking(error.message);
    }
  }, []);

  useEffect(() => {
    let cancelado = false;

    async function inicializar() {
      try {
        const [{ niveles }, imagenesAprobadas] = await Promise.all([
          cargarNiveles(),
          cargarCatalogoImagenes()
        ]);
        if (!cancelado) {
          setCatalogoOriginal(niveles);
          setCatalogo(localizarCatalogo(niveles, preferencias.idiomaContenido));
          setCatalogoImagenes(imagenesAprobadas);
          await cargarTablaRanking('colores');
        }
      } catch (error) {
        if (!cancelado) {
          setErrorCarga(`No se pudo iniciar el juego: ${error.message}`);
          anunciar(`Error al cargar niveles: ${error.message}`);
        }
      }
    }

    inicializar();
    return () => {
      cancelado = true;
    };
  }, [cargarTablaRanking, anunciar]);

  const iniciarNivel = useCallback(
    (nivelId, prefsActuales = preferencias) => {
      const nivel = catalogo.find((n) => n.id === nivelId);
      if (!nivel) return;

      detenerVoz();
      const nuevaPartida = crearPartida(nivel, {
        modoCognitivo: prefsActuales.modoCognitivo,
        cantidadRondas: obtenerCantidadRondasNivel(prefsActuales, nivelId)
      });
      setPartida(nuevaPartida);
      setVista('juego');
      setPanelAbierto(false);
      window.scrollTo(0, 0);
    },
    [catalogo, preferencias]
  );

  const cambiarPreferencias = useCallback(
    (parcial) => {
      const prevCognitivo = preferencias.modoCognitivo;
      const cantidadAnterior = partida
        ? obtenerCantidadRondasNivel(preferencias, partida.nivelId)
        : null;
      const idiomaAnterior = preferencias.idiomaContenido;
      const nuevas = guardarPreferencias(
        normalizarPreferencias({ ...preferencias, ...parcial })
      );
      setPreferencias(nuevas);

      if (idiomaAnterior !== nuevas.idiomaContenido) {
        setCatalogo(localizarCatalogo(catalogoOriginal, nuevas.idiomaContenido));
        if (partida && partida.estado !== 'completado') {
          const nivelActual = catalogoOriginal.find((nivel) => nivel.id === partida.nivelId);
          if (nivelActual) {
            const localizado = localizarCatalogo(catalogoOriginal, nuevas.idiomaContenido)
              .find((nivel) => nivel.id === partida.nivelId);
            if (localizado) {
              const nuevaPartida = crearPartida(localizado, {
                modoCognitivo: nuevas.modoCognitivo,
                cantidadRondas: obtenerCantidadRondasNivel(nuevas, partida.nivelId)
              });
              setPartida(nuevaPartida);
            }
          }
        }
      }

      if (
        partida &&
        partida.estado !== 'completado' &&
        (prevCognitivo !== nuevas.modoCognitivo ||
          cantidadAnterior !== obtenerCantidadRondasNivel(nuevas, partida.nivelId))
      ) {
        iniciarNivel(partida.nivelId, nuevas);
      }
    },
    [preferencias, partida, iniciarNivel, catalogoOriginal]
  );

  const manejarSeleccionOpcion = useCallback(
    (opcionId) => {
      if (!partida || partida.estado !== 'jugando') {
        return { valido: false };
      }
      const { estado, resultado } = evaluarSeleccion(partida, opcionId);
      if (!resultado.valido) return resultado;

      setPartida(estado);
      return resultado;
    },
    [partida]
  );

  const manejarAvanzarRonda = useCallback(() => {
    if (!partida || partida.estado !== 'ronda_resuelta') return;

    const siguiente = avanzarRonda(partida);
    setPartida(siguiente);

    if (siguiente.estado === 'completado') {
      const resumen = obtenerResumenPartida(siguiente);
      registrarResultadoNivel(resumen);
      setProgreso(cargarProgreso());
      setNivelRanking(resumen.nivelId);
      cargarTablaRanking(resumen.nivelId);
      setVista('resumen');
      window.scrollTo(0, 0);
    }
  }, [partida, cargarTablaRanking]);

  const volverAlInicio = useCallback(() => {
    detenerVoz();
    setPartida(null);
    setProgreso(cargarProgreso());
    cargarTablaRanking(nivelRanking);
    setPanelAbierto(false);
    setVista('inicio');
  }, [nivelRanking, cargarTablaRanking]);

  const manejarReiniciarProgreso = useCallback(() => {
    reiniciarProgreso();
    setProgreso(cargarProgreso());
    anunciar('Se reinició el progreso guardado en este navegador.');
  }, [anunciar]);

  const manejarGenerarPalabrasBedrock = useCallback(
    async (nivelId) => {
      try {
        const resultado = await solicitarPalabrasBedrock(nivelId, {
          cantidad: 4,
          idioma: preferencias.idiomaContenido
        });
        if (resultado.items && resultado.items.length > 0) {
          const loteGeneracion = ++secuenciaGeneracion.current;
          const itemsLocalizados =
            preferencias.idiomaContenido === 'es'
              ? resultado.items.map((item) => ({
                  ...item,
                  loteGeneracion,
                  imagen: null,
                  imagenId: undefined
                }))
              : resultado.items.map((item) => ({
                  ...item,
                  loteGeneracion,
                  etiqueta: item.etiqueta_espanol || item.etiqueta,
                  etiquetaObjetivo: item.etiqueta,
                  consigna: `Elegí la palabra ${item.etiqueta}`,
                  aprendizaje: item.aprendizaje_espanol || item.aprendizaje,
                  descripcionAcierto:
                    item.aprendizaje_espanol || 'Es una palabra nueva para aprender.',
                  imagen: null,
                  imagenId: undefined
                }));
          setCatalogo((prev) =>
            prev.map((n) =>
              n.id === nivelId
                ? { ...n, items: combinarItemsSinDuplicados(n.items, itemsLocalizados) }
                : n
            )
          );
          anunciar(`Se cargaron ${resultado.items.length} palabras nuevas (${resultado.origen}).`);
        } else {
          anunciar(
            'Sin API Gateway configurado: se mantiene la lista fija de palabras de data/niveles.json.'
          );
        }
      } catch (error) {
        anunciar(`No se pudo consultar Bedrock, se mantiene la lista fija: ${error.message}`);
      }
    },
    [anunciar, preferencias.idiomaContenido]
  );

  const manejarCambiarNivelRanking = useCallback(
    (nuevoNivelId) => {
      setNivelRanking(nuevoNivelId);
      cargarTablaRanking(nuevoNivelId);
    },
    [cargarTablaRanking]
  );

  // Navegación a secciones de la landing desde header / footer / CTAs
  const navegar = useCallback(
    (seccionId) => {
      if (vista !== 'inicio') {
        volverAlInicio();
      }
      setPanelAbierto(false);
      setSeccionPendiente(seccionId);
    },
    [vista, volverAlInicio]
  );

  const irAlInicio = useCallback(() => {
    if (vista !== 'inicio') {
      volverAlInicio();
    }
    setPanelAbierto(false);
    window.scrollTo(0, 0);
  }, [vista, volverAlInicio]);

  useEffect(() => {
    if (!seccionPendiente || vista !== 'inicio') return;
    const destino = document.getElementById(seccionPendiente);
    if (destino) {
      destino.scrollIntoView();
      destino.focus({ preventScroll: true });
    }
    setSeccionPendiente(null);
  }, [seccionPendiente, vista]);

  const abrirAccesibilidad = useCallback(() => {
    setPanelAbierto(true);
    window.setTimeout(() => {
      document.getElementById('titulo-accesibilidad')?.closest('section')?.querySelector('input')?.focus();
    }, 0);
  }, []);

  const cerrarAccesibilidad = useCallback(() => {
    setPanelAbierto(false);
    document.getElementById('btn-toggle-accesibilidad')?.focus();
  }, []);

  return (
    <>
      <a className="skip-link" href="#contenido-principal">
        Saltar al contenido principal
      </a>

      <div id="status-live" className="sr-only" aria-live="polite" aria-atomic="true">
        {mensajeLive}
      </div>

      <Encabezado
        panelAbierto={panelAbierto}
        onTogglePanel={() => setPanelAbierto((v) => !v)}
        onNavegar={navegar}
        onIrInicio={irAlInicio}
      >
        <PanelAccesibilidad
          preferencias={preferencias}
          onCambiarPreferencias={cambiarPreferencias}
          abierto={panelAbierto}
          onCerrar={cerrarAccesibilidad}
        />
      </Encabezado>

      <main id="contenido-principal" className="principal" tabIndex={-1}>
        <div className="contenedor" hidden={!errorCarga}>
          <div id="error-carga" className="alerta-error" role="alert">
            {errorCarga}
          </div>
        </div>

        {vista === 'inicio' && (
          <VistaInicio
            catalogo={catalogo}
            progreso={progreso}
            preferencias={preferencias}
            onCambiarPreferencias={cambiarPreferencias}
            onIniciarNivel={iniciarNivel}
            onReiniciarProgreso={manejarReiniciarProgreso}
            onGenerarPalabrasBedrock={manejarGenerarPalabrasBedrock}
            nivelRanking={nivelRanking}
            onCambiarNivelRanking={manejarCambiarNivelRanking}
            ranking={ranking}
            errorRanking={errorRanking}
            onJugar={() => navegar('niveles')}
            onAbrirAccesibilidad={abrirAccesibilidad}
          />
        )}

        {vista === 'juego' && partida && (
          <VistaJuego
            partida={partida}
            preferencias={preferencias}
            catalogoImagenes={catalogoImagenes}
            onSeleccionarOpcion={manejarSeleccionOpcion}
            onAvanzarRonda={manejarAvanzarRonda}
            onVolverInicio={volverAlInicio}
            onAnunciar={anunciar}
          />
        )}

        {vista === 'resumen' && partida && (
          <VistaResumen
            partida={partida}
            preferencias={preferencias}
            onJugarDeNuevo={iniciarNivel}
            onVolverInicio={volverAlInicio}
            onPuntajeGuardado={cargarTablaRanking}
            onAnunciar={anunciar}
          />
        )}
      </main>

      <PiePagina onNavegar={navegar} onAbrirAccesibilidad={abrirAccesibilidad} />
    </>
  );
}
