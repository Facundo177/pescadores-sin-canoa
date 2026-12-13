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
        <div className="pie__barra">
          <p>© 2026 pescadores-sin-canoa · Hackathon Reto 4: Videojuegos con impacto social</p>
          <p>Progreso guardado localmente en tu navegador · Hecho con AWS</p>
        </div>
      </div>
    </footer>
  );
}
