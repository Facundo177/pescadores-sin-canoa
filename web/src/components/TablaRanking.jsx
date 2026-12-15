import { useState, useMemo } from 'react';
import { obtenerApiBaseUrl } from '../../js/api.js';

function formatearTiempo(seg) {
  if (seg == null || seg === '' || Number.isNaN(Number(seg))) return '-';
  const s = Number(seg);
  const m = Math.floor(s / 60);
  const r = s % 60;
  return m > 0 ? `${m}m ${r}s` : `${r}s`;
}

function etiquetaRitmo(ritmoSeg) {
  if (!ritmoSeg) return '';
  if (ritmoSeg <= 10) return 'Rápido (10 s)';
  if (ritmoSeg <= 20) return 'Normal (20 s)';
  return 'Relajado (30 s)';
}

function ordenarFilas(filas, orden) {
  return [...filas].sort((a, b) => {
    if (orden === 'tiempo') {
      const ta = a.duracionSeg ?? Infinity;
      const tb = b.duracionSeg ?? Infinity;
      if (ta !== tb) return ta - tb;
      return b.puntaje - a.puntaje;
    }
    if (b.puntaje !== a.puntaje) return b.puntaje - a.puntaje;
    const ta = a.duracionSeg ?? Infinity;
    const tb = b.duracionSeg ?? Infinity;
    return ta - tb;
  });
}

function SubTabla({ filas, orden, conTemporizador }) {
  const ordenadas = useMemo(() => ordenarFilas(filas, orden), [filas, orden]);
  if (!ordenadas.length) return null;
  return (
    <div className="tabla-contenedor">
      <h4 style={{ margin: '0 0 8px', fontSize: '1rem', fontWeight: 700 }}>
        {conTemporizador ? '⏱ Con temporizador' : '🌊 Sin temporizador'}
      </h4>
      <table className="tabla-ranking">
        <caption className="sr-only">
          {conTemporizador ? 'Puntajes con temporizador' : 'Puntajes sin temporizador'}
        </caption>
        <thead>
          <tr>
            <th scope="col">#</th>
            <th scope="col">Apodo</th>
            <th scope="col">Puntaje</th>
            <th scope="col">Tiempo</th>
            {conTemporizador && <th scope="col">Ritmo</th>}
            <th scope="col">Fecha</th>
          </tr>
        </thead>
        <tbody>
          {ordenadas.map((fila, indice) => (
            <tr key={`${fila.apodo}-${fila.fecha}-${indice}`}>
              <td>{indice + 1}</td>
              <td>{String(fila.apodo || '')}</td>
              <td>{`${fila.puntaje}/${fila.totalRondas || '-'}`}</td>
              <td>{formatearTiempo(fila.duracionSeg)}</td>
              {conTemporizador && <td>{etiquetaRitmo(fila.ritmoSeg)}</td>}
              <td>{fila.fecha ? new Date(fila.fecha).toLocaleDateString('es-AR') : '-'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function TablaRanking({ nivelId, onCambiarNivel, ranking, errorRanking }) {
  const tieneApi = Boolean(obtenerApiBaseUrl());
  const [orden, setOrden] = useState('puntaje');

  const { conTimer, sinTimer } = useMemo(() => {
    if (!Array.isArray(ranking)) return { conTimer: [], sinTimer: [] };
    return {
      conTimer: ranking.filter((f) => f.conTemporizador),
      sinTimer: ranking.filter((f) => !f.conTemporizador),
    };
  }, [ranking]);

  return (
    <section id="seccion-ranking" className="seccion-ranking" aria-labelledby="titulo-ranking">
      <div className="seccion-ranking__cabecera">
        <div>
          <h3 id="titulo-ranking">Tabla de líderes</h3>
          {tieneApi && (
            <p id="origen-ranking" className="nota-pref">
              Conectado a Amazon API Gateway + Lambda + DynamoDB
            </p>
          )}
        </div>
        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <div className="control-ranking">
            <label htmlFor="select-nivel-ranking">Nivel</label>
            <select
              id="select-nivel-ranking"
              value={nivelId}
              onChange={(e) => onCambiarNivel(e.target.value)}
            >
              <option value="colores">Colores</option>
              <option value="vocabulario">Vocabulario básico</option>
              <option value="letras">Letras</option>
              <option value="numeros">Números</option>
              <option value="completar-palabra">Completar palabra</option>
              <option value="como-se-escribe">¿Cómo se escribe?</option>
            </select>
          </div>
          <div className="control-ranking">
            <label htmlFor="select-orden-ranking">Ordenar por</label>
            <select
              id="select-orden-ranking"
              value={orden}
              onChange={(e) => setOrden(e.target.value)}
            >
              <option value="puntaje">Puntaje (primer intento)</option>
              <option value="tiempo">Menor tiempo</option>
            </select>
          </div>
        </div>
      </div>

      {errorRanking ? (
        <div className="tabla-contenedor">
          <p>No se pudo cargar la tabla de líderes: {errorRanking}</p>
        </div>
      ) : !ranking?.length ? (
        <div className="tabla-contenedor">
          <p>Todavía no hay puntajes registrados en este nivel.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <SubTabla filas={sinTimer} orden={orden} conTemporizador={false} />
          <SubTabla filas={conTimer} orden={orden} conTemporizador={true} />
        </div>
      )}
    </section>
  );
}
