import { describe, expect, it, vi } from 'vitest';
import { PATRONES_VIBRACION, soportaVibracion, vibrar } from '../web/js/haptica.js';
import {
  guardarPuntajeRanking,
  obtenerRanking,
  solicitarPalabrasBedrock
} from '../web/js/api.js';

function crearStorageMemoria() {
  const mapa = new Map();
  return {
    getItem: (k) => (mapa.has(k) ? mapa.get(k) : null),
    setItem: (k, v) => mapa.set(k, String(v)),
    removeItem: (k) => mapa.delete(k)
  };
}

describe('Vibration API (haptica.js)', () => {
  it('detecta soporte y ejecuta vibración solo cuando está habilitada', () => {
    const vibrateMock = vi.fn(() => true);
    const navConVibrate = { vibrate: vibrateMock };

    expect(soportaVibracion(navConVibrate)).toBe(true);
    expect(soportaVibracion({})).toBe(false);

    const deshabilitado = vibrar('acierto', { habilitado: false, nav: navConVibrate });
    expect(deshabilitado.ejecutado).toBe(false);
    expect(vibrateMock).not.toHaveBeenCalled();

    const habilitado = vibrar('acierto', { habilitado: true, nav: navConVibrate });
    expect(habilitado.ejecutado).toBe(true);
    expect(vibrateMock).toHaveBeenCalledWith(PATRONES_VIBRACION.acierto);
  });
});

describe('Cliente API Gateway / DynamoDB / Bedrock (api.js)', () => {
  it('guarda y ordena puntajes en modo local cuando no hay VITE_API_BASE_URL', async () => {
    const storage = crearStorageMemoria();

    await guardarPuntajeRanking(
      { apodo: 'Ana', puntaje: 4, totalRondas: 6, nivelId: 'colores' },
      { apiUrl: '', storage }
    );
    await guardarPuntajeRanking(
      { apodo: 'Lucas', puntaje: 6, totalRondas: 6, nivelId: 'colores' },
      { apiUrl: '', storage }
    );

    const { modo, ranking } = await obtenerRanking('colores', { apiUrl: '', storage });
    expect(modo).toBe('local');
    expect(ranking).toHaveLength(2);
    expect(ranking[0].apodo).toBe('Lucas');
    expect(ranking[1].apodo).toBe('Ana');
  });

  it('no usa el tiempo para desempatar puntajes locales', async () => {
    const storage = crearStorageMemoria();
    storage.setItem('reflejos_accesibles_ranking_local_v1', JSON.stringify([
      {
        apodo: 'Más rápido',
        puntaje: 5,
        nivelId: 'colores',
        duracionSeg: 20,
        fecha: '2026-12-14T10:00:00.000Z'
      },
      {
        apodo: 'Más reciente',
        puntaje: 5,
        nivelId: 'colores',
        duracionSeg: 90,
        fecha: '2026-12-15T10:00:00.000Z'
      }
    ]));

    const { ranking } = await obtenerRanking('colores', { apiUrl: '', storage });

    expect(ranking.map((fila) => fila.apodo)).toEqual(['Más reciente', 'Más rápido']);
  });

  it('envía POST y GET a API Gateway cuando apiUrl está configurado', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ item: { apodo: 'Sol', puntaje: 6, nivelId: 'colores' } })
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ ranking: [{ apodo: 'Sol', puntaje: 6, totalRondas: 6 }] })
      });

    const guardado = await guardarPuntajeRanking(
      { apodo: 'Sol', puntaje: 6, totalRondas: 6, nivelId: 'colores' },
      { apiUrl: 'https://api.ejemplo.aws', fetchImpl: fetchMock }
    );
    expect(guardado.modo).toBe('aws');
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.ejemplo.aws/puntajes',
      expect.objectContaining({ method: 'POST' })
    );

    const consulta = await obtenerRanking('colores', {
      apiUrl: 'https://api.ejemplo.aws',
      fetchImpl: fetchMock
    });
    expect(consulta.modo).toBe('aws');
    expect(consulta.ranking[0].apodo).toBe('Sol');
  });

  it('devuelve lista_fija si Bedrock no tiene API configurada y consulta /palabras cuando sí hay', async () => {
    const sinApi = await solicitarPalabrasBedrock('vocabulario', { apiUrl: '' });
    expect(sinApi.origen).toBe('lista_fija');
    expect(sinApi.items).toBeNull();

    const fetchMock = vi.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        origen: 'bedrock',
        items: [{ id: 'bedrock-nube', etiqueta: 'Nube', consigna: 'Elegí Nube', aprendizaje: 'Dato' }]
      })
    });

    const conApi = await solicitarPalabrasBedrock('vocabulario', {
      apiUrl: 'https://api.ejemplo.aws',
      fetchImpl: fetchMock
    });
    expect(conApi.origen).toBe('bedrock');
    expect(conApi.items).toHaveLength(1);
  });
});
