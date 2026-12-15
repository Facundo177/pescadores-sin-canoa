/**
 * Retroalimentación por voz:
 * 1) Intenta reproducir el audio MP3 pre-generado con Amazon Polly (web/assets/audio/...).
 * 2) Si el archivo no existe o el navegador no logra reproducirlo, usa Web Speech API como respaldo.
 */

let audioActual = null;
let cancelarSecuenciaActual = null;
let hablandoWebSpeech = false;
let secuenciaToken = 0;

const IDIOMAS_VOZ = {
  es: 'es-AR',
  en: 'en-US',
  pt: 'pt-BR'
};

/**
 * Detecta Brave, donde Web Speech API (speechSynthesis) puede provocar cierres
 * nativos del navegador en escritorio/Linux. Los MP3 de Polly siguen funcionando.
 * @param {Navigator | undefined} [nav]
 * @returns {boolean}
 */
export function esNavegadorBrave(nav = typeof navigator !== 'undefined' ? navigator : undefined) {
  return Boolean(nav && nav.brave);
}

/**
 * Verifica si el navegador soporta síntesis de voz nativa (Web Speech API) de forma segura.
 * @returns {boolean}
 */
export function soportaWebSpeech() {
  if (esNavegadorBrave()) {
    return false;
  }
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance === 'function'
  );
}

/**
 * Detiene cualquier audio de Polly o síntesis de voz en curso para evitar superposiciones.
 */
export function detenerVoz() {
  secuenciaToken += 1;

  if (cancelarSecuenciaActual) {
    const cancelar = cancelarSecuenciaActual;
    cancelarSecuenciaActual = null;
    cancelar();
  }

  if (audioActual) {
    try {
      audioActual.pause();
      audioActual.currentTime = 0;
    } catch {
      // Ignorar errores al detener audio previo
    }
    audioActual = null;
  }

  if (soportaWebSpeech() && hablandoWebSpeech) {
    hablandoWebSpeech = false;
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignorar errores de speechSynthesis
    }
  } else {
    hablandoWebSpeech = false;
  }
}

/**
 * Intenta reproducir un archivo de audio pre-generado.
 * @param {string} url
 * @returns {Promise<boolean>}
 */
function reproducirAudioArchivo(url) {
  return new Promise((resolve) => {
    if (!url || typeof Audio === 'undefined') {
      resolve(false);
      return;
    }

    const audio = new Audio(url);
    audioActual = audio;
    let resuelto = false;

    const finalizar = (exito) => {
      if (resuelto) return;
      resuelto = true;
      audio.removeEventListener('error', onError);
      audio.removeEventListener('ended', onEnded);
      if (!exito && audioActual === audio) {
        audioActual = null;
      }
      resolve(exito);
    };

    const onError = () => finalizar(false);
    const onEnded = () => {
      if (audioActual === audio) {
        audioActual = null;
      }
    };

    audio.addEventListener('error', onError);
    audio.addEventListener('ended', onEnded);

    const playPromise = audio.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => finalizar(true))
        .catch(() => finalizar(false));
    } else {
      finalizar(true);
    }
  });
}

/**
 * Reproduce texto usando Web Speech API en español.
 * @param {string} texto
 * @returns {boolean}
 */
function crearUtterance(texto, idioma = 'es') {
  if (!texto || !soportaWebSpeech()) return null;

  const lang = IDIOMAS_VOZ[idioma] || IDIOMAS_VOZ.es;
  const utterance = new window.SpeechSynthesisUtterance(texto);
  utterance.lang = lang;
  utterance.rate = 0.95;
  utterance.pitch = 1;

  const prefijo = lang.toLowerCase().split('-')[0];
  try {
    const voces = typeof window.speechSynthesis.getVoices === 'function'
      ? window.speechSynthesis.getVoices()
      : [];
    const vocesIdioma = voces.filter((v) => v.lang && v.lang.toLowerCase().startsWith(prefijo));
    const vozIdioma =
      vocesIdioma.find((v) => v.default && v.lang.toLowerCase().startsWith(lang.toLowerCase())) ||
      vocesIdioma.find((v) => v.default) ||
      vocesIdioma.find((v) => v.lang.toLowerCase().startsWith(lang.toLowerCase())) ||
      vocesIdioma[0];
    if (vozIdioma) {
      utterance.voice = vozIdioma;
    }
  } catch {
    // Algunos navegadores lanzan error o devuelven vacío al consultar voces
  }

  return utterance;
}

function hablarConWebSpeech(texto, idioma = 'es') {
  if (!texto || !soportaWebSpeech()) return false;

  try {
    const utterance = crearUtterance(texto, idioma);
    if (!utterance) return false;
    hablandoWebSpeech = true;
    utterance.onend = () => {
      hablandoWebSpeech = false;
    };
    utterance.onerror = () => {
      hablandoWebSpeech = false;
    };
    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    hablandoWebSpeech = false;
    return false;
  }
}

/**
 * Lee varios fragmentos consecutivos, priorizando un audio MP3 de Polly si está disponible
 * y usando Web Speech API por idioma como respaldo.
 * @param {{ segmentos: Array<{ texto: string, idioma?: 'es'|'en'|'pt' }>, audioUrl?: string, habilitado?: boolean }} opciones
 * @returns {Promise<{ metodo: 'polly' | 'webspeech' | 'silencio' }>}
 */
export function hablarSecuencia({ segmentos, audioUrl, habilitado = true }) {
  detenerVoz();
  const tokenActual = secuenciaToken;

  if (!habilitado) {
    return Promise.resolve({ metodo: 'silencio' });
  }

  const ejecutarSecuenciaWebSpeech = () => {
    const textos = Array.isArray(segmentos)
      ? segmentos.filter((segmento) => segmento && segmento.texto && segmento.texto.trim())
      : [];
    if (textos.length === 0 || !soportaWebSpeech()) {
      return Promise.resolve({ metodo: 'silencio' });
    }

    return new Promise((resolve) => {
      let indice = 0;
      let finalizada = false;
      let intentosVoz = 0;

      const finalizar = (metodo) => {
        if (finalizada) return;
        finalizada = true;
        if (cancelarSecuenciaActual === cancelar) {
          cancelarSecuenciaActual = null;
        }
        resolve({ metodo });
      };
      const cancelar = () => finalizar('silencio');

      cancelarSecuenciaActual = cancelar;

      const hablarSiguiente = () => {
        if (finalizada || tokenActual !== secuenciaToken) {
          finalizar('silencio');
          return;
        }
        if (indice >= textos.length) {
          finalizar(intentosVoz > 0 ? 'webspeech' : 'silencio');
          return;
        }

        const segmento = textos[indice];
        indice += 1;

        try {
          const utterance = crearUtterance(segmento.texto, segmento.idioma);
          if (!utterance) {
            hablarSiguiente();
            return;
          }

          let segmentoFinalizado = false;
          const avanzar = () => {
            if (segmentoFinalizado) return;
            segmentoFinalizado = true;
            hablarSiguiente();
          };
          utterance.onend = avanzar;
          utterance.onerror = avanzar;
          hablandoWebSpeech = true;
          window.speechSynthesis.speak(utterance);
          intentosVoz += 1;
        } catch {
          hablarSiguiente();
        }
      };

      hablarSiguiente();
    });
  };

  if (audioUrl) {
    return reproducirAudioArchivo(audioUrl).then((reprodujoPolly) => {
      if (tokenActual !== secuenciaToken) {
        return { metodo: 'silencio' };
      }
      if (reprodujoPolly) {
        return { metodo: 'polly' };
      }
      return ejecutarSecuenciaWebSpeech();
    });
  }

  return ejecutarSecuenciaWebSpeech();
}

/**
 * Lee en voz alta una consigna o aprendizaje usando Polly primero y Web Speech como respaldo.
 * @param {{ texto: string, audioUrl?: string, habilitado?: boolean, idioma?: 'es'|'en'|'pt' }} opciones
 * @returns {Promise<{ metodo: 'polly' | 'webspeech' | 'silencio' }>}
 */
export async function hablar({ texto, audioUrl, habilitado = true, idioma = 'es' }) {
  detenerVoz();
  const tokenActual = secuenciaToken;

  if (!habilitado) {
    return { metodo: 'silencio' };
  }

  if (audioUrl) {
    const reprodujoPolly = await reproducirAudioArchivo(audioUrl);
    if (tokenActual !== secuenciaToken) {
      return { metodo: 'silencio' };
    }
    if (reprodujoPolly) {
      return { metodo: 'polly' };
    }
  }

  if (tokenActual !== secuenciaToken) {
    return { metodo: 'silencio' };
  }

  if (hablarConWebSpeech(texto, idioma)) {
    return { metodo: 'webspeech' };
  }

  return { metodo: 'silencio' };
}
