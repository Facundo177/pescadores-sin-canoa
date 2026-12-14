import { describe, expect, it } from 'vitest';
import { crearMensajeAcierto } from '../web/src/components/VistaJuego.jsx';

describe('mensajes de acierto por mecánica', () => {
  it.each([
    [
      'color',
      { etiqueta: 'Rojo', etiquetaObjetivo: 'Red' },
      '¡Correcto! El rojo es primario.',
      '¡Muy bien! Elegiste Red. El rojo es primario.'
    ],
    [
      'palabra',
      { etiqueta: 'Casa', etiquetaObjetivo: 'House' },
      '¡Correcto! Casa nombra el hogar.',
      '¡Bien hecho! La palabra correcta es House. Casa nombra el hogar.'
    ],
    [
      'letra',
      { etiqueta: 'A', etiquetaObjetivo: 'A' },
      '¡Bien! La A es una vocal.',
      '¡Muy bien! Elegiste la letra A. La A es una vocal.'
    ],
    [
      'numero',
      { etiqueta: 'Uno', etiquetaObjetivo: 'One' },
      '¡Bien! El 1 representa una unidad.',
      '¡Genial! Elegiste el número One. El 1 representa una unidad.'
    ],
    [
      'ortografia',
      { etiqueta: 'Vaca', etiquetaObjetivo: 'Cow' },
      '¡Correcto! Vaca empieza con V.',
      '¡Correcto! La forma bien escrita es Cow.'
    ]
  ])('genera el mensaje en español para %s', (tipo, objetivo, aprendizaje, esperado) => {
    expect(crearMensajeAcierto(tipo, objetivo, aprendizaje)).toBe(esperado);
  });

  it('usa la palabra localizada, su deletreo y la descripción española al completar', () => {
    const objetivo = {
      etiqueta: 'Pato',
      etiquetaObjetivo: 'Duck',
      descripcionAcierto: 'tiene patas con membrana para nadar muy rápido.'
    };

    expect(crearMensajeAcierto('completar', objetivo)).toBe(
      '¡Bien hecho! Duck se escribe D-U-C-K y tiene patas con membrana para nadar muy rápido.'
    );
  });

  it('usa una descripción española de respaldo cuando falta', () => {
    expect(crearMensajeAcierto('completar', { etiquetaObjetivo: 'Bird' })).toBe(
      '¡Bien hecho! Bird se escribe B-I-R-D y es una palabra nueva para aprender.'
    );
  });
});
