/**
 * Filtro de apodos inapropiados para la tabla de líderes.
 * Lista mínima en español e inglés. Nunca exponer la lista completa al usuario.
 */

// Fragmentos que no pueden aparecer en ningún apodo (en minúsculas, sin tildes).
const FRAGMENTOS_PROHIBIDOS = [
  // español
  'puto', 'puta', 'puta', 'culo', 'culos', 'mierda', 'mierd', 'cagon', 'cago',
  'concha', 'conch', 'pene', 'pija', 'pijas', 'teta', 'tetas', 'boludo', 'pelotud',
  'forro', 'cretino', 'estupid', 'idiota', 'imbeciil', 'imbecil', 'hdp', 'hijo de',
  'bastard', 'maldito', 'maldit', 'cojon', 'cajones', 'ojete', 'verga', 'vergon',
  'neger', 'negro de', 'negro m', 'negrito m', 'marica', 'maricón', 'maricon',
  'trolo', 'travec', 'pederast', 'pedofil',
  // inglés básico
  'fuck', 'shit', 'bitch', 'asshole', 'cunt', 'nigger', 'faggot', 'retard',
  'bastard', 'whore', 'dick', 'cock', 'pussy',
];

function normalizar(texto) {
  return texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // quita tildes
    .replace(/[^a-z0-9]/g, '');     // quita espacios, puntos, etc.
}

/**
 * Devuelve true si el apodo contiene palabras prohibidas.
 * @param {string} apodo
 * @returns {boolean}
 */
export function apodoEsInapropiado(apodo) {
  const normalizado = normalizar(apodo);
  return FRAGMENTOS_PROHIBIDOS.some((f) => normalizado.includes(normalizar(f)));
}
