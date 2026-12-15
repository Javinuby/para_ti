// La "escena": hojas de papel con bordes rotos, dibujos en los márgenes con parallax,
// títulos subrayados a rotulador y la entrada de la portada.
import { annotate } from 'rough-notation';
import { $, $$, el, rng, reducir, gsap, ScrollTrigger } from './utiles.js';
import { CATALOGO } from './dibujos.js';

// ---------- bordes de papel roto / cortado con tijeras de picos ----------
function borde(tipo, semilla) {
  const r = rng(semilla);
  const picos = tipo === 'picos';
  const n = picos ? 76 : 38;
  const amp = picos ? 7 : 12;
  const alturas = [];
  let y = amp / 2;
  for (let i = 0; i <= n; i++) {
    if (picos) y = i % 2 ? amp : 1;
    else y = Math.max(1, Math.min(amp, y * 0.5 + r() * amp * 0.62));
    alturas.push(y);
  }
  const arriba = alturas.map((h, i) => `${((i / n) * 100).toFixed(2)}% ${h.toFixed(1)}px`);
  const abajo = alturas.map((h, i) => `${((i / n) * 100).toFixed(2)}% calc(100% - ${(picos ? h : 1 + r() * amp * 0.9).toFixed(1)}px)`).reverse();
  return `polygon(${[...arriba, ...abajo].join(',')})`;
}

function papeles() {
  $$('[data-papel]').forEach((sec, i) => {
    const r = rng(i * 97 + 13);
    const caja = el('div', { class: 'papel-caja', 'aria-hidden': 'true' }, el('div', { class: `papel papel--${sec.dataset.papel}` }));
    sec.style.setProperty('--borde', borde(sec.dataset.borde || 'roto', i * 31 + 7));
    caja.style.setProperty('--rot', `${((r() - 0.5) * 0.8).toFixed(2)}deg`);
    sec.prepend(caja);
  });
}

// ---------- dibujos sueltos por los márgenes ----------
// x, y: posición dentro de la hoja · w: ancho · r: giro · d: "profundidad" para el parallax
const ADORNOS = {
  portada: [
    { t: 'flor', x: '-12%', y: '80%', w: 140, r: -14, d: 0.3, o: { seed: 3 } },
    { t: 'flor', x: '79%', y: '82%', w: 150, r: 12, d: 0.4, o: { seed: 8, petalos: 10 } },
    { t: 'flor', x: '60%', y: '92%', w: 100, r: -6, d: 0.2, o: { seed: 21, petalos: 8 } },
    { t: 'destello', x: '8%', y: '12%', w: 30, r: 0, d: 1.1, o: { seed: 4 }, brilla: true },
    { t: 'destello', x: '86%', y: '20%', w: 24, r: 0, d: 0.8, o: { seed: 6 }, brilla: true },
    { t: 'corazon', x: '4%', y: '40%', w: 38, r: -16, d: 1.2, o: { seed: 5 } },
    { t: 'corazon', x: '90%', y: '48%', w: 30, r: 14, d: 0.7, o: { seed: 7, relleno: 'solid' } },
    { t: 'ramita', x: '-14%', y: '58%', w: 120, r: -30, d: 0.5, o: { seed: 2 } },
  ],
  album: [
    { t: 'flor', x: '-9%', y: '-1%', w: 120, r: -18, d: 0.5, o: { seed: 11 } },
    { t: 'corazon', x: '84%', y: '1.2%', w: 40, r: 12, d: 1, o: { seed: 12 } },
    { t: 'flecha', x: '68%', y: '13.6%', w: 80, r: 24, d: 0.6, o: { seed: 4 } },
    { nota: 'mira qué guapos', x: '40%', y: '13%', r: 5, d: 0.6 },
    { t: 'espiral', x: '-6%', y: '26%', w: 70, r: 20, d: 1.3, o: { seed: 2, color: '#e4788f' } },
    { t: 'ramita', x: '84%', y: '38%', w: 110, r: 80, d: 0.8, o: { seed: 5 } },
    { cinta: true, x: '-4%', y: '47%', w: 110, r: -62, color: 'rosa' },
    { t: 'estrella', x: '88%', y: '55%', w: 40, r: 12, d: 1.1, o: { seed: 9 }, brilla: true },
    { nota: 'este día fue perfecto', x: '3%', y: '64%', r: -5, d: 0.7 },
    { t: 'flor', x: '82%', y: '78%', w: 118, r: 16, d: 0.4, o: { seed: 14, petalos: 8 } },
    { t: 'puntos', x: '10%', y: '86%', w: 100, r: -8, d: 0.9, o: { seed: 3 } },
    { t: 'corazon', x: '-3%', y: '93%', w: 36, r: -10, d: 1.2, o: { seed: 15, relleno: 'solid' } },
  ],
  carta: [
    { t: 'flor', x: '-10%', y: '62%', w: 130, r: -12, d: 0.4, o: { seed: 17 } },
    { t: 'flor', x: '80%', y: '3%', w: 110, r: 18, d: 0.6, o: { seed: 19, petalos: 8 } },
    { t: 'corazon', x: '8%', y: '8%', w: 40, r: -12, d: 1, o: { seed: 20 } },
    { t: 'destello', x: '84%', y: '70%', w: 28, r: 0, d: 0.9, o: { seed: 2 }, brilla: true },
    { t: 'onda', x: '58%', y: '82%', w: 100, r: -4, d: 0.7, o: { seed: 4 } },
  ],
  razones: [
    { t: 'ramita', x: '-12%', y: '2%', w: 140, r: 20, d: 0.5, o: { seed: 7 } },
    { t: 'flor', x: '82%', y: '0%', w: 100, r: 14, d: 0.7, o: { seed: 22, petalos: 8 } },
    { t: 'corazon', x: '88%', y: '34%', w: 34, r: 12, d: 1.2, o: { seed: 23 } },
    { t: 'estrella', x: '-1%', y: '40%', w: 36, r: -10, d: 1, o: { seed: 24 }, brilla: true },
    { cinta: true, x: '60%', y: '-1.4%', w: 100, r: 4, color: 'mostaza' },
  ],
  juego: [
    { t: 'flor', x: '-11%', y: '0.5%', w: 118, r: -14, d: 0.5, o: { seed: 41 } },
    { t: 'mariposa', x: '86%', y: '2%', w: 54, r: 12, d: 1, o: { seed: 4 } },
    { t: 'estrella', x: '-2%', y: '42%', w: 36, r: -10, d: 1, o: { seed: 42 }, brilla: true },
    { nota: 'tú puedes', x: '66%', y: '96%', r: -4, d: 0.6 },
    { t: 'flor', x: '86%', y: '78%', w: 108, r: 14, d: 0.4, o: { seed: 43, petalos: 8 } },
    { t: 'ramita', x: '-10%', y: '88%', w: 100, r: 20, d: 0.8, o: { seed: 6 } },
  ],
  memory: [
    { t: 'flor', x: '-12%', y: '1%', w: 120, r: -14, d: 0.5, o: { seed: 25 } },
    { t: 'destello', x: '88%', y: '12%', w: 30, r: 0, d: 1, o: { seed: 26 }, brilla: true },
    { nota: '¡a por todas!', x: '58%', y: '89%', r: -4, d: 0.6 },
    { t: 'ramita', x: '84%', y: '82%', w: 110, r: -70, d: 0.7, o: { seed: 9 } },
    { t: 'corazon', x: '2%', y: '91%', w: 34, r: -14, d: 1.2, o: { seed: 27 } },
  ],
  vales: [
    { t: 'flor', x: '82%', y: '-1%', w: 112, r: 16, d: 0.5, o: { seed: 28 } },
    { t: 'corazon', x: '2%', y: '5%', w: 36, r: -12, d: 1.1, o: { seed: 29 } },
    { t: 'espiral', x: '88%', y: '45%', w: 56, r: 10, d: 1.2, o: { seed: 3, color: '#8a2f45' } },
    { t: 'estrella', x: '-2%', y: '62%', w: 38, r: -8, d: 0.9, o: { seed: 30 }, brilla: true },
    { t: 'flor', x: '-10%', y: '88%', w: 110, r: -16, d: 0.4, o: { seed: 31, petalos: 8 } },
  ],
  yinkana: [
    { t: 'flecha', x: '74%', y: '3%', w: 90, r: 4, d: 0.6, o: { seed: 8 } },
    { t: 'puntos', x: '4%', y: '90%', w: 120, r: -6, d: 0.9, o: { seed: 5 } },
    { t: 'estrella', x: '88%', y: '88%', w: 36, r: 10, d: 1, o: { seed: 32 }, brilla: true },
  ],
};

function crearAdorno(a, i) {
  let nodo;
  if (a.t) {
    nodo = CATALOGO[a.t]({ tam: a.w, ...(a.o || {}) });
  } else if (a.nota) {
    nodo = el('span', { class: 'decor__nota', texto: a.nota });
  } else if (a.cinta) {
    nodo = el('span', { class: `cinta cinta--suelta cinta--${a.color || 'mostaza'}` });
    nodo.style.width = `${a.w || 90}px`;
  }
  const caja = el('div', { class: 'decor__item' }, nodo);
  caja.style.left = a.x;
  caja.style.top = a.y;
  caja.style.setProperty('--r', `${a.r || 0}deg`);
  caja.dataset.d = a.d ?? 0.6;
  caja.dataset.i = i;
  if (a.brilla) caja.dataset.brilla = '1';
  if (a.t === 'flor') caja.dataset.crece = '1';
  return caja;
}

function decorar() {
  Object.entries(ADORNOS).forEach(([id, lista]) => {
    const sec = document.getElementById(id);
    if (!sec) return;
    const capa = el('div', { class: 'decor', 'aria-hidden': 'true' }, lista.map(crearAdorno));
    sec.prepend(capa);

    $$('.decor__item', capa).forEach((it) => {
      const d = parseFloat(it.dataset.d);
      const giro = parseFloat(it.style.getPropertyValue('--r')) || 0;
      gsap.set(it, { rotation: giro });
      const interior = it.firstElementChild;
      if (reducir) return;

      // crece al aparecer
      gsap.from(interior, {
        scale: it.dataset.crece ? 0.15 : 0.3, opacity: 0, rotation: it.dataset.crece ? -6 : -20,
        transformOrigin: it.dataset.crece ? '50% 100%' : '50% 50%',
        duration: 1.1, ease: 'back.out(1.7)',
        scrollTrigger: { trigger: it, start: 'top 94%', once: true },
      });
      // parallax suave con el scroll
      gsap.fromTo(it, { y: 55 * d }, {
        y: -55 * d, ease: 'none',
        scrollTrigger: { trigger: sec, start: 'top bottom', end: 'bottom top', scrub: 0.8 },
      });
      // las estrellas brillan
      if (it.dataset.brilla) {
        gsap.to(interior, { scale: 1.25, rotation: 20, duration: 1.2 + (it.dataset.i % 3) * 0.4, yoyo: true, repeat: -1, ease: 'sine.inOut' });
      }
    });
  });
}

// ---------- títulos subrayados con rotulador ----------
function titulos() {
  $$('.titulo-seccion').forEach((h) => {
    const marca = el('span', { class: 'marca' });
    while (h.firstChild) marca.append(h.firstChild);
    h.append(marca);
    h._marca = marca;
  });
  const pintar = () => $$('.titulo-seccion').forEach((h) => {
    if (h._nota) return;
    const a = annotate(h._marca, { type: 'highlight', color: 'rgba(246,196,69,.72)', multiline: true, iterations: 1, animationDuration: reducir ? 0 : 900, padding: [1, 5], animate: !reducir });
    h._nota = a;
    ScrollTrigger.create({ trigger: h, start: 'top 88%', once: true, onEnter: () => a.show() });
  });
  // los textos dependen de la tipografía: esperamos a que cargue para medir bien
  (document.fonts?.ready || Promise.resolve()).then(pintar);
}

// ---------- entrada de la portada ----------
function portadaEscena() {
  if (reducir) return;
  gsap.from('.portada .etiqueta-maquina, .portada__titulo, .portada__foto, .contador, .portada__bajar', {
    // sin fundido: la portada tiene que verse aunque el móvil no llegue a animar nada
    y: 34, duration: 1, stagger: 0.14, ease: 'power3.out', delay: 0.25,
  });
}

export function montarEscena() {
  papeles();
  decorar();
  titulos();
  portadaEscena();
  const recalcular = () => ScrollTrigger.refresh();
  (document.fonts?.ready || Promise.resolve()).then(recalcular);
  addEventListener('load', recalcular, { once: true });
  setTimeout(recalcular, 1200);
}
