import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  avanzarRonda,
  crearPartida,
  evaluarSeleccion,
  generarOpcionesRonda,
  obtenerOpcionesCantidadRondas,
  obtenerOpcionesActivas,
  obtenerResumenPartida,
  obtenerRondaActual
} from '../web/js/juego.js';
import {
  cargarCatalogoImagenes,
  combinarItemsSinDuplicados,
  expandirCatalogoComun,
  localizarCatalogo,
  validarCatalogoNiveles
} from '../web/js/niveles.js';
import {
  normalizarPreferencias,
  obtenerCantidadRondasNivel
} from '../web/js/accesibilidad.js';
import { obtenerRespaldoVisual } from '../web/src/components/IlustracionPalabra.jsx';

const NIVEL_DEMO = {
  id: 'colores',
  titulo: 'Colores',
  tipoObjetivo: 'color',
  opcionesPorRonda: 4,
  items: [
    { id: 'rojo', etiqueta: 'Rojo', consigna: 'Elegí Rojo', aprendizaje: 'Dato rojo' },
    { id: 'azul', etiqueta: 'Azul', consigna: 'Elegí Azul', aprendizaje: 'Dato azul' },
    { id: 'verde', etiqueta: 'Verde', consigna: 'Elegí Verde', aprendizaje: 'Dato verde' },
    { id: 'amarillo', etiqueta: 'Amarillo', consigna: 'Elegí Amarillo', aprendizaje: 'Dato amarillo' }
  ]
};

const rngFijo = () => 0.5;

describe('Lógica del juego (juego.js)', () => {
  it('usa emoji y luego la primera letra como respaldo visual', () => {
    expect(obtenerRespaldoVisual({ simbolo: '🌳', etiqueta: 'Árbol' })).toBe('🌳');
    expect(obtenerRespaldoVisual({ simbolo: '', etiqueta: 'Árbol' })).toBe('Á');
    expect(obtenerRespaldoVisual({ simbolo: '', etiqueta: '' })).toBe('');
  });

  it('ofrece cantidades de rondas según el tamaño real del listado', () => {
    expect(obtenerOpcionesCantidadRondas(12)).toEqual([6, 9, 12]);
    expect(obtenerOpcionesCantidadRondas(10)).toEqual([6, 9]);
    expect(obtenerOpcionesCantidadRondas(8)).toEqual([6]);
    expect(obtenerOpcionesCantidadRondas(4)).toEqual([4]);
    expect(obtenerOpcionesCantidadRondas(3)).toEqual([3]);
  });

  it('genera opciones de ronda incluyendo el objetivo sin duplicados', () => {
    const opciones = generarOpcionesRonda(NIVEL_DEMO.items, NIVEL_DEMO.items[0], 3, rngFijo);
    expect(opciones).toHaveLength(3);
    const ids = opciones.map((op) => op.id);
    expect(ids).toContain('rojo');
    expect(new Set(ids).size).toBe(3);
  });

  it('crea una partida válida y limita opciones a 3 en modo cognitivo', () => {
    const partidaNormal = crearPartida(NIVEL_DEMO, { modoCognitivo: false }, rngFijo);
    expect(partidaNormal.rondas).toHaveLength(4);
    expect(partidaNormal.estado).toBe('jugando');
    expect(partidaNormal.rondas[0].opciones).toHaveLength(4);

    const partidaCognitiva = crearPartida(NIVEL_DEMO, { modoCognitivo: true }, rngFijo);
    expect(partidaCognitiva.rondas[0].opciones).toHaveLength(3);
  });

  it('lanza error si el nivel no tiene ítems', () => {
    expect(() => crearPartida({ id: 'vacio', items: [] })).toThrow();
  });

  it('limita cada partida a 6 rondas sin repetir objetivos', () => {
    const nivelGrande = {
      ...NIVEL_DEMO,
      items: [
        ...NIVEL_DEMO.items,
        { id: 'naranja', etiqueta: 'Naranja', consigna: 'Elegí Naranja', aprendizaje: 'Dato naranja' },
        { id: 'violeta', etiqueta: 'Violeta', consigna: 'Elegí Violeta', aprendizaje: 'Dato violeta' },
        { id: 'rosa', etiqueta: 'Rosa', consigna: 'Elegí Rosa', aprendizaje: 'Dato rosa' }
      ]
    };

    const partida = crearPartida(nivelGrande, {}, rngFijo);
    expect(partida.rondas).toHaveLength(6);
    expect(new Set(partida.rondas.map((ronda) => ronda.objetivo.id)).size).toBe(6);

    const partidaPequena = crearPartida(NIVEL_DEMO, {}, rngFijo);
    expect(partidaPequena.rondas).toHaveLength(NIVEL_DEMO.items.length);
  });

  it('prioriza el lote más reciente y completa con palabras anteriores', () => {
    const loteAnterior = Array.from({ length: 4 }, (_, indice) => ({
      id: `anterior-${indice}`,
      etiqueta: `Anterior ${indice}`,
      consigna: `Elegí Anterior ${indice}`,
      aprendizaje: 'Dato anterior',
      loteGeneracion: 1
    }));
    const loteReciente = Array.from({ length: 4 }, (_, indice) => ({
      id: `reciente-${indice}`,
      etiqueta: `Reciente ${indice}`,
      consigna: `Elegí Reciente ${indice}`,
      aprendizaje: 'Dato reciente',
      loteGeneracion: 2
    }));
    const nivel = {
      ...NIVEL_DEMO,
      items: [...loteReciente, ...loteAnterior, ...NIVEL_DEMO.items]
    };

    const partida = crearPartida(nivel, { cantidadRondas: 6 }, rngFijo);
    const ids = partida.rondas.map((ronda) => ronda.objetivo.id);

    expect(ids).toHaveLength(6);
    expect(ids).toEqual(expect.arrayContaining(loteReciente.map((item) => item.id)));
    expect(ids.filter((id) => id.startsWith('anterior-'))).toHaveLength(2);
    expect(ids.some((id) => NIVEL_DEMO.items.some((item) => item.id === id))).toBe(false);
  });

  it('registra un acierto, devuelve el aprendizaje y cambia a ronda_resuelta', () => {
    const partida = crearPartida(NIVEL_DEMO, {}, rngFijo);
    const ronda = obtenerRondaActual(partida);

    const { estado, resultado } = evaluarSeleccion(partida, ronda.objetivo.id);

    expect(resultado.valido).toBe(true);
    expect(resultado.acierto).toBe(true);
    expect(resultado.aprendizaje).toBe(ronda.objetivo.aprendizaje);
    expect(estado.aciertos).toBe(1);
    expect(estado.errores).toBe(0);
    expect(estado.estado).toBe('ronda_resuelta');
    expect(estado.itemsAprendidos).toContain(ronda.objetivo.id);
  });

  it('registra un error sin terminar la ronda para permitir reintentar sin presión', () => {
    const partida = crearPartida(NIVEL_DEMO, {}, rngFijo);
    const ronda = obtenerRondaActual(partida);
    const opcionIncorrecta = ronda.opciones.find((op) => op.id !== ronda.objetivo.id);

    const { estado, resultado } = evaluarSeleccion(partida, opcionIncorrecta.id);

    expect(resultado.valido).toBe(true);
    expect(resultado.acierto).toBe(false);
    expect(estado.errores).toBe(1);
    expect(estado.aciertos).toBe(0);
    expect(estado.estado).toBe('jugando');
    expect(estado.opcionesDescartadas).toContain(opcionIncorrecta.id);
  });

  it('ignora selecciones inválidas o fuera de ronda activa', () => {
    const partida = crearPartida(NIVEL_DEMO, {}, rngFijo);
    const intentoInvalido = evaluarSeleccion(partida, 'inexistente');
    expect(intentoInvalido.resultado.valido).toBe(false);
    expect(intentoInvalido.resultado.motivo).toBe('opcion_invalida');

    const ronda = obtenerRondaActual(partida);
    const { estado: resuelta } = evaluarSeleccion(partida, ronda.objetivo.id);
    const segundoClick = evaluarSeleccion(resuelta, ronda.objetivo.id);
    expect(segundoClick.resultado.valido).toBe(false);
    expect(segundoClick.resultado.motivo).toBe('ronda_no_activa');
  });

  it('avanza todas las rondas y genera el resumen final al completar', () => {
    let estado = crearPartida(NIVEL_DEMO, {}, rngFijo);

    for (let i = 0; i < NIVEL_DEMO.items.length; i++) {
      const ronda = obtenerRondaActual(estado);
      const evaluacion = evaluarSeleccion(estado, ronda.objetivo.id);
      estado = avanzarRonda(evaluacion.estado);
    }

    expect(estado.estado).toBe('completado');
    const resumen = obtenerResumenPartida(estado);
    expect(resumen.aciertos).toBe(4);
    expect(resumen.errores).toBe(0);
    expect(resumen.totalRondas).toBe(4);
    expect(resumen.itemsAprendidos).toHaveLength(4);
  });
});

describe('Contrato de datos (data/niveles.json)', () => {
  it('expande el catálogo común y filtra completar palabra por longitud localizada', () => {
    const niveles = JSON.parse(
      fs.readFileSync(path.resolve(process.cwd(), 'data', 'niveles.json'), 'utf-8')
    ).niveles;
    const palabras = JSON.parse(
      fs.readFileSync(path.resolve(process.cwd(), 'data', 'palabras-imagenes.json'), 'utf-8')
    );

    const expandido = expandirCatalogoComun(niveles, palabras);
    const vocabulario = expandido.find((nivel) => nivel.id === 'vocabulario');
    const completar = expandido.find((nivel) => nivel.id === 'completar-palabra');
    const ortografia = expandido.find((nivel) => nivel.id === 'como-se-escribe');

    expect(vocabulario.items).toHaveLength(27);
    expect(ortografia.items).toHaveLength(27);

    const combinados = combinarItemsSinDuplicados(vocabulario.items, [
      { id: 'bedrock-arbol', etiqueta: 'ARBOL' },
      { id: 'bedrock-nube', etiqueta: 'Nube' },
      { id: 'bedrock-nube-duplicada', etiqueta: 'nube' },
      { id: 'bedrock-barco', etiqueta: 'Barco', simbolo: '⛵' }
    ]);
    expect(combinados).toHaveLength(28);
    expect(combinados[0].id).toBe('bedrock-barco');
    expect(combinados.slice(1)).toEqual(vocabulario.items);
    expect(combinados[0].imagenId).toBeUndefined();
    expect(obtenerOpcionesCantidadRondas(combinados.length)).toEqual([6, 9, 12]);

    expect(completar.items.every((item) => {
      const largo = Array.from(item.etiqueta).length;
      return largo >= 3 && largo <= 6;
    })).toBe(true);

    for (const item of ortografia.items) {
      expect(item.erroresOrtograficos).toHaveLength(3);
      expect(item.traducciones.en.erroresOrtograficos).toHaveLength(3);
      expect(item.traducciones.pt.erroresOrtograficos).toHaveLength(3);
    }

    const completarEn = localizarCatalogo(expandirCatalogoComun(niveles, palabras), 'en')
      .find((nivel) => nivel.id === 'completar-palabra');
    const completarPt = localizarCatalogo(expandirCatalogoComun(niveles, palabras), 'pt')
      .find((nivel) => nivel.id === 'completar-palabra');

    expect(completarEn.items.every((item) => {
      const largo = Array.from(item.etiquetaObjetivo).length;
      return largo >= 3 && largo <= 6;
    })).toBe(true);
    expect(completarPt.items.every((item) => {
      const largo = Array.from(item.etiquetaObjetivo).length;
      return largo >= 3 && largo <= 6;
    })).toBe(true);
  });

  it('contiene los cuatro niveles requeridos y pasa la validación', () => {
    const ruta = path.resolve(process.cwd(), 'data', 'niveles.json');
    const contenido = JSON.parse(fs.readFileSync(ruta, 'utf-8'));
    const validacion = validarCatalogoNiveles(contenido);

    expect(validacion.valido).toBe(true);
    expect(validacion.errores).toEqual([]);
    const ids = validacion.niveles.map((n) => n.id);
    expect(ids).toEqual(expect.arrayContaining(['colores', 'vocabulario', 'letras', 'numeros']));
  });

  it('incluye traducciones en inglés y portugués para cada palabra de todos los niveles', () => {
    const ruta = path.resolve(process.cwd(), 'data', 'niveles.json');
    const contenido = JSON.parse(fs.readFileSync(ruta, 'utf-8'));

    for (const nivel of contenido.niveles) {
      for (const item of nivel.items) {
        expect(item.traducciones?.en?.etiqueta, `${nivel.id}/${item.id} sin inglés`).toBeTruthy();
        expect(item.traducciones?.pt?.etiqueta, `${nivel.id}/${item.id} sin portugués`).toBeTruthy();
      }
    }
  });

  it('incluye catálogos ampliados con cantidades equilibradas', () => {
    const ruta = path.resolve(process.cwd(), 'data', 'niveles.json');
    const contenido = JSON.parse(fs.readFileSync(ruta, 'utf-8'));
    const porId = Object.fromEntries(contenido.niveles.map((nivel) => [nivel.id, nivel]));

    expect(porId.colores.items).toHaveLength(12);
    expect(porId.letras.items).toHaveLength(26);
    expect(porId.numeros.items).toHaveLength(10);
    expect(porId.numeros.items.at(-1).traducciones.en.etiqueta).toBe('Ten');
    expect(porId.numeros.items.at(-1).traducciones.pt.etiqueta).toBe('Dez');
    expect(porId.vocabulario.palabrasIds).toHaveLength(27);
    expect(porId['completar-palabra'].palabrasIds).toHaveLength(27);
    expect(porId['como-se-escribe'].palabrasIds).toHaveLength(27);
  });
});

describe('Preferencias de ritmo e idioma', () => {
  it('mantiene la cantidad de rondas independiente para cada nivel', () => {
    const preferencias = normalizarPreferencias({
      rondasPorNivel: {
        colores: 9,
        vocabulario: 12,
        letras: 15
      }
    });

    expect(obtenerCantidadRondasNivel(preferencias, 'colores')).toBe(9);
    expect(obtenerCantidadRondasNivel(preferencias, 'vocabulario')).toBe(12);
    expect(obtenerCantidadRondasNivel(preferencias, 'letras')).toBe(6);
  });

  it('normaliza las duraciones disponibles y mantiene el modo cognitivo sin tiempo', () => {
    expect(normalizarPreferencias({ duracionTemporizadorSeg: 30 }).duracionTemporizadorSeg).toBe(30);
    expect(normalizarPreferencias({ duracionTemporizadorSeg: 30 }).temporizadorActivo).toBe(true);

    const cognitiva = normalizarPreferencias({
      modoCognitivo: true,
      duracionTemporizadorSeg: 10
    });
    expect(cognitiva.temporizadorActivo).toBe(false);
  });

  it('acepta solo idiomas de contenido disponibles', () => {
    expect(normalizarPreferencias({ idiomaContenido: 'en' }).idiomaContenido).toBe('en');
    expect(normalizarPreferencias({ idiomaContenido: 'pt' }).idiomaContenido).toBe('pt');
    expect(normalizarPreferencias({ idiomaContenido: 'fr' }).idiomaContenido).toBe('es');
  });

  it('normaliza el modo pictográfico sin alterar el texto ni la voz', () => {
    expect(normalizarPreferencias({ modoPictografico: true }).modoPictografico).toBe(true);
    expect(normalizarPreferencias({ modoPictografico: false }).modoPictografico).toBe(false);
  });

  it('localiza solo las palabras objetivo y conserva las instrucciones en español', () => {
    const catalogo = [{
      id: 'colores',
      titulo: 'Colores',
      items: [{
        id: 'rojo',
        etiqueta: 'Rojo',
        consigna: 'Elegí el color Rojo',
        pista: 'Círculo rojo',
        aprendizaje: 'El rojo es un color primario.',
        traducciones: {
          en: { etiqueta: 'Red', consigna: 'Choose the color Red' }
        }
      }]
    }];

    const localizado = localizarCatalogo(catalogo, 'en');
    expect(localizado[0].items[0].etiqueta).toBe('Rojo');
    expect(localizado[0].items[0].etiquetaObjetivo).toBe('Red');
    expect(localizado[0].items[0].consigna).toBe('Elegí el color Red');
    expect(localizado[0].items[0].pista).toBe('Círculo rojo');
    expect(localizado[0].items[0].aprendizaje).toBe('El rojo es un color primario.');
  });

  it('mantiene consignas en español y localiza los objetivos de vocabulario y números', () => {
    const catalogo = [
      {
        id: 'vocabulario',
        titulo: 'Vocabulario',
        items: [{
          id: 'agua',
          etiqueta: 'agua',
          consigna: 'Elegí la palabra Agua',
          traducciones: {
            en: { etiqueta: 'water', consigna: 'Choose the word water' },
            pt: { etiqueta: 'água', consigna: 'Escolha a palavra água' }
          }
        }]
      },
      {
        id: 'numeros',
        titulo: 'Números',
        items: [{
          id: 'num-3',
          etiqueta: 'Tres',
          consigna: 'Elegí el número Tres',
          traducciones: {
            en: { etiqueta: 'Three', consigna: 'Choose the number Three' },
            pt: { etiqueta: 'Três', consigna: 'Escolha o número Três' }
          }
        }]
      }
    ];

    const ingles = localizarCatalogo(catalogo, 'en');
    expect(ingles[0].items[0].etiqueta).toBe('agua');
    expect(ingles[0].items[0].etiquetaObjetivo).toBe('water');
    expect(ingles[0].items[0].consigna).toBe('Elegí la palabra water');
    expect(ingles[1].items[0].etiqueta).toBe('Tres');
    expect(ingles[1].items[0].consigna).toBe('Elegí el número Three');

    const portugues = localizarCatalogo(catalogo, 'pt');
    expect(portugues[0].items[0].consigna).toBe('Elegí la palabra água');
    expect(portugues[1].items[0].consigna).toBe('Elegí el número Três');
  });

  it('conserva las consignas españolas para los seis juegos del catálogo', () => {
    const niveles = JSON.parse(
      fs.readFileSync(path.resolve(process.cwd(), 'data', 'niveles.json'), 'utf-8')
    ).niveles;
    const palabras = JSON.parse(
      fs.readFileSync(path.resolve(process.cwd(), 'data', 'palabras-imagenes.json'), 'utf-8')
    );
    const catalogo = localizarCatalogo(expandirCatalogoComun(niveles, palabras), 'en');
    const obtenerConsigna = (nivelId, predicado) =>
      catalogo.find((nivel) => nivel.id === nivelId).items.find(predicado).consigna;

    expect(obtenerConsigna('colores', (item) => item.id === 'rojo')).toBe('Elegí el color Red');
    expect(obtenerConsigna('vocabulario', (item) => item.id === 'agua')).toBe('Elegí la palabra water');
    expect(obtenerConsigna('letras', (item) => item.id === 'letra-a')).toBe('Elegí la letra A');
    expect(obtenerConsigna('numeros', (item) => item.etiqueta === 'Uno')).toBe('Elegí el número One');
    expect(obtenerConsigna('completar-palabra', (item) => item.id === 'comp-casa'))
      .toBe('Completá la palabra house');
    expect(obtenerConsigna('como-se-escribe', (item) => item.id === 'ort-vaca'))
      .toBe('¿Cómo se escribe cow?');
  });
});

describe('Nuevos modos: Completar palabra y ¿Cómo se escribe?', () => {
  const NIVEL_COMPLETAR = {
    id: 'completar-palabra',
    titulo: 'Completar palabra',
    tipoObjetivo: 'completar',
    opcionesPorRonda: 4,
    items: [
      { id: 'comp-casa', etiqueta: 'Casa', consigna: 'Completá Casa', aprendizaje: 'Dato casa' }
    ]
  };

  const NIVEL_ORTOGRAFIA = {
    id: 'como-se-escribe',
    titulo: '¿Cómo se escribe?',
    tipoObjetivo: 'ortografia',
    opcionesPorRonda: 4,
    items: [
      {
        id: 'ort-vaca',
        etiqueta: 'Vaca',
        erroresOrtograficos: ['Baca', 'Vaka', 'Baka'],
        consigna: '¿Cómo se escribe Vaca?',
        aprendizaje: 'Se escribe Vaca.',
        traducciones: {
          en: { etiqueta: 'Cow', erroresOrtograficos: ['Kow', 'Cau', 'Cowe'] },
          pt: { etiqueta: 'Vaca', erroresOrtograficos: ['Baca', 'Vaka', 'Vaça'] }
        }
      }
    ]
  };

  it('crea rondas paso a paso en "completar" y limita huecos y opciones en modo cognitivo', () => {
    const normal = crearPartida(NIVEL_COMPLETAR, { modoCognitivo: false }, rngFijo);
    const rondaNormal = obtenerRondaActual(normal);
    expect(rondaNormal.pasosHuecos).toHaveLength(2);
    expect(obtenerOpcionesActivas(normal)).toHaveLength(4);

    const cognitiva = crearPartida(NIVEL_COMPLETAR, { modoCognitivo: true }, rngFijo);
    const rondaCog = obtenerRondaActual(cognitiva);
    expect(rondaCog.pasosHuecos).toHaveLength(1);
    expect(obtenerOpcionesActivas(cognitiva)).toHaveLength(3);
  });

  it('permite completar letra por letra hasta resolver la palabra completa', () => {
    let estado = crearPartida(NIVEL_COMPLETAR, { modoCognitivo: false }, rngFijo);
    const ronda = obtenerRondaActual(estado);

    // Intento incorrecto en primer hueco
    const paso1 = ronda.pasosHuecos[0];
    const letraMala = paso1.opciones.find((op) => op.letra !== paso1.letraCorrecta);
    const fallo = evaluarSeleccion(estado, letraMala.id);
    expect(fallo.resultado.acierto).toBe(false);
    expect(fallo.estado.errores).toBe(1);
    expect(fallo.estado.indiceHuecoActual).toBe(0);
    estado = fallo.estado;

    // Acierto en primer hueco: avanza al segundo hueco sin cerrar la ronda
    const letraBien1 = paso1.opciones.find((op) => op.letra === paso1.letraCorrecta);
    const parcial = evaluarSeleccion(estado, letraBien1.id);
    expect(parcial.resultado.acierto).toBe(true);
    expect(parcial.resultado.rondaCompletada).toBe(false);
    expect(parcial.estado.estado).toBe('jugando');
    expect(parcial.estado.indiceHuecoActual).toBe(1);
    expect(parcial.estado.opcionesDescartadas).toEqual([]);
    estado = parcial.estado;

    // Acierto en segundo (último) hueco: resuelve la ronda
    const paso2 = ronda.pasosHuecos[1];
    const letraBien2 = paso2.opciones.find((op) => op.letra === paso2.letraCorrecta);
    const final = evaluarSeleccion(estado, letraBien2.id);
    expect(final.resultado.acierto).toBe(true);
    expect(final.resultado.rondaCompletada).toBe(true);
    expect(final.estado.estado).toBe('ronda_resuelta');
    expect(final.estado.aciertos).toBe(1);
    expect(final.estado.aciertosEnPrimerIntento).toBe(0);
  });

  it('suma puntos en obtenerResumenPartida al resolver "completar palabra" sin errores', () => {
    const nivelDos = {
      ...NIVEL_COMPLETAR,
      items: [
        { id: 'comp-casa', etiqueta: 'Casa', consigna: 'Completá Casa', aprendizaje: 'Dato casa' },
        { id: 'comp-gato', etiqueta: 'Gato', consigna: 'Completá Gato', aprendizaje: 'Dato gato' }
      ]
    };
    let estado = crearPartida(nivelDos, { modoCognitivo: false }, rngFijo);

    // Ronda 1: sin errores en ambos huecos -> suma 1 punto
    const r1 = obtenerRondaActual(estado);
    for (const paso of r1.pasosHuecos) {
      const ok = paso.opciones.find((op) => op.letra === paso.letraCorrecta);
      estado = evaluarSeleccion(estado, ok.id).estado;
    }
    estado = avanzarRonda(estado);

    // Ronda 2: 1 error antes de completar -> suma aciertosTotal pero no aciertosEnPrimerIntento
    const r2 = obtenerRondaActual(estado);
    const err = r2.pasosHuecos[0].opciones.find((op) => op.letra !== r2.pasosHuecos[0].letraCorrecta);
    estado = evaluarSeleccion(estado, err.id).estado;
    for (const paso of r2.pasosHuecos) {
      const ok = paso.opciones.find((op) => op.letra === paso.letraCorrecta);
      estado = evaluarSeleccion(estado, ok.id).estado;
    }
    estado = avanzarRonda(estado);

    const resumen = obtenerResumenPartida(estado);
    expect(resumen.aciertos).toBe(1);
    expect(resumen.aciertosTotal).toBe(2);
    expect(resumen.errores).toBe(1);
    expect(resumen.totalRondas).toBe(2);
  });

  it('genera opciones con palabras mal escritas en "ortografia" y evalúa aciertos y errores', () => {
    const cognitiva = crearPartida(NIVEL_ORTOGRAFIA, { modoCognitivo: true }, rngFijo);
    expect(obtenerRondaActual(cognitiva).opciones).toHaveLength(3);

    const partida = crearPartida(NIVEL_ORTOGRAFIA, { modoCognitivo: false }, rngFijo);
    const ronda = obtenerRondaActual(partida);
    expect(ronda.opciones).toHaveLength(4);
    expect(ronda.opciones.filter((o) => o.esCorrecta)).toHaveLength(1);
    expect(ronda.opciones.filter((o) => !o.esCorrecta)).toHaveLength(3);

    const incorrecta = ronda.opciones.find((o) => !o.esCorrecta);
    const fallo = evaluarSeleccion(partida, incorrecta.id);
    expect(fallo.resultado.acierto).toBe(false);
    expect(fallo.resultado.mensaje).not.toContain('Vaca');

    const acierto = evaluarSeleccion(fallo.estado, 'ort-vaca');
    expect(acierto.resultado.acierto).toBe(true);
    expect(acierto.estado.estado).toBe('ronda_resuelta');
  });

  it('localiza erroresOrtograficos y valida los dos niveles nuevos en data/niveles.json', () => {
    const localizado = localizarCatalogo([NIVEL_ORTOGRAFIA], 'en');
    expect(localizado[0].items[0].etiquetaObjetivo).toBe('Cow');
    expect(localizado[0].items[0].erroresOrtograficos).toEqual(['Kow', 'Cau', 'Cowe']);

    const ruta = path.resolve(process.cwd(), 'data', 'niveles.json');
    const contenido = JSON.parse(fs.readFileSync(ruta, 'utf-8'));
    const validacion = validarCatalogoNiveles(contenido);
    expect(validacion.valido).toBe(true);

    const ids = validacion.niveles.map((n) => n.id);
    expect(ids).toEqual(expect.arrayContaining(['completar-palabra', 'como-se-escribe']));

    const ortografia = validacion.niveles.find((n) => n.id === 'como-se-escribe');
    for (const item of ortografia.items) {
      expect(item.erroresOrtograficos.length).toBeGreaterThanOrEqual(3);
      expect(item.traducciones.en.erroresOrtograficos.length).toBeGreaterThanOrEqual(3);
      expect(item.traducciones.pt.erroresOrtograficos.length).toBeGreaterThanOrEqual(3);
    }
  });
});

describe('Catálogo de imágenes aprobadas (cargarCatalogoImagenes)', () => {
  it('carga imágenes aprobadas y hace fallback vacío si falla o no existe', async () => {
    const okFetch = async () => ({
      ok: true,
      json: async () => ({
        version: '1.0.0',
        imagenes: {
          pato: {
            archivo: 'assets/imagenes/palabras/pato-v1.webp',
            version: 1,
            alt: { es: 'Ave amarilla', en: 'Yellow bird', pt: 'Ave amarela' }
          }
        }
      })
    });
    const cargado = await cargarCatalogoImagenes('/assets/imagenes/palabras/catalogo.json', okFetch);
    expect(cargado.pato.archivo).toBe('assets/imagenes/palabras/pato-v1.webp');

    const failFetch = async () => ({ ok: false, status: 404 });
    expect(await cargarCatalogoImagenes('/404.json', failFetch)).toEqual({});

    const errorFetch = async () => {
      throw new Error('sin red');
    };
    expect(await cargarCatalogoImagenes('/err.json', errorFetch)).toEqual({});
  });

  it('mantiene sincronizados todos los imagenId de niveles.json con data/palabras-imagenes.json', () => {
    const nivelesData = JSON.parse(
      fs.readFileSync(path.resolve(process.cwd(), 'data', 'niveles.json'), 'utf-8')
    );
    const palabrasData = JSON.parse(
      fs.readFileSync(path.resolve(process.cwd(), 'data', 'palabras-imagenes.json'), 'utf-8')
    );
    const catalogoImagenes = JSON.parse(
      fs.readFileSync(
        path.resolve(process.cwd(), 'web', 'assets', 'imagenes', 'palabras', 'catalogo.json'),
        'utf-8'
      )
    );
    const ids = new Set(palabrasData.palabras.map((p) => p.id));

    for (const nivel of nivelesData.niveles) {
      if (['vocabulario', 'completar-palabra', 'como-se-escribe'].includes(nivel.id)) {
        for (const item of nivel.items) {
          expect(item.imagenId, `${nivel.id}/${item.id} sin imagenId`).toBeTruthy();
          expect(ids.has(item.imagenId), `${item.imagenId} falta en palabras-imagenes.json`).toBe(true);
          const entradaImagen = catalogoImagenes.imagenes[item.imagenId];
          expect(entradaImagen, `${item.imagenId} no está configurado en catalogo.json`).toBeTruthy();
          expect(
            fs.existsSync(path.resolve(process.cwd(), 'web', entradaImagen.archivo)),
            `${item.imagenId} apunta a un archivo inexistente`
          ).toBe(true);
          expect(Object.keys(entradaImagen.alt)).toEqual(expect.arrayContaining(['es', 'en', 'pt']));
        }
      }
    }
  });
});
