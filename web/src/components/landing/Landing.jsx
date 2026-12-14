const IMG = {
  hero: 'assets/imagenes/hero-mascota.jpg',
  heroNavidad: 'assets/imagenes/hero-mascota-navidad.jpg',
  anteojos: 'assets/imagenes/mascota-anteojos.jpg',
  auriculares: 'assets/imagenes/mascota-auriculares.jpg',
  trofeo: 'assets/imagenes/mascota-trofeo.jpg'
};

const MODALIDADES = [
  { icono: '◐', texto: 'Alto contraste' },
  { icono: 'Aa', texto: 'Letra grande' },
  { icono: '♪', texto: 'Lectura por voz' },
  { icono: '≋', texto: 'Vibración' },
  { icono: '●', texto: 'Un botón / switch' },
  { icono: '⌨', texto: 'Teclado completo' },
  { icono: '1', texto: 'Modo cognitivo' }
];

function Hero({ onJugar, onAbrirAccesibilidad }) {
  return (
    <section className="hero contenedor" aria-labelledby="hero-titulo">
      <img
        className="hero__mascota img-fundida flotando"
        src={IMG.heroNavidad}
        alt=""
        aria-hidden="true"
        width="320"
        height="320"
        fetchPriority="high"
      />
      <h1 id="hero-titulo" className="hero__titulo texto-mega">
        <span>Jugar</span>
        <span className="hero__igual" aria-hidden="true">
          =
        </span>
        <span className="sr-only">es</span>
        <span>Aprender</span>
      </h1>
      <p className="etiqueta hero__bajada">
        Un juego accesible por niveles · colores, palabras, letras y números
      </p>
      <div className="hero__acciones">
        <button type="button" className="btn btn--primario btn--grande" onClick={onJugar}>
          Elegir un nivel
        </button>
        <button type="button" className="btn btn--secundario btn--grande" onClick={onAbrirAccesibilidad}>
          Configurar accesibilidad
        </button>
      </div>
    </section>
  );
}

function SeccionModos({ onAbrirAccesibilidad }) {
  return (
    <section id="modos" className="modos contenedor" aria-labelledby="titulo-modos" tabIndex={-1}>
      <div className="modos__grid">
        <div className="polaroids solo-decorativo" aria-hidden="true">
          <figure className="polaroid polaroid--1">
            <img src={IMG.anteojos} alt="" width="240" height="240" loading="lazy" />
            <figcaption>Mirá</figcaption>
          </figure>
          <figure className="polaroid polaroid--2">
            <img src={IMG.auriculares} alt="" width="240" height="240" loading="lazy" />
            <figcaption>Escuchá</figcaption>
          </figure>
          <figure className="polaroid polaroid--3">
            <img src={IMG.trofeo} alt="" width="240" height="240" loading="lazy" />
            <figcaption>Aprendé</figcaption>
          </figure>
        </div>
        <div className="modos__texto">
          <h2 id="titulo-modos">Elegí cómo jugar, a tu ritmo</h2>
          <p>
            Sin temporizador por defecto, con instrucciones claras y una sola consigna por vez. Vos decidís si
            jugás mirando, escuchando, con teclado o con un único botón.
          </p>
        </div>
      </div>

      <div className="chips">
        <p className="etiqueta">Modalidades disponibles</p>
        <ul className="chips__lista">
          {MODALIDADES.map((m) => (
            <li key={m.texto} className="chip">
              <span className="chip__icono" aria-hidden="true">
                {m.icono}
              </span>
              {m.texto}
            </li>
          ))}
        </ul>
        <button type="button" className="btn btn--secundario" onClick={onAbrirAccesibilidad}>
          Activar modalidades
        </button>
      </div>
    </section>
  );
}

function SeccionArco() {
  return (
    <section id="como-funciona" className="arco" aria-labelledby="titulo-como-funciona" tabIndex={-1}>
      <div className="contenedor">
        <h2 id="titulo-como-funciona" className="sr-only">
          Cómo funciona
        </h2>
        <img
          className="arco__ilustracion img-fundida"
          src={IMG.auriculares}
          alt="Mascota pez coral con auriculares junto a un gran botón blanco"
          width="300"
          height="400"
          loading="lazy"
        />
        <p className="arco__manifiesto">
          Reflejos accesibles es un juego web por niveles: aparece un objetivo y lo elegís entre varias opciones.
          Cada acierto enseña algo breve, y cada persona juega como mejor le sienta.
        </p>

        <div className="columnas">
          <div className="columna">
            <h3>Visual</h3>
            <p>Alto contraste, letra grande, símbolos además de colores y consignas leídas en voz alta.</p>
          </div>
          <div className="columna">
            <h3>Motriz</h3>
            <p>Teclado completo, atajos 1–4 y modo un botón con escaneo automático a tu velocidad.</p>
          </div>
          <div className="columna">
            <h3>Cognitiva</h3>
            <p>Lenguaje simple, máximo tres opciones y nada de apuros: el tiempo queda siempre apagado.</p>
          </div>
        </div>
      </div>
    </section>
  );
}

function SeccionNivelesIntro({ catalogo }) {
  const cantidad = catalogo.length || 4;
  const nombres = catalogo.map((n) => n.titulo);

  return (
    <section className="niveles-intro" aria-labelledby="titulo-niveles-intro">
      <div className="contenedor niveles-intro__contenido">
        <h2 id="titulo-niveles-intro" className="titular-bicolor">
          <span className="titular-bicolor__acento">{cantidad}</span> niveles
        </h2>
        <div className="niveles-intro__grid">
          <p className="niveles-intro__texto">
            {nombres.length > 0 ? (
              <>
                <strong>{nombres.join(', ')}</strong>.{' '}
              </>
            ) : null}
            Cada nivel propone rondas cortas con un objetivo claro. Si te equivocás, no pasa nada:{' '}
            <strong>probás otra vez sin perder</strong>. Al final repasás todo lo aprendido y podés guardar tu
            puntaje en la tabla de líderes.
          </p>
          <img
            className="niveles-intro__mascota img-fundida"
            src={IMG.trofeo}
            alt="Mascota pez coral sosteniendo un trofeo con forma de estrella"
            width="380"
            height="380"
            loading="lazy"
          />
        </div>
      </div>
    </section>
  );
}

function BurbujaCTA({ onJugar }) {
  return (
    <section className="cta" aria-labelledby="titulo-cta">
      <div className="contenedor">
        <div className="burbuja">
          <h2 id="titulo-cta">¿Listo para jugar? Elegí un nivel y empezá a tu ritmo.</h2>
          <button type="button" className="btn btn--blanco btn--grande" onClick={onJugar}>
            Empezar
          </button>
        </div>
        <img
          className="cta__mascota img-fundida solo-decorativo"
          src={IMG.hero}
          alt=""
          aria-hidden="true"
          width="180"
          height="180"
          loading="lazy"
        />
      </div>
    </section>
  );
}

export function Landing({ catalogo, onJugar, onAbrirAccesibilidad }) {
  return (
    <div className="landing">
      <Hero onJugar={onJugar} onAbrirAccesibilidad={onAbrirAccesibilidad} />
      <SeccionModos onAbrirAccesibilidad={onAbrirAccesibilidad} />
      <SeccionArco />
      <SeccionNivelesIntro catalogo={catalogo} />
      <BurbujaCTA onJugar={onJugar} />
    </div>
  );
}
