import { useEffect, useState } from 'react';
import { vibrar } from '../../js/haptica.js';
import { detenerVoz } from '../../js/voz.js';

function TooltipAyuda({ id, opcion, descripcion, activo, onAlternar, onDesactivar }) {
  return (
    <div className={`tooltip-ayuda${activo ? ' tooltip-ayuda--activo' : ''}`}>
      <button
        type="button"
        className="tooltip-ayuda__boton"
        aria-label={`Ayuda para ${opcion}`}
        aria-describedby={id}
        onFocus={onDesactivar}
        onBlur={onDesactivar}
        onPointerUp={(event) => {
          if (event.pointerType === 'touch') onAlternar(id);
        }}
      >
        <span aria-hidden="true">?</span>
      </button>
      <span id={id} className="tooltip-ayuda__texto" role="tooltip">
        {descripcion}
      </span>
    </div>
  );
}

export function PanelAccesibilidad({ preferencias, onCambiarPreferencias, abierto = true, onCerrar }) {
  const [tooltipActivo, setTooltipActivo] = useState(null);

  useEffect(() => {
    if (!tooltipActivo) return undefined;

    function cerrarAlTocarFuera(event) {
      if (!(event.target instanceof Element) || !event.target.closest('.tooltip-ayuda__boton')) {
        setTooltipActivo(null);
      }
    }

    document.addEventListener('pointerdown', cerrarAlTocarFuera);
    return () => document.removeEventListener('pointerdown', cerrarAlTocarFuera);
  }, [tooltipActivo]);

  function alternarTooltip(id) {
    setTooltipActivo((actual) => (actual === id ? null : id));
  }

  function desactivarTooltip() {
    setTooltipActivo(null);
  }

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
            <div className="control-con-ayuda">
              <label className="control-check">
                <input
                  type="checkbox"
                  id="pref-alto-contraste"
                  aria-describedby="ayuda-alto-contraste"
                  checked={preferencias.altoContraste}
                  onChange={(e) => onCambiarPreferencias({ altoContraste: e.target.checked })}
                />
                <span>Alto contraste</span>
              </label>
              <TooltipAyuda
                id="ayuda-alto-contraste"
                opcion="Alto contraste"
                descripcion="Aumenta la diferencia entre texto, fondo y botones para facilitar la lectura."
                activo={tooltipActivo === 'ayuda-alto-contraste'}
                onAlternar={alternarTooltip}
                onDesactivar={desactivarTooltip}
              />
            </div>
            <div className="control-con-ayuda">
              <label className="control-check">
                <input
                  type="checkbox"
                  id="pref-letra-grande"
                  aria-describedby="ayuda-letra-grande"
                  checked={preferencias.letraGrande}
                  onChange={(e) => onCambiarPreferencias({ letraGrande: e.target.checked })}
                />
                <span>Letra grande</span>
              </label>
              <TooltipAyuda
                id="ayuda-letra-grande"
                opcion="Letra grande"
                descripcion="Amplía el texto y algunos controles para que sean más fáciles de ver."
                activo={tooltipActivo === 'ayuda-letra-grande'}
                onAlternar={alternarTooltip}
                onDesactivar={desactivarTooltip}
              />
            </div>
            <div className="control-con-ayuda">
              <label className="control-check">
                <input
                  type="checkbox"
                  id="pref-lectura-voz"
                  aria-describedby="ayuda-lectura-voz"
                  checked={preferencias.lecturaVoz}
                  onChange={(e) => {
                    onCambiarPreferencias({ lecturaVoz: e.target.checked });
                    if (!e.target.checked) detenerVoz();
                  }}
                />
                <span>Retroalimentación por voz</span>
              </label>
              <TooltipAyuda
                id="ayuda-lectura-voz"
                opcion="Retroalimentación por voz"
                descripcion="Lee instrucciones y resultados; la pronunciación depende de las voces disponibles en el dispositivo."
                activo={tooltipActivo === 'ayuda-lectura-voz'}
                onAlternar={alternarTooltip}
                onDesactivar={desactivarTooltip}
              />
            </div>
            <div className="control-con-ayuda">
              <label className="control-check">
                <input
                  type="checkbox"
                  id="pref-vibracion"
                  aria-describedby="ayuda-vibracion"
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
              <TooltipAyuda
                id="ayuda-vibracion"
                opcion="Vibración en celular"
                descripcion="Usa vibraciones breves para señalar aciertos, errores y el foco de navegación."
                activo={tooltipActivo === 'ayuda-vibracion'}
                onAlternar={alternarTooltip}
                onDesactivar={desactivarTooltip}
              />
            </div>
            <div className="control-con-ayuda">
              <label className="control-check">
                <input
                  type="checkbox"
                  id="pref-modo-pictografico"
                  aria-describedby="ayuda-modo-pictografico"
                  checked={preferencias.modoPictografico}
                  onChange={(e) => onCambiarPreferencias({ modoPictografico: e.target.checked })}
                />
                <span>Modo pictográfico</span>
              </label>
              <TooltipAyuda
                id="ayuda-modo-pictografico"
                opcion="Modo pictográfico"
                descripcion="Agranda los símbolos y emojis como apoyo visual, sin reemplazar las etiquetas."
                activo={tooltipActivo === 'ayuda-modo-pictografico'}
                onAlternar={alternarTooltip}
                onDesactivar={desactivarTooltip}
              />
            </div>
          </fieldset>

          <fieldset className="grupo-pref">
            <legend>Motriz (prioridad alta)</legend>
            <div className="control-con-ayuda">
              <label className="control-check">
                <input
                  type="checkbox"
                  id="pref-modo-switch"
                  aria-describedby="ayuda-modo-switch"
                  checked={preferencias.modoSwitch}
                  onChange={(e) => onCambiarPreferencias({ modoSwitch: e.target.checked })}
                />
                <span>Modo un botón / Switch (escaneo)</span>
              </label>
              <TooltipAyuda
                id="ayuda-modo-switch"
                opcion="Modo un botón o Switch"
                descripcion="Resalta las opciones automáticamente para seleccionarlas usando un solo botón."
                activo={tooltipActivo === 'ayuda-modo-switch'}
                onAlternar={alternarTooltip}
                onDesactivar={desactivarTooltip}
              />
            </div>
            <div id="grupo-velocidad-switch" className="control-select" hidden={!preferencias.modoSwitch}>
              <div className="control-label-ayuda">
                <label htmlFor="pref-velocidad-switch">Velocidad de escaneo</label>
                <TooltipAyuda
                  id="ayuda-velocidad-switch"
                  opcion="Velocidad de escaneo"
                  descripcion="Ajusta cuánto tiempo espera el resaltado en cada opción."
                  activo={tooltipActivo === 'ayuda-velocidad-switch'}
                  onAlternar={alternarTooltip}
                  onDesactivar={desactivarTooltip}
                />
              </div>
              <select
                id="pref-velocidad-switch"
                aria-describedby="ayuda-velocidad-switch"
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

          <fieldset className="grupo-pref grupo-pref--tooltip-izquierda">
            <legend>Cognitiva</legend>
            <div className="control-con-ayuda">
              <label className="control-check">
                <input
                  type="checkbox"
                  id="pref-modo-cognitivo"
                  aria-describedby="ayuda-modo-cognitivo"
                  checked={preferencias.modoCognitivo}
                  onChange={(e) => onCambiarPreferencias({ modoCognitivo: e.target.checked })}
                />
                <span>Modo cognitivo (simple, máx. 3 opciones)</span>
              </label>
              <TooltipAyuda
                id="ayuda-modo-cognitivo"
                opcion="Modo cognitivo"
                descripcion="Reduce las opciones a un máximo de tres y desactiva el temporizador."
                activo={tooltipActivo === 'ayuda-modo-cognitivo'}
                onAlternar={alternarTooltip}
                onDesactivar={desactivarTooltip}
              />
            </div>
          </fieldset>
        </div>
      </div>
    </section>
  );
}
