import { useState } from 'react';
import { TablaRanking } from './TablaRanking.jsx';
import { Landing } from './landing/Landing.jsx';
import { obtenerOpcionesCantidadRondas } from '../../js/juego.js';
import { obtenerCantidadRondasNivel } from '../../js/accesibilidad.js';

export function VistaInicio({
  catalogo,
  progreso,
  preferencias,
  onCambiarPreferencias,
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

      <fieldset className="grupo-pref preferencias-juego">
        <legend>Preferencias del juego</legend>
        <div className="preferencias-juego__controles">
          <div className="control-select">
            <label htmlFor="pref-tiempo">Ritmo de las rondas</label>
            <select
              id="pref-tiempo"
              value={preferencias.modoCognitivo ? '0' : String(preferencias.duracionTemporizadorSeg)}
              disabled={preferencias.modoCognitivo}
              onChange={(e) => {
                const duracion = Number(e.target.value);
                onCambiarPreferencias({
                  duracionTemporizadorSeg: duracion,
                  temporizadorActivo: duracion > 0
                });
              }}
            >
              <option value="0">Sin temporizador</option>
              <option value="10">Rápido (10 s)</option>
              <option value="20">Normal (20 s)</option>
              <option value="30">Relajado (30 s)</option>
            </select>
            <p className="nota-pref" hidden={!preferencias.modoCognitivo}>
              El modo cognitivo mantiene el temporizador desactivado para evitar apuros.
            </p>
          </div>
          <div className="control-select">
            <label htmlFor="pref-idioma-contenido">Idioma del contenido</label>
            <select
              id="pref-idioma-contenido"
              value={preferencias.idiomaContenido}
              onChange={(e) => onCambiarPreferencias({ idiomaContenido: e.target.value })}
            >
              <option value="es">Español</option>
              <option value="en">Inglés</option>
              <option value="pt">Portugués</option>
            </select>
          </div>
        </div>
      </fieldset>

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
                {obtenerOpcionesCantidadRondas(nivel.items.length).length > 0 && (
                  <div className="control-select control-rondas-nivel">
                    <label htmlFor={`rondas-${nivel.id}`}>Rondas por partida</label>
                    <select
                      id={`rondas-${nivel.id}`}
                      value={obtenerOpcionesCantidadRondas(nivel.items.length).includes(
                        obtenerCantidadRondasNivel(preferencias, nivel.id)
                      )
                        ? obtenerCantidadRondasNivel(preferencias, nivel.id)
                        : obtenerOpcionesCantidadRondas(nivel.items.length).at(-1)}
                      onChange={(event) =>
                        onCambiarPreferencias({
                          rondasPorNivel: {
                            ...preferencias.rondasPorNivel,
                            [nivel.id]: Number(event.target.value)
                          }
                        })
                      }
                    >
                      {obtenerOpcionesCantidadRondas(nivel.items.length).map((cantidad) => (
                        <option key={cantidad} value={cantidad}>
                          {cantidad}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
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
