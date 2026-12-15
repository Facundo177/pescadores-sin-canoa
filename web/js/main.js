import {
  avanzarRonda,
  crearPartida,
  evaluarSeleccion,
  obtenerResumenPartida,
  obtenerRondaActual
} from './juego.js';
import { cargarNiveles, localizarCatalogo } from './niveles.js';
import {
  aplicarPreferenciasDOM,
  cargarPreferencias,
  guardarPreferencias,
  normalizarPreferencias
} from './accesibilidad.js';
import { detenerVoz, hablar } from './voz.js';
import { vibrar } from './haptica.js';
import {
  guardarPuntajeRanking,
  obtenerApiBaseUrl,
  obtenerRanking,
  solicitarPalabrasBedrock
} from './api.js';
import {
  cargarProgreso,
  obtenerProgresoNivel,
  registrarResultadoNivel,
  reiniciarProgreso
} from './progreso.js';

const appState = {
  catalogo: [],
  catalogoOriginal: [],
  preferencias: cargarPreferencias(),
  partida: null,
  timerId: null,
  timerAvisadoCincoSegundos: false,
  segundosRestantes: 0,
  switchTimerId: null,
  switchIndice: -1,
  switchTargets: []
};

const dom = {};

function cachearDOM() {
  dom.statusLive = document.getElementById('status-live');
  dom.vistaInicio = document.getElementById('vista-inicio');
  dom.vistaJuego = document.getElementById('vista-juego');
  dom.vistaResumen = document.getElementById('vista-resumen');
  dom.listaNiveles = document.getElementById('lista-niveles');
  dom.errorCarga = document.getElementById('error-carga');

  // Preferencias rápidas y panel de accesibilidad
  dom.chkAltoContraste = document.getElementById('pref-alto-contraste');
  dom.chkLetraGrande = document.getElementById('pref-letra-grande');
  dom.chkLecturaVoz = document.getElementById('pref-lectura-voz');
  dom.chkVibracion = document.getElementById('pref-vibracion');
  dom.chkModoPictografico = document.getElementById('pref-modo-pictografico');
  dom.chkModoSwitch = document.getElementById('pref-modo-switch');
  dom.selVelocidadSwitch = document.getElementById('pref-velocidad-switch');
  dom.grupoVelocidadSwitch = document.getElementById('grupo-velocidad-switch');
  dom.chkModoCognitivo = document.getElementById('pref-modo-cognitivo');
  dom.selTiempo = document.getElementById('pref-tiempo');
  dom.selIdiomaContenido = document.getElementById('pref-idioma-contenido');
  dom.avisoCognitivoTimer = document.getElementById('aviso-cognitivo-timer');
  dom.btnReiniciarProgreso = document.getElementById('btn-reiniciar-progreso');

  // Vista de juego
  dom.tituloNivelActivo = document.getElementById('titulo-nivel-activo');
  dom.indicadorRonda = document.getElementById('indicador-ronda');
  dom.indicadorPuntaje = document.getElementById('indicador-puntaje');
  dom.cajaTemporizador = document.getElementById('caja-temporizador');
  dom.textoTemporizador = document.getElementById('texto-temporizador');
  dom.consignaTexto = document.getElementById('consigna-texto');
  dom.pistaObjetivo = document.getElementById('pista-objetivo');
  dom.btnRepetirVoz = document.getElementById('btn-repetir-voz');
  dom.btnVolverInicio = document.getElementById('btn-volver-inicio');
  dom.gridOpciones = document.getElementById('grid-opciones');
  dom.panelFeedback = document.getElementById('panel-feedback');
  dom.feedbackTitulo = document.getElementById('feedback-titulo');
  dom.feedbackTexto = document.getElementById('feedback-texto');
  dom.btnSiguiente = document.getElementById('btn-siguiente');
  dom.barraSwitch = document.getElementById('barra-switch');
  dom.btnUnicoSwitch = document.getElementById('btn-unico-switch');
  dom.textoEstadoSwitch = document.getElementById('texto-estado-switch');

  // Vista resumen
  dom.resumenTitulo = document.getElementById('resumen-titulo');
  dom.resumenDetalle = document.getElementById('resumen-detalle');
  dom.resumenAprendizajes = document.getElementById('resumen-aprendizajes');
  dom.formGuardarPuntaje = document.getElementById('form-guardar-puntaje');
  dom.inputApodo = document.getElementById('input-apodo');
  dom.btnGuardarPuntaje = document.getElementById('btn-guardar-puntaje');
  dom.estadoGuardadoRanking = document.getElementById('estado-guardado-ranking');
  dom.btnJugarDeNuevo = document.getElementById('btn-jugar-de-nuevo');
  dom.btnElegirOtroNivel = document.getElementById('btn-elegir-otro-nivel');

  // Tabla de líderes
  dom.selectNivelRanking = document.getElementById('select-nivel-ranking');
  dom.origenRanking = document.getElementById('origen-ranking');
  dom.cuerpoTablaRanking = document.getElementById('cuerpo-tabla-ranking');
}

function anunciar(mensaje) {
  if (!dom.statusLive) return;
  dom.statusLive.textContent = '';
  window.setTimeout(() => {
    dom.statusLive.textContent = mensaje;
  }, 30);
}

function hablarContenido({ texto, audioUrl, habilitado = appState.preferencias.lecturaVoz }) {
  return hablar({
    texto,
    audioUrl: appState.preferencias.idiomaContenido === 'es' ? audioUrl : undefined,
    habilitado,
    idioma: 'es'
  });
}

function actualizarControlesPreferencias() {
  const p = appState.preferencias;
  dom.chkAltoContraste.checked = p.altoContraste;
  dom.chkLetraGrande.checked = p.letraGrande;
  dom.chkLecturaVoz.checked = p.lecturaVoz;
  dom.chkVibracion.checked = p.vibracionBajaVision;
  dom.chkModoPictografico.checked = p.modoPictografico;
  dom.chkModoSwitch.checked = p.modoSwitch;
  dom.selVelocidadSwitch.value = String(p.velocidadEscaneoMs);
  dom.grupoVelocidadSwitch.hidden = !p.modoSwitch;
  dom.chkModoCognitivo.checked = p.modoCognitivo;
  dom.selTiempo.value = p.modoCognitivo ? '0' : String(p.duracionTemporizadorSeg);
  dom.selTiempo.disabled = p.modoCognitivo;
  dom.selIdiomaContenido.value = p.idiomaContenido;
  dom.avisoCognitivoTimer.hidden = !p.modoCognitivo;

  aplicarPreferenciasDOM(p);
}

function cambiarPreferencias(parcial) {
  const prevCognitivo = appState.preferencias.modoCognitivo;
  const idiomaAnterior = appState.preferencias.idiomaContenido;
  appState.preferencias = guardarPreferencias(
    normalizarPreferencias({ ...appState.preferencias, ...parcial })
  );
  actualizarControlesPreferencias();

  if (idiomaAnterior !== appState.preferencias.idiomaContenido) {
    appState.catalogo = localizarCatalogo(
      appState.catalogoOriginal,
      appState.preferencias.idiomaContenido
    );
    renderizarCatalogoNiveles();
    if (appState.partida && appState.partida.estado !== 'completado') {
      const nivelActual = appState.catalogo.find((nivel) => nivel.id === appState.partida.nivelId);
      if (nivelActual) iniciarNivel(nivelActual.id);
    }
  }

  // Si estamos jugando, ajustar temporizador y escaneo switch en vivo
  if (appState.partida && appState.partida.estado !== 'completado') {
    if (!appState.preferencias.temporizadorActivo) {
      detenerTemporizador();
      dom.cajaTemporizador.hidden = true;
    } else if (appState.partida.estado === 'jugando' && !appState.timerId) {
      iniciarTemporizador();
    }

    if (prevCognitivo !== appState.preferencias.modoCognitivo) {
      const nivelActual = appState.catalogo.find((n) => n.id === appState.partida.nivelId);
      if (nivelActual) {
        iniciarNivel(nivelActual.id);
        return;
      }
    }

    actualizarEscaneoSwitch();
  }
}

function mostrarVista(vista) {
  dom.vistaInicio.hidden = vista !== 'inicio';
  dom.vistaJuego.hidden = vista !== 'juego';
  dom.vistaResumen.hidden = vista !== 'resumen';
}

function renderizarCatalogoNiveles() {
  const progreso = cargarProgreso();
  dom.listaNiveles.innerHTML = '';

  appState.catalogo.forEach((nivel) => {
    const prog = progreso.niveles[nivel.id];
    const card = document.createElement('article');
    card.className = 'tarjeta-nivel';
    if (nivel.estado === 'completo') {
      card.classList.add('tarjeta-nivel--destacada');
    }

    const badgeEstado =
      nivel.estado === 'completo'
        ? '<span class="insignia insignia--completa">Nivel completo MVP</span>'
        : '<span class="insignia">Nivel base jugable</span>';

    const textoProgreso = prog
      ? `Mejor marca: ${prog.mejorAciertos}/${prog.totalRondas} aciertos · Partidas completadas: ${prog.completadas}`
      : 'Sin partidas completadas todavía';

    const botonBedrock =
      nivel.id === 'vocabulario'
        ? `<button type="button" class="btn btn--secundario" data-bedrock-nivel="${nivel.id}">
             Generar palabras (Bedrock / respaldo)
           </button>`
        : '';

    card.innerHTML = `
      <div class="tarjeta-nivel__cabecera">
        <h3>${nivel.titulo}</h3>
        ${badgeEstado}
      </div>
      <p class="tarjeta-nivel__desc">${nivel.descripcion}</p>
      <p class="tarjeta-nivel__meta">Rondas: ${nivel.items.length} · ${textoProgreso}</p>
      <div class="tarjeta-nivel__acciones">
        <button type="button" class="btn btn--primario" data-nivel-id="${nivel.id}">
          Jugar ${nivel.titulo}
        </button>
        ${botonBedrock}
      </div>
    `;

    const btn = card.querySelector('[data-nivel-id]');
    btn.addEventListener('click', () => iniciarNivel(nivel.id));

    const btnBedrock = card.querySelector('[data-bedrock-nivel]');
    if (btnBedrock) {
      btnBedrock.addEventListener('click', () => manejarGenerarPalabrasBedrock(nivel.id, btnBedrock));
    }

    dom.listaNiveles.appendChild(card);
  });
}

async function manejarGenerarPalabrasBedrock(nivelId, boton) {
  const nivel = appState.catalogo.find((n) => n.id === nivelId);
  if (!nivel) return;

  boton.disabled = true;
  const textoOriginal = boton.textContent;
  boton.textContent = 'Generando palabras...';

  try {
    const resultado = await solicitarPalabrasBedrock(nivelId, {
      cantidad: 4,
      idioma: appState.preferencias.idiomaContenido
    });
    if (resultado.items && resultado.items.length > 0) {
      nivel.items = resultado.items.map((item) => ({
        ...item,
        imagen: null,
        imagenId: undefined
      }));
      renderizarCatalogoNiveles();
      anunciar(`Se cargaron ${resultado.items.length} palabras nuevas (${resultado.origen}).`);
    } else {
      anunciar(
        'Sin API Gateway configurado: se mantiene la lista fija de palabras de data/niveles.json.'
      );
    }
  } catch (error) {
    anunciar(`No se pudo consultar Bedrock, se mantiene la lista fija: ${error.message}`);
  } finally {
    if (document.body.contains(boton)) {
      boton.disabled = false;
      boton.textContent = textoOriginal;
    }
  }
}

async function renderizarTablaRanking(nivelId = dom.selectNivelRanking.value) {
  const tieneApi = Boolean(obtenerApiBaseUrl());
  dom.origenRanking.textContent = tieneApi
    ? 'Conectado a Amazon API Gateway + Lambda + DynamoDB'
    : 'Modo local (sin VITE_API_BASE_URL): puntajes guardados en este navegador';

  try {
    const { ranking } = await obtenerRanking(nivelId, { limite: 10 });
    dom.cuerpoTablaRanking.innerHTML = '';

    if (!ranking.length) {
      dom.cuerpoTablaRanking.innerHTML =
        '<tr><td colspan="4">Todavía no hay puntajes registrados en este nivel.</td></tr>';
      return;
    }

    ranking.forEach((fila, indice) => {
      const tr = document.createElement('tr');
      const fechaTexto = fila.fecha
        ? new Date(fila.fecha).toLocaleDateString('es-AR')
        : '-';

      const celdas = [
        String(indice + 1),
        String(fila.apodo || ''),
        `${fila.puntaje}/${fila.totalRondas || '-'}`,
        fechaTexto
      ];
      celdas.forEach((valor) => {
        const td = document.createElement('td');
        td.textContent = valor;
        tr.appendChild(td);
      });
      dom.cuerpoTablaRanking.appendChild(tr);
    });
  } catch (error) {
    dom.cuerpoTablaRanking.innerHTML = `<tr><td colspan="4">No se pudo cargar la tabla de líderes: ${error.message}</td></tr>`;
  }
}

function detenerTemporizador() {
  if (appState.timerId !== null) {
    window.clearInterval(appState.timerId);
    appState.timerId = null;
  }
}

function iniciarTemporizador() {
  detenerTemporizador();
  if (!appState.preferencias.temporizadorActivo || appState.preferencias.modoCognitivo) {
    dom.cajaTemporizador.hidden = true;
    return;
  }

  appState.segundosRestantes = appState.preferencias.duracionTemporizadorSeg;
  appState.timerAvisadoCincoSegundos = false;
  dom.cajaTemporizador.hidden = false;
  dom.textoTemporizador.textContent = `${appState.segundosRestantes} s`;

  appState.timerId = window.setInterval(() => {
    if (document.hidden) return;
    appState.segundosRestantes -= 1;
    dom.textoTemporizador.textContent = `${Math.max(0, appState.segundosRestantes)} s`;

    if (appState.segundosRestantes === 5 && !appState.timerAvisadoCincoSegundos) {
      appState.timerAvisadoCincoSegundos = true;
      const aviso = 'Quedan 5 segundos. Podés elegir una opción o desactivar el tiempo.';
      anunciar(aviso);
      hablarContenido({ texto: aviso, habilitado: appState.preferencias.lecturaVoz });
      vibrar('foco', { habilitado: appState.preferencias.vibracionBajaVision });
    }

    if (appState.segundosRestantes <= 0) {
      detenerTemporizador();
      const ronda = obtenerRondaActual(appState.partida);
      if (ronda && appState.partida.estado === 'jugando') {
        const aviso = `Se acabó el tiempo opcional. Seguimos sin apuro: buscá ${ronda.objetivo.etiqueta}.`;
        mostrarFeedback({
          tipo: 'aviso',
          titulo: 'Tiempo cumplido',
          texto: aviso
        });
        hablarContenido({
          texto: aviso,
          habilitado: appState.preferencias.lecturaVoz
        });
      }
    }
  }, 1000);
}

function detenerEscaneoSwitch() {
  if (appState.switchTimerId !== null) {
    window.clearInterval(appState.switchTimerId);
    appState.switchTimerId = null;
  }
  appState.switchTargets.forEach((el) => el.classList.remove('switch-foco'));
  appState.switchTargets = [];
  appState.switchIndice = -1;
}

function resaltarIndiceSwitch(indice) {
  appState.switchTargets.forEach((el, idx) => {
    const activo = idx === indice;
    el.classList.toggle('switch-foco', activo);
  });

  const actual = appState.switchTargets[indice];
  if (actual) {
    const etiqueta = actual.getAttribute('aria-label') || actual.textContent.trim();
    dom.textoEstadoSwitch.textContent = `Elemento enfocado: ${etiqueta}. Pulsá Espacio, Enter o el botón único para seleccionarlo.`;
    vibrar('foco', { habilitado: appState.preferencias.vibracionBajaVision });
  }
}

function actualizarEscaneoSwitch() {
  detenerEscaneoSwitch();

  const activo = appState.preferencias.modoSwitch && appState.partida && appState.partida.estado !== 'completado';
  dom.barraSwitch.hidden = !activo;
  if (!activo) return;

  if (appState.partida.estado === 'jugando') {
    appState.switchTargets = Array.from(
      dom.gridOpciones.querySelectorAll('button.opcion-btn:not(:disabled)')
    );
  } else if (appState.partida.estado === 'ronda_resuelta') {
    appState.switchTargets = [dom.btnSiguiente];
  }

  if (appState.switchTargets.length === 0) return;

  appState.switchIndice = 0;
  resaltarIndiceSwitch(0);

  if (appState.switchTargets.length > 1) {
    appState.switchTimerId = window.setInterval(() => {
      if (!appState.switchTargets.length) return;
      appState.switchIndice = (appState.switchIndice + 1) % appState.switchTargets.length;
      resaltarIndiceSwitch(appState.switchIndice);
    }, appState.preferencias.velocidadEscaneoMs);
  }
}

function activarElementoSwitchActual() {
  if (!appState.preferencias.modoSwitch || appState.switchTargets.length === 0) {
    return;
  }
  const idx = appState.switchIndice >= 0 ? appState.switchIndice : 0;
  const objetivo = appState.switchTargets[idx];
  if (objetivo && !objetivo.disabled) {
    objetivo.click();
  }
}

function mostrarFeedback({ tipo, titulo, texto }) {
  dom.panelFeedback.hidden = false;
  dom.panelFeedback.className = `panel-feedback panel-feedback--${tipo}`;
  dom.feedbackTitulo.textContent = titulo;
  dom.feedbackTexto.textContent = texto;
  anunciar(`${titulo}. ${texto}`);
}

function ocultarFeedback() {
  dom.panelFeedback.hidden = true;
  dom.panelFeedback.className = 'panel-feedback';
  dom.feedbackTitulo.textContent = '';
  dom.feedbackTexto.textContent = '';
}

function renderizarContenidoOpcion(opcion, tipoObjetivo, indice) {
  const atajo = `<span class="opcion-btn__atajo" aria-hidden="true">${indice + 1}</span>`;

  if (tipoObjetivo === 'color') {
    return `
      ${atajo}
      <span
        class="opcion-muestra-color"
        style="background-color: ${opcion.valorVisual}; color: ${opcion.contrasteTexto || '#FFFFFF'};"
        aria-hidden="true"
      >
        <span class="opcion-muestra-simbolo">${opcion.simbolo || ''}</span>
      </span>
      <span class="opcion-btn__etiqueta">${opcion.etiqueta}</span>
    `;
  }

  return `
    ${atajo}
    <span class="opcion-muestra-texto" aria-hidden="true">${opcion.simbolo || opcion.valorVisual?.charAt(0).toLocaleUpperCase() || opcion.etiqueta?.charAt(0).toLocaleUpperCase() || ''}</span>
    <span class="opcion-btn__etiqueta">${opcion.etiqueta}</span>
  `;
}

function renderizarRonda() {
  const partida = appState.partida;
  const ronda = obtenerRondaActual(partida);
  if (!ronda) return;

  dom.tituloNivelActivo.textContent = `Nivel: ${partida.nivelTitulo}`;
  dom.indicadorRonda.textContent = `Ronda ${ronda.numero} de ${ronda.total}`;
  dom.indicadorPuntaje.textContent = `Aciertos: ${partida.aciertos}`;

  dom.consignaTexto.textContent = ronda.objetivo.consigna;
  dom.pistaObjetivo.hidden = appState.preferencias.modoCognitivo || !ronda.objetivo.pista;
  dom.pistaObjetivo.textContent = ronda.objetivo.pista
    ? `Referencia accesible: ${ronda.objetivo.pista}`
    : '';

  dom.gridOpciones.innerHTML = '';
  ronda.opciones.forEach((opcion, indice) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'opcion-btn';
    btn.dataset.opcionId = opcion.id;
    btn.setAttribute(
      'aria-label',
      `${opcion.etiqueta}${opcion.pista ? ` (${opcion.pista})` : ''} - Tecla ${indice + 1}`
    );

    const yaDescartada = partida.opcionesDescartadas.includes(opcion.id);
    if (yaDescartada) {
      btn.classList.add('opcion-btn--descartada');
      btn.setAttribute(
        'aria-label',
        `${opcion.etiqueta}${opcion.pista ? ` (${opcion.pista})` : ''}. Opción ya intentada. Tecla ${indice + 1}`
      );
    }

    btn.innerHTML = renderizarContenidoOpcion(opcion, partida.tipoObjetivo, indice);
    btn.addEventListener('click', () => manejarSeleccionOpcion(opcion.id));
    dom.gridOpciones.appendChild(btn);
  });

  if (partida.estado === 'jugando') {
    ocultarFeedback();
    dom.btnSiguiente.hidden = true;
    iniciarTemporizador();
    hablarContenido({
      texto: ronda.objetivo.consigna,
      audioUrl: ronda.objetivo.audioObjetivo,
      habilitado: appState.preferencias.lecturaVoz
    });
    anunciar(`Ronda ${ronda.numero} de ${ronda.total}. ${ronda.objetivo.consigna}`);
  }

  actualizarEscaneoSwitch();
}

function manejarSeleccionOpcion(opcionId) {
  if (!appState.partida || appState.partida.estado !== 'jugando') {
    return;
  }

  const { estado, resultado } = evaluarSeleccion(appState.partida, opcionId);
  if (!resultado.valido) return;

  appState.partida = estado;

  if (resultado.acierto) {
    detenerTemporizador();
    dom.indicadorPuntaje.textContent = `Aciertos: ${appState.partida.aciertos}`;

    // Deshabilitar opciones tras acertar para enfocar la lectura del aprendizaje
    dom.gridOpciones.querySelectorAll('button.opcion-btn').forEach((btn) => {
      btn.disabled = true;
      if (btn.dataset.opcionId === resultado.objetivo.id) {
        btn.classList.add('opcion-btn--correcta');
      }
    });

    mostrarFeedback({
      tipo: 'exito',
      titulo: `¡Correcto: ${resultado.objetivo.etiqueta}!`,
      texto: resultado.aprendizaje
    });

    dom.btnSiguiente.hidden = false;
    dom.btnSiguiente.textContent = resultado.esUltimaRonda ? 'Ver resumen final' : 'Siguiente ronda';

    hablarContenido({
      texto: resultado.aprendizaje,
      audioUrl: resultado.objetivo.audioAprendizaje,
      habilitado: appState.preferencias.lecturaVoz
    });
    vibrar('acierto', { habilitado: appState.preferencias.vibracionBajaVision });

    actualizarEscaneoSwitch();
    if (!appState.preferencias.modoSwitch) {
      dom.btnSiguiente.focus();
    }
    return;
  }

  // Error amigable: marca la opción intentada y deja seguir intentando
  const btnErroneo = dom.gridOpciones.querySelector(`[data-opcion-id="${opcionId}"]`);
  if (btnErroneo) {
    btnErroneo.classList.add('opcion-btn--descartada');
  }

  mostrarFeedback({
    tipo: 'intento',
    titulo: 'Casi, probemos otra opción',
    texto: resultado.mensaje
  });

  hablarContenido({
    texto: resultado.mensaje,
    habilitado: appState.preferencias.lecturaVoz
  });
  vibrar('error', { habilitado: appState.preferencias.vibracionBajaVision });
}

function manejarAvanzarRonda() {
  if (!appState.partida || appState.partida.estado !== 'ronda_resuelta') {
    return;
  }

  appState.partida = avanzarRonda(appState.partida);

  if (appState.partida.estado === 'completado') {
    mostrarResumenFinal();
  } else {
    renderizarRonda();
    if (!appState.preferencias.modoSwitch) {
      const primeraOpcion = dom.gridOpciones.querySelector('button.opcion-btn');
      if (primeraOpcion) primeraOpcion.focus();
    }
  }
}

function mostrarResumenFinal() {
  detenerTemporizador();
  detenerEscaneoSwitch();

  const resumen = obtenerResumenPartida(appState.partida);
  registrarResultadoNivel(resumen);
  const progresoNivel = obtenerProgresoNivel(resumen.nivelId);

  mostrarVista('resumen');
  dom.resumenTitulo.textContent = `¡Completaste el nivel ${resumen.nivelTitulo}!`;
  dom.resumenDetalle.textContent = `Lograste ${resumen.aciertos} de ${resumen.totalRondas} aciertos (intentos extra: ${resumen.errores}). Tu mejor marca en este nivel es ${progresoNivel ? progresoNivel.mejorAciertos : resumen.aciertos}/${resumen.totalRondas}.`;

  dom.resumenAprendizajes.innerHTML = '';
  appState.partida.rondas.forEach((ronda) => {
    const li = document.createElement('li');
    li.textContent = `${ronda.objetivo.etiqueta}: ${ronda.objetivo.aprendizaje}`;
    dom.resumenAprendizajes.appendChild(li);
  });

  const textoVoz = `¡Felicitaciones! Completaste el nivel ${resumen.nivelTitulo} con ${resumen.aciertos} de ${resumen.totalRondas} aciertos.`;
  hablarContenido({
    texto: textoVoz,
    habilitado: appState.preferencias.lecturaVoz
  });
  anunciar(textoVoz);

  dom.estadoGuardadoRanking.textContent = '';
  dom.btnGuardarPuntaje.disabled = false;
  dom.formGuardarPuntaje.dataset.nivelId = resumen.nivelId;
  dom.formGuardarPuntaje.dataset.puntaje = String(resumen.aciertos);
  dom.formGuardarPuntaje.dataset.totalRondas = String(resumen.totalRondas);
  dom.selectNivelRanking.value = resumen.nivelId;

  renderizarCatalogoNiveles();
  renderizarTablaRanking(resumen.nivelId);
  dom.btnJugarDeNuevo.focus();
}

function iniciarNivel(nivelId) {
  const nivel = appState.catalogo.find((n) => n.id === nivelId);
  if (!nivel) return;

  detenerTemporizador();
  detenerEscaneoSwitch();
  detenerVoz();

  appState.partida = crearPartida(nivel, {
    modoCognitivo: appState.preferencias.modoCognitivo,
    cantidadRondas: appState.preferencias.cantidadRondas
  });

  mostrarVista('juego');
  renderizarRonda();
  if (!appState.preferencias.modoSwitch) {
    const primeraOpcion = dom.gridOpciones.querySelector('button.opcion-btn');
    if (primeraOpcion) primeraOpcion.focus();
  }
}

function volverAlInicio() {
  detenerTemporizador();
  detenerEscaneoSwitch();
  detenerVoz();
  appState.partida = null;
  renderizarCatalogoNiveles();
  renderizarTablaRanking();
  mostrarVista('inicio');
}

function configurarEventos() {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      detenerEscaneoSwitch();
      return;
    }
    actualizarEscaneoSwitch();
  });

  dom.chkAltoContraste.addEventListener('change', (e) => {
    cambiarPreferencias({ altoContraste: e.target.checked });
  });
  dom.chkLetraGrande.addEventListener('change', (e) => {
    cambiarPreferencias({ letraGrande: e.target.checked });
  });
  dom.chkLecturaVoz.addEventListener('change', (e) => {
    cambiarPreferencias({ lecturaVoz: e.target.checked });
    if (!e.target.checked) detenerVoz();
  });
  dom.chkVibracion.addEventListener('change', (e) => {
    cambiarPreferencias({ vibracionBajaVision: e.target.checked });
    if (e.target.checked) {
      vibrar('foco', { habilitado: true });
    }
  });
  dom.chkModoPictografico.addEventListener('change', (e) => {
    cambiarPreferencias({ modoPictografico: e.target.checked });
  });
  dom.chkModoSwitch.addEventListener('change', (e) => {
    cambiarPreferencias({ modoSwitch: e.target.checked });
  });
  dom.selVelocidadSwitch.addEventListener('change', (e) => {
    cambiarPreferencias({ velocidadEscaneoMs: Number(e.target.value) });
  });
  dom.chkModoCognitivo.addEventListener('change', (e) => {
    cambiarPreferencias({ modoCognitivo: e.target.checked });
  });
  dom.selTiempo.addEventListener('change', (e) => {
    const duracion = Number(e.target.value);
    cambiarPreferencias({
      duracionTemporizadorSeg: duracion,
      temporizadorActivo: duracion > 0
    });
  });
  dom.selIdiomaContenido.addEventListener('change', (e) => {
    cambiarPreferencias({ idiomaContenido: e.target.value });
  });

  dom.btnReiniciarProgreso.addEventListener('click', () => {
    reiniciarProgreso();
    renderizarCatalogoNiveles();
    anunciar('Se reinició el progreso guardado en este navegador.');
  });

  dom.btnRepetirVoz.addEventListener('click', () => {
    const ronda = obtenerRondaActual(appState.partida);
    if (!ronda) return;
    hablarContenido({
      texto: ronda.objetivo.consigna,
      audioUrl: ronda.objetivo.audioObjetivo,
      habilitado: true
    });
  });

  dom.btnSiguiente.addEventListener('click', manejarAvanzarRonda);
  dom.btnVolverInicio.addEventListener('click', volverAlInicio);
  dom.btnUnicoSwitch.addEventListener('click', activarElementoSwitchActual);

  dom.btnJugarDeNuevo.addEventListener('click', () => {
    if (appState.partida) {
      iniciarNivel(appState.partida.nivelId);
    }
  });
  dom.btnElegirOtroNivel.addEventListener('click', volverAlInicio);

  dom.selectNivelRanking.addEventListener('change', (e) => {
    renderizarTablaRanking(e.target.value);
  });

  dom.formGuardarPuntaje.addEventListener('submit', async (e) => {
    e.preventDefault();
    const apodo = dom.inputApodo.value.trim();
    if (!apodo) return;

    dom.btnGuardarPuntaje.disabled = true;
    dom.estadoGuardadoRanking.textContent = 'Guardando puntaje...';

    try {
      const resultado = await guardarPuntajeRanking({
        apodo,
        nivelId: dom.formGuardarPuntaje.dataset.nivelId || 'colores',
        puntaje: Number(dom.formGuardarPuntaje.dataset.puntaje || 0),
        totalRondas: Number(dom.formGuardarPuntaje.dataset.totalRondas || 0)
      });

      dom.estadoGuardadoRanking.textContent =
        resultado.modo === 'aws'
          ? '¡Puntaje guardado en DynamoDB vía API Gateway!'
          : '¡Puntaje guardado en la tabla local! (Configurá VITE_API_BASE_URL para usar DynamoDB).';

      await renderizarTablaRanking(dom.formGuardarPuntaje.dataset.nivelId || 'colores');
    } catch (error) {
      dom.btnGuardarPuntaje.disabled = false;
      dom.estadoGuardadoRanking.textContent = `No se pudo guardar: ${error.message}`;
    }
  });

  // Atajos de teclado globales en la vista de juego
  document.addEventListener('keydown', (e) => {
    if (dom.vistaJuego.hidden || !appState.partida) return;

    const tag = (e.target && e.target.tagName) || '';
    const enControlFormulario = tag === 'INPUT' || tag === 'SELECT';
    if (enControlFormulario) return;

    // En modo un botón / switch: Espacio o Enter activa el elemento escaneado
    if (appState.preferencias.modoSwitch && (e.code === 'Space' || e.key === 'Enter')) {
      e.preventDefault();
      activarElementoSwitchActual();
      return;
    }

    // Teclas 1..4 para elegir opción directamente
    if (/^[1-9]$/.test(e.key) && appState.partida.estado === 'jugando') {
      const botones = Array.from(dom.gridOpciones.querySelectorAll('button.opcion-btn'));
      const idx = Number(e.key) - 1;
      if (botones[idx] && !botones[idx].disabled) {
        e.preventDefault();
        botones[idx].click();
      }
      return;
    }

    // Tecla R para repetir consigna por voz
    if (e.key.toLowerCase() === 'r') {
      e.preventDefault();
      dom.btnRepetirVoz.click();
      return;
    }

    // Navegación con flechas entre opciones
    if (['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'].includes(e.key)) {
      const botones = Array.from(dom.gridOpciones.querySelectorAll('button.opcion-btn:not(:disabled)'));
      const idxActual = botones.indexOf(document.activeElement);
      if (idxActual !== -1 && botones.length > 0) {
        e.preventDefault();
        const delta = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1;
        const siguiente = (idxActual + delta + botones.length) % botones.length;
        botones[siguiente].focus();
      }
    }
  });
}

async function inicializar() {
  cachearDOM();
  actualizarControlesPreferencias();
  configurarEventos();

  try {
    const { niveles } = await cargarNiveles();
    appState.catalogoOriginal = niveles;
    appState.catalogo = localizarCatalogo(niveles, appState.preferencias.idiomaContenido);
    renderizarCatalogoNiveles();
    renderizarTablaRanking();
    mostrarVista('inicio');
  } catch (error) {
    dom.errorCarga.hidden = false;
    dom.errorCarga.textContent = `No se pudo iniciar el juego: ${error.message}`;
    anunciar(`Error al cargar niveles: ${error.message}`);
  }
}

document.addEventListener('DOMContentLoaded', inicializar);
