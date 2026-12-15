// Banda sonora: una o varias canciones que cambian según la sección en la que está ella.
//
// - Cada canción suena desde la sección indicada ("desde") hasta la siguiente; al pasar de una a otra
//   se cruzan con un fundido. La primera sin "desde" suena desde el principio.
// - Se intenta arrancar sola al abrir la página; si el navegador no deja (móviles, sobre todo cuando
//   la página se recarga sin haber tocado nada), arranca con el primer toque. El botón ♪ la pausa
//   o la reanuda, y ese gesto manda: si la pausa, no vuelve a sonar sola.
// - Una canción marcada con "enJuego" no va por secciones: suena mientras se juega al plataformas.
// - Las canciones llegan cifradas y se descifran bajo demanda (solo las que se van a oír).
import { $, estado, aviso, gsap } from './utiles.js';

const FUNDIDO = 1.8; // segundos de cruce entre canciones
const ESPERA = 700; // ms que hay que quedarse en una sección para que cambie la canción

export function musica() {
  const M = estado.D?.musica;
  const boton = $('#btn-musica');
  const todas = (M?.pistas || []).map((p) => ({ ...p }));
  const pistas = todas.filter((p) => !p.enJuego);
  const delJuego = todas.find((p) => p.enJuego);
  // en iPhone el volumen no se puede cambiar desde la página: ahí se corta en vez de fundir
  const sonda = new Audio();
  sonda.volume = 0.5;
  const sinVolumen = sonda.volume !== 0.5;
  if (!boton || !pistas.length) return;
  boton.hidden = false;

  const VOL = Math.min(1, Math.max(0, Number(M.volumen ?? 0.6)));
  pistas.forEach((p) => {
    p.el = p.desde ? document.getElementById(p.desde) : null;
    if (p.desde && !p.el) console.warn(`musica: no existe la sección "${p.desde}"`);
  });

  const audios = new Map(); // id de archivo -> Promise<Audio>
  const audioDe = (p) => {
    if (!audios.has(p.id)) {
      const promesa = estado.media(`${p.id}.bin`, p.tipo).then((url) => {
        const a = new Audio(url);
        a.loop = true;
        a.preload = 'auto';
        a.volume = 0;
        return a;
      });
      promesa.catch(() => audios.delete(p.id));
      audios.set(p.id, promesa);
    }
    return audios.get(p.id);
  };

  // qué canción corresponde a donde está ella ahora mismo
  const indiceActual = () => {
    const marca = window.scrollY + window.innerHeight * 0.45;
    const orden = pistas
      .map((p, i) => ({ i, y: p.el ? p.el.getBoundingClientRect().top + window.scrollY : -Infinity }))
      .sort((a, b) => a.y - b.y || a.i - b.i);
    let elegido = orden[0].i;
    for (const o of orden) if (o.y <= marca) elegido = o.i;
    return elegido;
  };

  let quiere = true; // ¿debe sonar? (se vuelve false solo si ella la pausa)
  let sonando = null; // { p, a }: la canción que se oye ahora
  let ticket = 0;
  let objetivo = indiceActual();
  let reloj = 0;
  let esperandoGesto = false;
  let jugando = false;
  const elegida = () => (jugando && delJuego) || pistas[objetivo];

  const marcar = (suena) => {
    boton.classList.toggle('sonando', suena);
    boton.setAttribute('aria-pressed', String(suena));
    boton.setAttribute('aria-label', suena ? 'Pausar la música' : 'Poner la música');
    const titulo = (sonando?.p || elegida()).titulo;
    boton.title = titulo ? `${suena ? 'Pausar' : 'Poner'}: ${titulo}` : '';
  };

  const apagar = (a) => {
    gsap.killTweensOf(a);
    if (sinVolumen) { a.pause(); return; }
    gsap.to(a, { volume: 0, duration: FUNDIDO, ease: 'none', onComplete: () => a.pause() });
  };

  async function poner(p) {
    const mi = ++ticket;
    let a;
    try { a = await audioDe(p); } catch (e) { console.warn('musica:', e); return; }
    if (mi !== ticket || !quiere) return; // mientras se descifraba, ella siguió bajando o la pausó
    const nueva = !sonando || sonando.p.id !== p.id;
    if (sonando && sonando.a !== a) apagar(sonando.a);
    sonando = { p, a };
    gsap.killTweensOf(a);
    if (a.paused) {
      a.volume = 0;
      try { await a.play(); } catch { marcar(false); pedirGesto(); return; }
      if (mi !== ticket) return;
    }
    gsap.to(a, { volume: VOL, duration: FUNDIDO, ease: 'none' });
    marcar(true);
    if (nueva && p.titulo) aviso(`♪ ${p.titulo}`);
  }

  function revisar(ya) {
    const i = indiceActual();
    if (i === objetivo) return;
    objetivo = i;
    clearTimeout(reloj);
    reloj = setTimeout(() => { if (quiere) poner(elegida()); else marcar(false); }, ya ? 0 : ESPERA);
  }

  // si el navegador no deja arrancar sola, arranca con el primer toque en cualquier parte
  function pedirGesto() {
    if (esperandoGesto) return;
    esperandoGesto = true;
    const eventos = ['pointerdown', 'keydown', 'touchend'];
    const alGesto = (e) => {
      if (boton.contains(e.target)) return; // el botón se ocupa solo
      eventos.forEach((n) => window.removeEventListener(n, alGesto, true));
      esperandoGesto = false;
      if (quiere) poner(elegida());
    };
    eventos.forEach((n) => window.addEventListener(n, alGesto, true));
  }

  let pendiente = false;
  const alScroll = () => {
    if (pendiente) return;
    pendiente = true;
    requestAnimationFrame(() => { pendiente = false; revisar(false); });
  };
  window.addEventListener('scroll', alScroll, { passive: true });
  window.addEventListener('resize', alScroll, { passive: true });

  boton.addEventListener('click', () => {
    if (quiere && sonando && !sonando.a.paused) {
      quiere = false;
      apagar(sonando.a);
      marcar(false);
    } else {
      quiere = true;
      poner(elegida());
    }
  });

  if (delJuego) {
    window.addEventListener('juego:musica', (e) => {
      jugando = e.detail;
      if (quiere) poner(elegida());
    });
    // se va descifrando antes de llegar, para que arranque en el mismo toque de "jugar"
    const zona = document.getElementById('juego');
    if (zona && 'IntersectionObserver' in window) {
      const obs = new IntersectionObserver((es) => {
        if (!es.some((x) => x.isIntersecting)) return;
        obs.disconnect();
        audioDe(delJuego).catch(() => {});
      }, { rootMargin: '2500px 0px' });
      obs.observe(zona);
    }
  }

  marcar(false);
  poner(elegida());

  if (typeof __DEV__ !== 'undefined' && __DEV__) {
    window.__musica = {
      pistas,
      revisar,
      get sonando() { return sonando && { titulo: sonando.p.titulo, volumen: +sonando.a.volume.toFixed(2), pausada: sonando.a.paused, t: +sonando.a.currentTime.toFixed(1) }; },
      get objetivo() { return objetivo; },
      get quiere() { return quiere; },
    };
  }
}
