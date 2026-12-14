import equipo from '../../../data/equipo.json';

export function PiePagina({ onNavegar, onAbrirAccesibilidad }) {
  return (
    <footer className="pie">
      <div className="contenedor">
        <nav aria-label="Pie de página">
          <ul className="pie__links">
            <li>
              <button type="button" className="pie__link" onClick={() => onNavegar('niveles')}>
                Niveles
              </button>
            </li>
            <li>
              <button type="button" className="pie__link" onClick={() => onNavegar('como-funciona')}>
                Cómo funciona
              </button>
            </li>
            <li>
              <button type="button" className="pie__link" onClick={onAbrirAccesibilidad}>
                Accesibilidad
              </button>
            </li>
            <li>
              <button type="button" className="pie__link" onClick={() => onNavegar('ranking')}>
                Ranking
              </button>
            </li>
          </ul>
        </nav>

        <section className="pie__equipo" aria-labelledby="titulo-equipo">
          <h2 id="titulo-equipo" className="pie__equipo-titulo">
            Equipo {equipo.equipo}
          </h2>
          <ul className="pie__integrantes">
            {equipo.integrantes.map((p) => (
              <li key={p.usuario || p.nombre} className="pie__integrante">
                <span className="pie__nombre">{p.nombre}</span>
                {p.usuario &&
                  (p.enlace ? (
                    <a className="pie__usuario" href={p.enlace} target="_blank" rel="noopener noreferrer">
                      {p.usuario}
                      <span className="sr-only"> (se abre en una pestaña nueva)</span>
                    </a>
                  ) : (
                    <span className="pie__usuario">{p.usuario}</span>
                  ))}
              </li>
            ))}
          </ul>
        </section>

        <div className="pie__barra">
          <p>
            © {equipo.anio} {equipo.equipo} · {equipo.evento}
          </p>
          <p>{(equipo.notas || []).join(' · ')}</p>
        </div>
      </div>
    </footer>
  );
}
