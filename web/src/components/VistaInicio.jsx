import { useState } from 'react';
import { TablaRanking } from './TablaRanking.jsx';
import { Landing } from './landing/Landing.jsx';

export function VistaInicio({
  catalogo,
  progreso,
  onIniciarNivel,
  onReiniciarProgreso,
  onGenerarPalabrasBedrock,
  nivelRanking,
  onCambiarNivelRanking,
  ranking,
  errorRanking,
  onJugar,
  onAbrirAccesibilidad
}) {
  const [generandoBedrock, setGenerandoBedrock] = useState(false);

  async function manejarBedrock(nivelId) {
    setGenerandoBedrock(true);
    try {
      await onGenerarPalabrasBedrock(nivelId);
    } finally {
      setGenerandoBedrock(false);
    }
  }

  return (
    <div id="vista-inicio">
      <Landing catalogo={catalogo} onJugar={onJugar} onAbrirAccesibilidad={onAbrirAccesibilidad} />

      <section
        id="niveles"
        className="seccion-app contenedor"
        aria-labelledby="titulo-niveles"
        tabIndex={-1}
      >
      <div className="barra-titulo-vista">
        <div>
          <h2 id="titulo-niveles">Elegí un nivel para empezar</h2>
          <p className="texto-intro">
            Cada ronda muestra un objetivo claro. Cuando acertás, aprendés un dato breve y podés continuar a tu ritmo.
          </p>
        </div>
        <button
          type="button"
          id="btn-reiniciar-progreso"
          className="btn btn--secundario"
          onClick={onReiniciarProgreso}
        >
          Reiniciar progreso guardado
        </button>
      </div>

      <div id="lista-niveles" className="grid-niveles">
        {catalogo.map((nivel) => {
          const prog = progreso.niveles[nivel.id];
          const textoProgreso = prog
            ? `Mejor marca: ${prog.mejorAciertos}/${prog.totalRondas} aciertos · Partidas completadas: ${prog.completadas}`
            : 'Sin partidas completadas todavía';

          return (
            <article
              key={nivel.id}
              className={`tarjeta-nivel${nivel.estado === 'completo' ? ' tarjeta-nivel--destacada' : ''}`}
            >
              <div className="tarjeta-nivel__cabecera">
                <h3>{nivel.titulo}</h3>
                {nivel.estado === 'completo' ? (
                  <span className="insignia insignia--completa">Nivel completo MVP</span>
                ) : (
                  <span className="insignia">Nivel base jugable</span>
                )}
              </div>
              <p className="tarjeta-nivel__desc">{nivel.descripcion}</p>
              <p className="tarjeta-nivel__meta">
                Rondas: {nivel.items.length} · {textoProgreso}
              </p>
              <div className="tarjeta-nivel__acciones">
                <button
                  type="button"
                  className="btn btn--primario"
                  onClick={() => onIniciarNivel(nivel.id)}
                >
                  Jugar {nivel.titulo}
                </button>
                {nivel.id === 'vocabulario' && (
                  <button
                    type="button"
                    className="btn btn--secundario"
                    disabled={generandoBedrock}
                    onClick={() => manejarBedrock(nivel.id)}
                  >
                    {generandoBedrock ? 'Generando palabras...' : 'Generar palabras (Bedrock / respaldo)'}
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
      </section>

      <div id="ranking" className="contenedor" tabIndex={-1}>
        <TablaRanking
          nivelId={nivelRanking}
          onCambiarNivel={onCambiarNivelRanking}
          ranking={ranking}
          errorRanking={errorRanking}
        />
      </div>
    </div>
  );
}
