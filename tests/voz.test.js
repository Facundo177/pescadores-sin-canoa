import { afterEach, describe, expect, it, vi } from 'vitest';
import { detenerVoz, esNavegadorBrave, hablar, hablarSecuencia, soportaWebSpeech } from '../web/js/voz.js';

function prepararSpeechSynthesis() {
  const cola = [];
  const voces = [
    { lang: 'es-AR', name: 'Spanish' },
    { lang: 'en-US', name: 'English' },
    { lang: 'pt-BR', name: 'Portuguese' }
  ];
  const speechSynthesis = {
    cancel: vi.fn(),
    getVoices: () => voces,
    speak: vi.fn((utterance) => cola.push(utterance))
  };
  class UtteranceFalsa {
    constructor(text) {
      this.text = text;
    }
  }

  vi.stubGlobal('window', {
    speechSynthesis,
    SpeechSynthesisUtterance: UtteranceFalsa
  });
  return { cola, speechSynthesis };
}

afterEach(() => {
  detenerVoz();
  vi.unstubAllGlobals();
});

describe('Lectura secuencial multilingüe', () => {
  it('pronuncia primero la instrucción en español y luego el objetivo en inglés', async () => {
    const { cola } = prepararSpeechSynthesis();
    const resultado = hablarSecuencia({
      segmentos: [
        { texto: 'Elegí el color', idioma: 'es' },
        { texto: 'Yellow', idioma: 'en' }
      ]
    });

    expect(cola).toHaveLength(1);
    expect(cola[0].text).toBe('Elegí el color');
    expect(cola[0].lang).toBe('es-AR');

    cola[0].onend();
    expect(cola).toHaveLength(2);
    expect(cola[1].text).toBe('Yellow');
    expect(cola[1].lang).toBe('en-US');

    cola[1].onend();
    await expect(resultado).resolves.toEqual({ metodo: 'webspeech' });
  });

  it('pronuncia el objetivo en portugués y respeta la opción de voz desactivada', async () => {
    const { cola } = prepararSpeechSynthesis();
    const resultado = hablarSecuencia({
      segmentos: [{ texto: 'Água', idioma: 'pt' }],
      habilitado: false
    });

    await expect(resultado).resolves.toEqual({ metodo: 'silencio' });
    expect(cola).toHaveLength(0);
  });

  it('detiene la secuencia sin pronunciar fragmentos pendientes', async () => {
    const { cola } = prepararSpeechSynthesis();
    const resultado = hablarSecuencia({
      segmentos: [
        { texto: 'Elegí la palabra', idioma: 'es' },
        { texto: 'Water', idioma: 'en' }
      ]
    });

    detenerVoz();
    await expect(resultado).resolves.toEqual({ metodo: 'silencio' });
    cola[0].onend();
    expect(cola).toHaveLength(1);
  });

  it('no invoca speechSynthesis.cancel si no había una locución activa', () => {
    const { speechSynthesis } = prepararSpeechSynthesis();
    detenerVoz();
    expect(speechSynthesis.cancel).not.toHaveBeenCalled();
  });

  it('desactiva Web Speech de forma segura en Brave para evitar cierres nativos', () => {
    const { cola, speechSynthesis } = prepararSpeechSynthesis();
    vi.stubGlobal('navigator', { brave: { isBrave: async () => true } });

    expect(esNavegadorBrave()).toBe(true);
    expect(soportaWebSpeech()).toBe(false);

    return hablarSecuencia({
      segmentos: [{ texto: 'Elegí el color Rojo', idioma: 'es' }]
    }).then((res) => {
      expect(res).toEqual({ metodo: 'silencio' });
      expect(cola).toHaveLength(0);
      expect(speechSynthesis.speak).not.toHaveBeenCalled();
      expect(speechSynthesis.cancel).not.toHaveBeenCalled();
    });
  });

  it('evita superponer una segunda voz si se cancela hablar() mientras espera el audio MP3', async () => {
    const { cola } = prepararSpeechSynthesis();
    let dispararErrorAudio;
    vi.stubGlobal(
      'Audio',
      class AudioFalso {
        addEventListener(evento, cb) {
          if (evento === 'error') dispararErrorAudio = cb;
        }
        removeEventListener() {}
        pause() {}
        play() {
          return new Promise(() => {});
        }
      }
    );

    const primera = hablar({ texto: 'Primera consigna', audioUrl: 'assets/audio/no-existe.mp3' });
    detenerVoz();
    dispararErrorAudio();

    const resultado = await primera;
    expect(resultado).toEqual({ metodo: 'silencio' });
    expect(cola).toHaveLength(0);
  });

  it('prioriza el audio MP3 de Polly en hablarSecuencia sin invocar Web Speech (incluso en Brave)', async () => {
    const { cola, speechSynthesis } = prepararSpeechSynthesis();
    vi.stubGlobal('navigator', { brave: { isBrave: async () => true } });
    vi.stubGlobal(
      'Audio',
      class AudioPollyOk {
        addEventListener() {}
        removeEventListener() {}
        pause() {}
        play() {
          return Promise.resolve();
        }
      }
    );

    const res = await hablarSecuencia({
      segmentos: [{ texto: 'Observá la imagen', idioma: 'es' }],
      audioUrl: 'assets/audio/colores-rojo-objetivo.mp3'
    });

    expect(res).toEqual({ metodo: 'polly' });
    expect(cola).toHaveLength(0);
    expect(speechSynthesis.speak).not.toHaveBeenCalled();
  });

  it('hace respaldo en Web Speech cuando el audio de Polly falla en hablarSecuencia', async () => {
    const { cola } = prepararSpeechSynthesis();
    vi.stubGlobal(
      'Audio',
      class AudioPollyError {
        constructor() {
          this.listeners = {};
        }
        addEventListener(evento, cb) {
          this.listeners[evento] = cb;
        }
        removeEventListener() {}
        pause() {}
        play() {
          queueMicrotask(() => this.listeners.error?.());
          return new Promise(() => {});
        }
      }
    );

    const promesa = hablarSecuencia({
      segmentos: [{ texto: 'Completá la palabra', idioma: 'es' }],
      audioUrl: 'assets/audio/no-existe.mp3'
    });

    await new Promise((r) => setTimeout(r, 0));
    expect(cola).toHaveLength(1);
    expect(cola[0].text).toBe('Completá la palabra');
    cola[0].onend();

    await expect(promesa).resolves.toEqual({ metodo: 'webspeech' });
  });
});
