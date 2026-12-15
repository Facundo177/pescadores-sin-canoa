import { useMemo } from 'react';
import { obtenerApiBaseUrl } from '../../js/api.js';

function ordenarFilas(filas) {
  return [...filas].sort((a, b) => {
    if (b.puntaje !== a.puntaje) return b.puntaje - a.puntaje;
    return String(b.fecha || '').localeCompare(String(a.fecha || ''));
  });
}

function SubTabla({ filas }) {
  const ordenadas = useMemo(() => ordenarFilas(filas), [filas]);
  if (!ordenadas.length) return null;
  return (
    <div className="tabla-contenedor">
      <table className="tabla-ranking">
        <caption className="sr-only">
          Puntajes de la tabla de líderes, ordenados por puntaje
        </caption>
        <thead>
          <tr>
            <th scope="col">#</th>
            <th scope="col">Apodo</th>
            <th scope="col">Puntaje</th>
            <th scope="col">Fecha</th>
          </tr>
        </thead>
        <tbody>
          {ordenadas.map((fila, indice) => (
            <tr key={`${fila.apodo}-${fila.fecha}-${indice}`}>
              <td>{indice + 1}</td>
              <td>{String(fila.apodo || '')}</td>
              <td>{`${fila.puntaje}/${fila.totalRondas || '-'}`}</td>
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
        <SubTabla filas={ranking} />
      )}
    </section>
  );
}
