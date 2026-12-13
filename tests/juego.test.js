import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  avanzarRonda,
  crearPartida,
  evaluarSeleccion,
  generarOpcionesRonda,
  obtenerResumenPartida,
  obtenerRondaActual
} from '../web/js/juego.js';
import { localizarCatalogo, validarCatalogoNiveles } from '../web/js/niveles.js';
import { normalizarPreferencias } from '../web/js/accesibilidad.js';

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
});

describe('Preferencias de ritmo e idioma', () => {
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
          en: { etiqueta: 'Red' }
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

  it('conserva opciones en español en vocabulario y números al practicar otro idioma', () => {
    const catalogo = [
      {
        id: 'vocabulario',
        titulo: 'Vocabulario',
        items: [{
          id: 'agua',
          etiqueta: 'Agua',
          consigna: 'Elegí la palabra Agua',
          traducciones: { en: { etiqueta: 'Water' }, pt: { etiqueta: 'Água' } }
        }]
      },
      {
        id: 'numeros',
        titulo: 'Números',
        items: [{
          id: 'num-3',
          etiqueta: 'Tres',
          consigna: 'Elegí el número Tres',
          traducciones: { en: { etiqueta: 'Three' }, pt: { etiqueta: 'Três' } }
        }]
      }
    ];

    const ingles = localizarCatalogo(catalogo, 'en');
    expect(ingles[0].items[0].etiqueta).toBe('Agua');
    expect(ingles[0].items[0].etiquetaObjetivo).toBe('Water');
    expect(ingles[0].items[0].consigna).toBe('Elegí la palabra Water');
    expect(ingles[1].items[0].etiqueta).toBe('Tres');
    expect(ingles[1].items[0].consigna).toBe('Elegí el número Three');
  });
});
