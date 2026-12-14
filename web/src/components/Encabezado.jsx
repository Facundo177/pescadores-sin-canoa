export function Encabezado({ panelAbierto, onTogglePanel, onNavegar, onIrInicio, children }) {
  return (
    <header className="encabezado">
      <div className="contenedor encabezado__contenido">
        <button
          type="button"
          className="logo"
          onClick={onIrInicio}
          aria-label="Reflejos accesibles: ir al inicio"
        >
          <span className="titulo-app">Reflejos</span>
          <span className="subtitulo-app">accesibles</span>
        </button>

        <nav className="nav-principal" aria-label="Principal">
          <button type="button" className="btn btn--pill btn--primario" onClick={() => onNavegar('niveles')}>
            Jugar
          </button>
          <button type="button" className="btn btn--pill btn--secundario" onClick={() => onNavegar('modos')}>
            Modos
          </button>
          <button type="button" className="btn btn--pill btn--secundario" onClick={() => onNavegar('ranking')}>
            Ranking
          </button>
          <button
            type="button"
            id="btn-toggle-accesibilidad"
            className="btn btn--pill btn--secundario"
            aria-expanded={panelAbierto}
            aria-controls="panel-accesibilidad"
            onClick={onTogglePanel}
          >
            Accesibilidad
          </button>
        </nav>
      </div>
      {children}
    </header>
  );
}
