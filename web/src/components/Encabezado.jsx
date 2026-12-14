import { useEffect, useState } from 'react';

export function Encabezado({ panelAbierto, onTogglePanel, onNavegar, onIrInicio, children }) {
  const [conScroll, setConScroll] = useState(false);

  useEffect(() => {
    const actualizar = () => setConScroll(window.scrollY > 8);
    actualizar();
    window.addEventListener('scroll', actualizar, { passive: true });
    return () => window.removeEventListener('scroll', actualizar);
  }, []);

  return (
    <header className={`encabezado${conScroll || panelAbierto ? ' encabezado--elevado' : ''}`}>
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
