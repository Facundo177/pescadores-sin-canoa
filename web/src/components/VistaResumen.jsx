import { useEffect, useRef, useState } from 'react';
import { obtenerResumenPartida } from '../../js/juego.js';
import { guardarPuntajeRanking } from '../../js/api.js';
import { obtenerProgresoNivel } from '../../js/progreso.js';
import { hablar } from '../../js/voz.js';

export function VistaResumen({
  partida,
  preferencias,
  onJugarDeNuevo,
  onVolverInicio,
  onPuntajeGuardado,
  onAnunciar
}) {
  const resumen = obtenerResumenPartida(partida);
  const progresoNivel = obtenerProgresoNivel(resumen.nivelId);

  const [apodo, setApodo] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [guardadoOk, setGuardadoOk] = useState(false);
  const [estadoGuardado, setEstadoGuardado] = useState('');

  const btnJugarDeNuevoRef = useRef(null);

  useEffect(() => {
    const textoVoz = `¡Felicitaciones! Completaste el nivel ${resumen.nivelTitulo} con ${resumen.aciertos} de ${resumen.totalRondas} aciertos.`;
    hablar({
      texto: textoVoz,
      habilitado: preferencias.lecturaVoz
    });
    onAnunciar(textoVoz);
    btnJugarDeNuevoRef.current?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function manejarGuardarPuntaje(e) {
    e.preventDefault();
    const apodoLimpio = apodo.trim();
    if (!apodoLimpio) return;

    setGuardando(true);
    setEstadoGuardado('Guardando puntaje...');

    try {
      const resultado = await guardarPuntajeRanking({
        apodo: apodoLimpio,
        nivelId: resumen.nivelId,
        puntaje: resumen.aciertos,
        totalRondas: resumen.totalRondas,
        duracionSeg: resumen.duracionSeg ?? null,
        conTemporizador: preferencias.temporizadorActivo && !preferencias.modoCognitivo,
        ritmoSeg: (preferencias.temporizadorActivo && !preferencias.modoCognitivo)
          ? (preferencias.duracionTemporizadorSeg ?? null)
          : null
      });

      setGuardadoOk(true);
      setEstadoGuardado(
        resultado.modo === 'aws'
          ? '¡Puntaje guardado en DynamoDB vía API Gateway!'
          : '¡Puntaje guardado en la tabla local! (Configurá VITE_API_BASE_URL para usar DynamoDB).'
      );
      await onPuntajeGuardado(resumen.nivelId);
    } catch (error) {
      setGuardadoOk(false);
      setEstadoGuardado(`No se pudo guardar: ${error.message}`);
    } finally {
      setGuardando(false);
    }
  }

  return (
    <div className="contenedor contenedor--juego">
    <section id="vista-resumen" className="tarjeta-resumen" aria-labelledby="resumen-titulo">
      <div className="tarjeta-resumen__cabecera">
        <div>
          <h2 id="resumen-titulo">¡Completaste el nivel {resumen.nivelTitulo}!</h2>
          <p id="resumen-detalle" className="resumen-detalle">
            Lograste {resumen.aciertos} de {resumen.totalRondas} aciertos (intentos extra: {resumen.errores}). Tu mejor marca en este nivel es{' '}
            {progresoNivel ? progresoNivel.mejorAciertos : resumen.aciertos}/{resumen.totalRondas}.
          </p>
        </div>
        <img
          className="tarjeta-resumen__mascota img-fundida"
          src="assets/imagenes/mascota-trofeo.jpg"
          alt=""
          aria-hidden="true"
          width="200"
          height="200"
        />
      </div>

      <h3>Lo que repasaste en esta partida</h3>
      <ul id="resumen-aprendizajes" className="lista-aprendizajes">
        {partida.rondas.map((ronda, idx) => (
          <li key={`${ronda.objetivo.id}-${idx}`}>
            {ronda.objetivo.etiqueta}: {ronda.objetivo.aprendizaje}
          </li>
        ))}
      </ul>

      <form id="form-guardar-puntaje" className="form-ranking" onSubmit={manejarGuardarPuntaje}>
        <label htmlFor="input-apodo">Guardar puntaje en la tabla de líderes (apodo)</label>
        <div className="form-ranking__fila">
          <input
            type="text"
            id="input-apodo"
            name="apodo"
            maxLength={24}
            placeholder="Ej: Sol, Alex, Sofía"
            value={apodo}
            onChange={(e) => setApodo(e.target.value)}
            required
          />
          <button
            type="submit"
            id="btn-guardar-puntaje"
            className="btn btn--primario"
            disabled={guardando || guardadoOk}
          >
            Guardar puntaje
          </button>
        </div>
        <p id="estado-guardado-ranking" className="nota-pref" role="status" aria-live="polite">
          {estadoGuardado}
        </p>
      </form>

      <div className="acciones-resumen">
        <button
          ref={btnJugarDeNuevoRef}
          type="button"
          id="btn-jugar-de-nuevo"
          className="btn btn--primario"
          onClick={() => onJugarDeNuevo(resumen.nivelId)}
        >
          Jugar este nivel otra vez
        </button>
        <button
          type="button"
          id="btn-elegir-otro-nivel"
          className="btn btn--secundario"
          onClick={onVolverInicio}
        >
          Volver a la lista de niveles
        </button>
      </div>
    </section>
    </div>
  );
}
