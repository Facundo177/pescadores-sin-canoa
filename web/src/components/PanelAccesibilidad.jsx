import { vibrar } from '../../js/haptica.js';
import { detenerVoz } from '../../js/voz.js';

export function PanelAccesibilidad({ preferencias, onCambiarPreferencias, abierto = true, onCerrar }) {
  return (
    <section
      id="panel-accesibilidad"
      className="panel-accesibilidad"
      aria-labelledby="titulo-accesibilidad"
      hidden={!abierto}
    >
      <div className="contenedor">
        <div className="panel-accesibilidad__cabecera">
          <div>
            <h2 id="titulo-accesibilidad">Opciones de accesibilidad</h2>
            <p className="panel-accesibilidad__ayuda">
              Podés activar o cambiar cualquier modalidad en todo momento. Sin tiempo por defecto.
            </p>
          </div>
          {onCerrar && (
            <button type="button" className="btn btn--pill btn--secundario" onClick={onCerrar}>
              Cerrar panel
            </button>
          )}
        </div>

        <div className="grid-preferencias">
          <fieldset className="grupo-pref">
            <legend>Visual (prioridad alta)</legend>
            <label className="control-check">
              <input
                type="checkbox"
                id="pref-alto-contraste"
                checked={preferencias.altoContraste}
                onChange={(e) => onCambiarPreferencias({ altoContraste: e.target.checked })}
              />
              <span>Alto contraste</span>
            </label>
            <label className="control-check">
              <input
                type="checkbox"
                id="pref-letra-grande"
                checked={preferencias.letraGrande}
                onChange={(e) => onCambiarPreferencias({ letraGrande: e.target.checked })}
              />
              <span>Letra grande</span>
            </label>
            <label className="control-check">
              <input
                type="checkbox"
                id="pref-lectura-voz"
                checked={preferencias.lecturaVoz}
                onChange={(e) => {
                  onCambiarPreferencias({ lecturaVoz: e.target.checked });
                  if (!e.target.checked) detenerVoz();
                }}
              />
              <span>Retroalimentación por voz</span>
            </label>
            <label className="control-check">
              <input
                type="checkbox"
                id="pref-vibracion"
                checked={preferencias.vibracionBajaVision}
                onChange={(e) => {
                  onCambiarPreferencias({ vibracionBajaVision: e.target.checked });
                  if (e.target.checked) {
                    vibrar('foco', { habilitado: true });
                  }
                }}
              />
              <span>Vibración en celular (baja visión)</span>
            </label>
            <label className="control-check">
              <input
                type="checkbox"
                id="pref-modo-pictografico"
                checked={preferencias.modoPictografico}
                onChange={(e) => onCambiarPreferencias({ modoPictografico: e.target.checked })}
              />
              <span>Modo pictográfico / auditivo</span>
            </label>
          </fieldset>

          <fieldset className="grupo-pref">
            <legend>Motriz (prioridad alta)</legend>
            <label className="control-check">
              <input
                type="checkbox"
                id="pref-modo-switch"
                checked={preferencias.modoSwitch}
                onChange={(e) => onCambiarPreferencias({ modoSwitch: e.target.checked })}
              />
              <span>Modo un botón / Switch (escaneo)</span>
            </label>
            <div id="grupo-velocidad-switch" className="control-select" hidden={!preferencias.modoSwitch}>
              <label htmlFor="pref-velocidad-switch">Velocidad de escaneo</label>
              <select
                id="pref-velocidad-switch"
                value={String(preferencias.velocidadEscaneoMs)}
                onChange={(e) => onCambiarPreferencias({ velocidadEscaneoMs: Number(e.target.value) })}
              >
                <option value="3200">Lenta (3,2 s)</option>
                <option value="2200">Media (2,2 s)</option>
                <option value="1500">Rápida (1,5 s)</option>
              </select>
            </div>
            <p className="nota-pref">
              Atajos: teclas 1-4, flechas, Tab, Enter o Espacio. Sin arrastrar ni doble clic.
            </p>
          </fieldset>

          <fieldset className="grupo-pref">
            <legend>Cognitiva y ritmo</legend>
            <label className="control-check">
              <input
                type="checkbox"
                id="pref-modo-cognitivo"
                checked={preferencias.modoCognitivo}
                onChange={(e) => onCambiarPreferencias({ modoCognitivo: e.target.checked })}
              />
              <span>Modo cognitivo (simple, máx. 3 opciones)</span>
            </label>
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
            </div>
            <p id="aviso-cognitivo-timer" className="nota-pref" hidden={!preferencias.modoCognitivo}>
              El modo cognitivo mantiene el temporizador desactivado para evitar apuros.
            </p>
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
          </fieldset>
        </div>
      </div>
    </section>
  );
}
