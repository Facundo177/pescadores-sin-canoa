/**
 * Cliente para el backend serverless en AWS:
 * - Amazon API Gateway + AWS Lambda + Amazon DynamoDB (tabla de líderes)
 * - Amazon API Gateway + AWS Lambda + Amazon Bedrock (generación opcional de palabras)
 *
 * Si no se configura VITE_API_BASE_URL, el ranking funciona en modo local con localStorage
 * para que la demo siga siendo completamente jugable sin despliegue previo.
 */

import { apodoEsInapropiado } from './apodos.js';

const RANKING_LOCAL_KEY = 'reflejos_accesibles_ranking_local_v1';

/**
 * Obtiene la URL base de API Gateway configurada en variables de entorno de Vite.
 * @returns {string}
 */
export function obtenerApiBaseUrl() {
  try {
    const raw = (import.meta.env && import.meta.env.VITE_API_BASE_URL) || '';
    return String(raw).trim().replace(/\/+$/, '');
  } catch {
    return '';
  }
}

function leerRankingLocal(storage) {
  if (!storage) return [];
  try {
    const raw = storage.getItem(RANKING_LOCAL_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function escribirRankingLocal(lista, storage) {
  if (!storage) return;
  try {
    storage.setItem(RANKING_LOCAL_KEY, JSON.stringify(lista));
  } catch {
    // Ignorar error de cuota
  }
}

/**
 * Guarda un puntaje en API Gateway/DynamoDB (o en almacenamiento local si no hay API configurada).
 * @param {{ apodo: string, puntaje: number, totalRondas: number, nivelId: string }} datos
 * @param {{ apiUrl?: string, fetchImpl?: typeof fetch, storage?: Storage }} [deps]
 */
export async function guardarPuntajeRanking(datos, deps = {}) {
  const apiUrl = deps.apiUrl !== undefined ? deps.apiUrl : obtenerApiBaseUrl();
  const fetchImpl = deps.fetchImpl || globalThis.fetch;
  const storage =
    deps.storage !== undefined
      ? deps.storage
      : typeof window !== 'undefined'
        ? window.localStorage
        : null;

  const apodoLimpio = String(datos.apodo || '').trim().slice(0, 24);
  if (!apodoLimpio) {
    throw new Error('Escribí un apodo para guardar tu puntaje.');
  }
  if (apodoEsInapropiado(apodoLimpio)) {
    throw new Error('Ese apodo no está permitido. Elegí otro nombre.');
  }

  const payload = {
    apodo: apodoLimpio,
    puntaje: Number(datos.puntaje) || 0,
    totalRondas: Number(datos.totalRondas) || 0,
    nivelId: String(datos.nivelId || 'colores'),
    duracionSeg: datos.duracionSeg != null ? Number(datos.duracionSeg) : null,
    conTemporizador: Boolean(datos.conTemporizador),
    ritmoSeg: datos.ritmoSeg != null ? Number(datos.ritmoSeg) : null,
    fecha: new Date().toISOString()
  };

  if (apiUrl) {
    const respuesta = await fetchImpl(`${apiUrl}/puntajes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const json = await respuesta.json().catch(() => ({}));
    if (!respuesta.ok) {
      throw new Error(json.error || `Error del servidor (${respuesta.status}).`);
    }

    return {
      modo: 'aws',
      item: json.item || payload
    };
  }

  const actuales = leerRankingLocal(storage);
  const nuevoItem = {
    ...payload,
    id: `local-${Date.now()}`
  };
  const actualizados = [nuevoItem, ...actuales].slice(0, 100);
  escribirRankingLocal(actualizados, storage);

  return {
    modo: 'local',
    item: nuevoItem
  };
}

/**
 * Consulta la tabla de líderes para un nivel.
 * @param {string} [nivelId='colores']
 * @param {{ limite?: number, apiUrl?: string, fetchImpl?: typeof fetch, storage?: Storage }} [deps]
 */
export async function obtenerRanking(nivelId = 'colores', deps = {}) {
  const limite = deps.limite ?? 10;
  const apiUrl = deps.apiUrl !== undefined ? deps.apiUrl : obtenerApiBaseUrl();
  const fetchImpl = deps.fetchImpl || globalThis.fetch;
  const storage =
    deps.storage !== undefined
      ? deps.storage
      : typeof window !== 'undefined'
        ? window.localStorage
        : null;

  if (apiUrl) {
    const url = `${apiUrl}/puntajes?nivel=${encodeURIComponent(nivelId)}&limite=${limite}`;
    const respuesta = await fetchImpl(url, {
      headers: { Accept: 'application/json' }
    });
    const json = await respuesta.json().catch(() => ({}));
    if (!respuesta.ok) {
      throw new Error(json.error || `No se pudo consultar el ranking (${respuesta.status}).`);
    }
    return {
      modo: 'aws',
      ranking: Array.isArray(json.ranking) ? json.ranking : []
    };
  }

  const locales = leerRankingLocal(storage)
    .filter((item) => item.nivelId === nivelId)
    .sort((a, b) => {
      if (b.puntaje !== a.puntaje) return b.puntaje - a.puntaje;
      // Mismo puntaje: menor tiempo gana (null va al final)
      const ta = a.duracionSeg ?? Infinity;
      const tb = b.duracionSeg ?? Infinity;
      if (ta !== tb) return ta - tb;
      return String(b.fecha || '').localeCompare(String(a.fecha || ''));
    })
    .slice(0, limite);

  return {
    modo: 'local',
    ranking: locales
  };
}

/**
 * Solicita palabras nuevas generadas con Amazon Bedrock (vía API Gateway + Lambda).
 * Si no hay backend configurado, devuelve origen 'lista_fija' para usar data/niveles.json.
 * @param {string} [nivelId='vocabulario']
 * @param {{ cantidad?: number, idioma?: 'es'|'en'|'pt', apiUrl?: string, fetchImpl?: typeof fetch }} [deps]
 */
export async function solicitarPalabrasBedrock(nivelId = 'vocabulario', deps = {}) {
  const cantidad = deps.cantidad ?? 4;
  const idioma = deps.idioma ?? 'es';
  const apiUrl = deps.apiUrl !== undefined ? deps.apiUrl : obtenerApiBaseUrl();
  const fetchImpl = deps.fetchImpl || globalThis.fetch;

  if (!apiUrl) {
    return {
      origen: 'lista_fija',
      items: null
    };
  }

  const respuesta = await fetchImpl(`${apiUrl}/palabras`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ nivelId, cantidad, idioma })
  });

  const json = await respuesta.json().catch(() => ({}));
  if (!respuesta.ok || !Array.isArray(json.items)) {
    throw new Error(json.error || `No se pudieron generar palabras (${respuesta.status}).`);
  }

  return {
    origen: json.origen || 'bedrock',
    items: json.items
  };
}
