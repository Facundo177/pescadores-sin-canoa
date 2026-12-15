import { useState, useMemo } from 'react';
import { obtenerApiBaseUrl } from '../../js/api.js';

function formatearTiempo(seg) {
  if (seg == null || seg === '' || Number.isNaN(Number(seg))) return '-';
  const s = Number(seg);
  const m = Math.floor(s / 60);
  const r = s % 60;
  return m > 0 ? `${m}m ${r}s` : `${r}s`;
}

export function TablaRanking({ nivelId, onCambiarNivel, ranking, errorRanking }) {
  const tieneApi = Boolean(obtenerApiBaseUrl());
  const [orden, setOrden] = useState('puntaje');

  const filaOrdenadas = useMemo(() => {
    if (!Array.isArray(ranking)) return [];
    return [...ranking].sort((a, b) => {
      if (orden === 'tiempo') {
        const ta = a.duracionSeg ?? Infinity;
        const tb = b.duracionSeg ?? Infinity;
        if (ta !== tb) return ta - tb;
        return b.puntaje - a.puntaje;
      }
      // puntaje: más aciertos primero, desempate por tiempo
      if (b.puntaje !== a.puntaje) return b.puntaje - a.puntaje;
      const ta = a.duracionSeg ?? Infinity;
      const tb = b.duracionSeg ?? Infinity;
      return ta - tb;
    });
  }, [ranking, orden]);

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
              <option value="puntaje">Puntaje</option>
              <option value="tiempo">Menor tiempo</option>
            </select>
          </div>
        </div>
      </div>

      <div className="tabla-contenedor">
        <table className="tabla-ranking">
          <caption className="sr-only">Mejores puntajes por nivel</caption>
          <thead>
            <tr>
              <th scope="col">#</th>
              <th scope="col">Apodo</th>
              <th scope="col">Puntaje</th>
              <th scope="col">Tiempo</th>
              <th scope="col">Fecha</th>
            </tr>
          </thead>
          <tbody id="cuerpo-tabla-ranking">
            {errorRanking ? (
              <tr>
                <td colSpan={5}>No se pudo cargar la tabla de líderes: {errorRanking}</td>
              </tr>
            ) : !filaOrdenadas.length ? (
              <tr>
                <td colSpan={5}>Todavía no hay puntajes registrados en este nivel.</td>
              </tr>
            ) : (
              filaOrdenadas.map((fila, indice) => (
                <tr key={`${fila.apodo}-${fila.fecha}-${indice}`}>
                  <td>{indice + 1}</td>
                  <td>{String(fila.apodo || '')}</td>
                  <td>{`${fila.puntaje}/${fila.totalRondas || '-'}`}</td>
                  <td>{formatearTiempo(fila.duracionSeg)}</td>
                  <td>{fila.fecha ? new Date(fila.fecha).toLocaleDateString('es-AR') : '-'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
