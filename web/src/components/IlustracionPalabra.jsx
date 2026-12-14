import { useEffect, useState } from 'react';

/**
 * Ilustraciones accesibles y de alto contraste para Vocabulario,
 * "Completar palabra" y "¿Cómo se escribe?".
 * Prioriza imágenes aprobadas en catalogo.json (generadas con Bedrock)
 * y hace fallback automático al SVG vectorial o al emoji si está pendiente o falla.
 */

const TRAZO = '#3b1d14';

function SvgCasa() {
  return (
    <g stroke={TRAZO} strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round">
      <polygon points="60,16 14,54 106,54" fill="#e5432f" />
      <rect x="24" y="54" width="72" height="50" rx="4" fill="#fff4e2" />
      <rect x="50" y="70" width="20" height="34" rx="2" fill="#b8321f" />
      <rect x="31" y="64" width="13" height="13" rx="2" fill="#90caf9" />
      <rect x="76" y="64" width="13" height="13" rx="2" fill="#90caf9" />
      <circle cx="65" cy="88" r="2" fill="#ffe6c4" stroke="none" />
    </g>
  );
}

function SvgGato() {
  return (
    <g stroke={TRAZO} strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round">
      <polygon points="28,48 22,18 48,34" fill="#ff8a6e" />
      <polygon points="92,48 98,18 72,34" fill="#ff8a6e" />
      <circle cx="60" cy="64" r="34" fill="#ffb399" />
      <circle cx="47" cy="58" r="4" fill={TRAZO} stroke="none" />
      <circle cx="73" cy="58" r="4" fill={TRAZO} stroke="none" />
      <polygon points="55,68 65,68 60,74" fill="#b8321f" />
      <path d="M52,78 Q60,84 68,78" fill="none" />
      <line x1="16" y1="62" x2="36" y2="65" />
      <line x1="16" y1="72" x2="36" y2="71" />
      <line x1="84" y1="65" x2="104" y2="62" />
      <line x1="84" y1="71" x2="104" y2="72" />
    </g>
  );
}

function SvgLuna() {
  return (
    <g stroke={TRAZO} strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round">
      <circle cx="60" cy="60" r="46" fill="#23395d" />
      <path
        d="M68,26 A30,30 0 1,0 88,82 A24,24 0 1,1 68,26 Z"
        fill="#ffd54f"
      />
      <polygon points="86,30 89,37 96,38 91,43 92,50 86,46 80,50 81,43 76,38 83,37" fill="#fff4e2" strokeWidth="2" />
    </g>
  );
}

function SvgMesa() {
  return (
    <g stroke={TRAZO} strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round">
      <rect x="16" y="42" width="88" height="14" rx="4" fill="#d97742" />
      <rect x="24" y="56" width="10" height="44" rx="2" fill="#b85a2a" />
      <rect x="86" y="56" width="10" height="44" rx="2" fill="#b85a2a" />
      <rect x="38" y="56" width="8" height="34" rx="2" fill="#8d411c" />
      <rect x="74" y="56" width="8" height="34" rx="2" fill="#8d411c" />
    </g>
  );
}

function SvgPato() {
  return (
    <g stroke={TRAZO} strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round">
      <ellipse cx="64" cy="74" rx="32" ry="22" fill="#ffe066" />
      <circle cx="44" cy="44" r="18" fill="#ffe066" />
      <path d="M16,46 Q26,40 32,48 Q24,54 16,46 Z" fill="#ef6c00" />
      <circle cx="40" cy="40" r="3.5" fill={TRAZO} stroke="none" />
      <path d="M54,70 Q72,62 84,74 Q70,82 54,70 Z" fill="#ffd43b" />
      <path d="M18,98 Q36,92 54,98 Q72,104 90,98 Q102,94 108,98" fill="none" stroke="#1565c0" />
    </g>
  );
}

function SvgFlor() {
  return (
    <g stroke={TRAZO} strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round">
      <line x1="60" y1="62" x2="60" y2="106" stroke="#2e7d32" strokeWidth="5" />
      <path d="M60,88 Q78,76 82,88 Q72,98 60,88 Z" fill="#4caf50" />
      <circle cx="60" cy="28" r="14" fill="#ff8a6e" />
      <circle cx="80" cy="44" r="14" fill="#ff8a6e" />
      <circle cx="72" cy="66" r="14" fill="#ff8a6e" />
      <circle cx="48" cy="66" r="14" fill="#ff8a6e" />
      <circle cx="40" cy="44" r="14" fill="#ff8a6e" />
      <circle cx="60" cy="50" r="13" fill="#ffd54f" />
    </g>
  );
}

function SvgVaca() {
  return (
    <g stroke={TRAZO} strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round">
      <path d="M32,26 Q22,18 26,34" fill="#e0c3a0" />
      <path d="M88,26 Q98,18 94,34" fill="#e0c3a0" />
      <ellipse cx="22" cy="44" rx="10" ry="6" fill="#ffffff" />
      <ellipse cx="98" cy="44" rx="10" ry="6" fill="#ffffff" />
      <rect x="28" y="28" width="64" height="62" rx="26" fill="#ffffff" />
      <path d="M32,34 Q48,32 44,50 Q32,54 32,34 Z" fill={TRAZO} stroke="none" />
      <circle cx="45" cy="48" r="4" fill={TRAZO} stroke="none" />
      <circle cx="75" cy="48" r="4" fill={TRAZO} stroke="none" />
      <ellipse cx="60" cy="74" rx="28" ry="17" fill="#ffb3b3" />
      <circle cx="50" cy="73" r="3" fill={TRAZO} stroke="none" />
      <circle cx="70" cy="73" r="3" fill={TRAZO} stroke="none" />
    </g>
  );
}

function SvgJirafa() {
  return (
    <g stroke={TRAZO} strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round">
      <line x1="48" y1="22" x2="44" y2="12" />
      <line x1="72" y1="22" x2="76" y2="12" />
      <circle cx="44" cy="12" r="3.5" fill="#8d5524" />
      <circle cx="76" cy="12" r="3.5" fill="#8d5524" />
      <rect x="48" y="54" width="24" height="52" rx="8" fill="#ffd166" />
      <ellipse cx="60" cy="40" rx="22" ry="20" fill="#ffd166" />
      <ellipse cx="60" cy="48" rx="14" ry="10" fill="#ffe8b3" />
      <circle cx="51" cy="34" r="3.5" fill={TRAZO} stroke="none" />
      <circle cx="69" cy="34" r="3.5" fill={TRAZO} stroke="none" />
      <circle cx="56" cy="72" r="5" fill="#b85a2a" stroke="none" />
      <circle cx="66" cy="88" r="4.5" fill="#b85a2a" stroke="none" />
    </g>
  );
}

function SvgLlave() {
  return (
    <g stroke={TRAZO} strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round">
      <circle cx="38" cy="60" r="22" fill="#f9a825" />
      <circle cx="38" cy="60" r="9" fill="#fff4e2" />
      <path d="M58,54 H104 V66 H94 V76 H84 V66 H74 V74 H64 V66 H58 Z" fill="#f9a825" />
    </g>
  );
}

function SvgQueso() {
  return (
    <g stroke={TRAZO} strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round">
      <polygon points="18,86 104,86 86,32" fill="#ffd54f" />
      <polygon points="18,86 104,86 104,64 18,64" fill="#ffb300" />
      <circle cx="48" cy="74" r="6" fill="#d97706" />
      <circle cx="78" cy="70" r="5" fill="#d97706" />
      <circle cx="80" cy="50" r="4" fill="#d97706" />
    </g>
  );
}

function SvgHuevo() {
  return (
    <g stroke={TRAZO} strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round">
      <path d="M60,16 C82,16 94,50 94,72 C94,94 79,104 60,104 C41,104 26,94 26,72 C26,50 38,16 60,16 Z" fill="#fff8eb" />
      <path d="M44,34 Q38,48 40,62" fill="none" stroke="#f2b79a" strokeWidth="4" />
    </g>
  );
}

function SvgZapato() {
  return (
    <g stroke={TRAZO} strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round">
      <path d="M22,82 L22,42 L44,42 L58,58 L94,64 C104,66 106,82 98,86 L22,86 Z" fill="#1565c0" />
      <rect x="20" y="84" width="82" height="11" rx="4" fill="#ffffff" />
      <line x1="56" y1="54" x2="66" y2="48" stroke="#ffffff" />
      <line x1="65" y1="60" x2="75" y2="54" stroke="#ffffff" />
    </g>
  );
}

const ILUSTRACIONES = {
  casa: SvgCasa,
  gato: SvgGato,
  luna: SvgLuna,
  mesa: SvgMesa,
  pato: SvgPato,
  flor: SvgFlor,
  vaca: SvgVaca,
  jirafa: SvgJirafa,
  llave: SvgLlave,
  queso: SvgQueso,
  huevo: SvgHuevo,
  zapato: SvgZapato
};

export function IlustracionPalabra({
  imagenId,
  simbolo = '',
  descripcion = '',
  catalogoImagenes = null,
  idioma = 'es',
  decorativa = false,
  usarSvgRespaldo = true,
  className = ''
}) {
  const entradaCatalogo = imagenId && catalogoImagenes ? catalogoImagenes[imagenId] : null;
  const archivo = entradaCatalogo?.archivo || '';
  const [errorCarga, setErrorCarga] = useState(false);

  useEffect(() => {
    setErrorCarga(false);
  }, [imagenId, archivo]);

  if (archivo && !errorCarga) {
    const altCatalogo =
      entradaCatalogo?.alt?.[idioma] || entradaCatalogo?.alt?.es || descripcion || '';
    const altFinal = decorativa ? '' : altCatalogo;

    return (
      <img
        src={archivo}
        alt={altFinal}
        width="120"
        height="120"
        loading="lazy"
        aria-hidden={decorativa || !altFinal ? true : undefined}
        className={`ilustracion-imagen ${className}`.trim()}
        onError={() => setErrorCarga(true)}
      />
    );
  }

  const SvgComponente = usarSvgRespaldo ? ILUSTRACIONES[imagenId] : null;

  if (!SvgComponente) {
    return (
      <span
        className={`ilustracion-simbolo ${className}`.trim()}
        role={!decorativa && descripcion ? 'img' : undefined}
        aria-label={!decorativa && descripcion ? descripcion : undefined}
        aria-hidden={decorativa || !descripcion ? true : undefined}
      >
        {simbolo}
      </span>
    );
  }

  return (
    <svg
      viewBox="0 0 120 120"
      width="120"
      height="120"
      className={`ilustracion-svg ${className}`.trim()}
      role={!decorativa && descripcion ? 'img' : undefined}
      aria-label={!decorativa && descripcion ? descripcion : undefined}
      aria-hidden={decorativa || !descripcion ? true : undefined}
    >
      <SvgComponente />
    </svg>
  );
}
