import { obtenerApiBaseUrl } from '../../js/api.js';

export function TablaRanking({ nivelId, onCambiarNivel, ranking, errorRanking }) {
  const tieneApi = Boolean(obtenerApiBaseUrl());

  return (
    <section id="seccion-ranking" className="seccion-ranking" aria-labelledby="titulo-ranking">
      <div className="seccion-ranking__cabecera">
        <div>
          <h3 id="titulo-ranking">Tabla de líderes</h3>
          <p id="origen-ranking" className="nota-pref">
            {tieneApi
              ? 'Conectado a Amazon API Gateway + Lambda + DynamoDB'
              : 'Modo local (sin VITE_API_BASE_URL): puntajes guardados en este navegador'}
          </p>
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

      <div className="tabla-contenedor">
        <table className="tabla-ranking">
          <caption className="sr-only">Mejores puntajes por nivel</caption>
          <thead>
            <tr>
              <th scope="col">#</th>
              <th scope="col">Apodo</th>
              <th scope="col">Puntaje</th>
              <th scope="col">Fecha</th>
            </tr>
          </thead>
          <tbody id="cuerpo-tabla-ranking">
            {errorRanking ? (
              <tr>
                <td colSpan={4}>No se pudo cargar la tabla de líderes: {errorRanking}</td>
              </tr>
            ) : !ranking.length ? (
              <tr>
                <td colSpan={4}>Todavía no hay puntajes registrados en este nivel.</td>
              </tr>
            ) : (
              ranking.map((fila, indice) => (
                <tr key={`${fila.apodo}-${fila.fecha}-${indice}`}>
                  <td>{indice + 1}</td>
                  <td>{String(fila.apodo || '')}</td>
                  <td>{`${fila.puntaje}/${fila.totalRondas || '-'}`}</td>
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
