// Detalles con vida: guirnaldas que se mecen, mariposas que vuelan, pétalos que caen
// y trazos que se dibujan solos. Se usan en el candado y en la portada.
import { gsap, el, rng, reducir } from './utiles.js';
import { CATALOGO } from './dibujos.js';

// Dibuja un trazo "a mano" poco a poco (para subrayados y flechas)
export function trazar(svg, { delay = 0, duracion = 1.2 } = {}) {
  if (reducir) return;
  const trazos = [...svg.querySelectorAll('path')];
  trazos.forEach((p) => {
    const largo = p.getTotalLength ? p.getTotalLength() : 0;
    p.style.strokeDasharray = largo;
    p.style.strokeDashoffset = largo;
  });
  gsap.to(trazos, { strokeDashoffset: 0, duration: duracion, delay, ease: 'power1.inOut', stagger: duracion / (trazos.length * 2) });
}

// Guirnalda de banderines que se mece
export function colgarGuirnalda(contenedor, { tam = 520, seed = 3, banderines = 8, delay = 0.3 } = {}) {
  const svg = CATALOGO.guirnalda({ tam, seed, banderines });
  svg.removeAttribute('height');
  svg.style.width = '100%';
  svg.style.maxWidth = `${tam}px`;
  svg.style.height = 'auto';
  contenedor.append(svg);
  const banderas = [...svg.querySelectorAll('.banderin')];
  banderas.forEach((b) => gsap.set(b, { svgOrigin: `${b.dataset.px} ${b.dataset.py}` }));
  if (reducir) return svg;
  banderas.forEach((b, i) => {
    gsap.fromTo(b, { rotation: (Math.random() - 0.5) * 70 }, {
      rotation: 0, duration: 1.5, delay: delay + i * 0.09, ease: 'elastic.out(1,.32)',
      onComplete: () => gsap.to(b, { rotation: i % 2 ? 4.5 : -4.5, duration: 1.7 + (i % 3) * 0.45, yoyo: true, repeat: -1, ease: 'sine.inOut' }),
    });
  });
  return svg;
}

// Mariposas que revolotean por el contenedor
export function mariposas(contenedor, cuantas = 3, { seed = 5 } = {}) {
  const r = rng(seed);
  const paletas = [['#f8a5b8', '#8a2f45', '#ffe9a8'], ['#ffd36b', '#8a5a12', '#fff4cf'], ['#bfe0f4', '#2f5a8a', '#ffffff'], ['#d8c5f2', '#5a3a8a', '#fff0c2']];
  for (let i = 0; i < cuantas; i++) {
    const [c, b, d] = paletas[i % paletas.length];
    const svg = CATALOGO.mariposa({ tam: 32 + r() * 14, seed: i * 7 + 1, color: c, borde: b, dentro: d });
    const m = el('div', { class: 'mariposa-vuelo' }, svg);
    contenedor.append(m);
    const W = () => contenedor.clientWidth || innerWidth;
    const H = () => contenedor.clientHeight || innerHeight;
    gsap.set(m, { x: r() * W(), y: 60 + r() * H() * 0.6, xPercent: -50, yPercent: -50 });
    if (reducir) continue;
    gsap.to(svg.querySelectorAll('.ala'), { scaleX: 0.22, svgOrigin: '40 30', duration: 0.13 + r() * 0.05, yoyo: true, repeat: -1, ease: 'sine.inOut' });
    const volar = () => {
      const x = 24 + r() * (W() - 48);
      const y = 50 + r() * (H() - 140);
      const dx = x - gsap.getProperty(m, 'x');
      gsap.to(m, { x, y, duration: 4 + r() * 4, ease: 'sine.inOut', onComplete: volar });
      gsap.to(m, { rotation: Math.max(-35, Math.min(35, dx / 6)), duration: 1.4, ease: 'sine.out', overwrite: 'auto' });
    };
    setTimeout(volar, r() * 1500);
  }
}

// Pétalos amarillos que caen despacio
export function petalos(contenedor, cuantos = 9, { seed = 3 } = {}) {
  if (reducir) return;
  const r = rng(seed);
  for (let i = 0; i < cuantos; i++) {
    const svg = CATALOGO.petalo({ tam: 9 + r() * 10, seed: i + 1 });
    const p = el('div', { class: 'petalo-cae' }, svg);
    contenedor.append(p);
    const alto = () => (contenedor.clientHeight || innerHeight) + 50;
    gsap.set(p, { x: r() * (contenedor.clientWidth || innerWidth), y: -30 });
    gsap.to(p, { y: alto(), duration: 11 + r() * 8, ease: 'none', repeat: -1, delay: -r() * 14 });
    gsap.to(svg, { x: (r() - 0.5) * 70, rotation: (r() - 0.5) * 400, duration: 2.5 + r() * 2.5, yoyo: true, repeat: -1, ease: 'sine.inOut' });
  }
}
