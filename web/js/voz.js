/**
 * Retroalimentación por voz:
 * 1) Intenta reproducir el audio MP3 pre-generado con Amazon Polly (web/assets/audio/...).
 * 2) Si el archivo no existe o el navegador no logra reproducirlo, usa Web Speech API como respaldo.
 */

let audioActual = null;

/**
 * Verifica si el navegador soporta síntesis de voz nativa (Web Speech API).
 * @returns {boolean}
 */
export function soportaWebSpeech() {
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
  if (audioActual) {
    try {
      audioActual.pause();
      audioActual.currentTime = 0;
    } catch {
      // Ignorar errores al detener audio previo
    }
    audioActual = null;
  }

  if (soportaWebSpeech()) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignorar errores de speechSynthesis
    }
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
function hablarConWebSpeech(texto, idioma = 'es') {
  if (!texto || !soportaWebSpeech()) {
    return false;
  }

  try {
    const utterance = new window.SpeechSynthesisUtterance(texto);
    const idiomas = { es: 'es-AR', en: 'en-US', pt: 'pt-BR' };
    const lang = idiomas[idioma] || idiomas.es;
    utterance.lang = lang;
    utterance.rate = 0.95;
    utterance.pitch = 1;

    const voces = window.speechSynthesis.getVoices();
    const prefijo = lang.toLowerCase().split('-')[0];
    const vozIdioma =
      voces.find((v) => v.lang && v.lang.toLowerCase().startsWith(lang.toLowerCase())) ||
      voces.find((v) => v.lang && v.lang.toLowerCase().startsWith(prefijo));
    if (vozIdioma) {
      utterance.voice = vozIdioma;
    }

    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    return false;
  }
}

/**
 * Lee en voz alta una consigna o aprendizaje usando Polly primero y Web Speech como respaldo.
 * @param {{ texto: string, audioUrl?: string, habilitado?: boolean, idioma?: 'es'|'en'|'pt' }} opciones
 * @returns {Promise<{ metodo: 'polly' | 'webspeech' | 'silencio' }>}
 */
export async function hablar({ texto, audioUrl, habilitado = true, idioma = 'es' }) {
  detenerVoz();

  if (!habilitado) {
    return { metodo: 'silencio' };
  }

  if (audioUrl) {
    const reprodujoPolly = await reproducirAudioArchivo(audioUrl);
    if (reprodujoPolly) {
      return { metodo: 'polly' };
    }
  }

  if (hablarConWebSpeech(texto, idioma)) {
    return { metodo: 'webspeech' };
  }

  return { metodo: 'silencio' };
}
