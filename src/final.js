// El final: una noche de papel recortado, estrellas, una constelación en forma de corazón,
// un campo de flores amarillas con luciérnagas y fuegos artificiales para pedir un deseo.
import { Fireworks } from 'fireworks-js';
import { CATALOGO, COLOR } from './dibujos.js';
import { $, $$, el, estado, t, reducir, gsap, ScrollTrigger, confeti, aviso, rng } from './utiles.js';

const NS = 'http://www.w3.org/2000/svg';
const sv = (tag, attrs = {}) => {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  return n;
};

// ---------- cielo estrellado (canvas) ----------
function cielo(escena) {
  const lienzo = $('#cielo');
  const ctx = lienzo.getContext('2d');
  const r = rng(2026);
  let estrellas = [];
  let estrellaFugaz = null;
  let ancho = 0;
  let alto = 0;
  let visible = false;
  let activo = false;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  function medir() {
    const rect = escena.getBoundingClientRect();
    ancho = rect.width;
    alto = rect.height;
    lienzo.width = ancho * dpr;
    lienzo.height = alto * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round((ancho * alto) / 3800);
    estrellas = Array.from({ length: n }, () => ({
      x: r() * ancho, y: r() * alto * 0.82, r: 0.4 + r() * 1.5,
      f: 0.6 + r() * 2, p: r() * 6.28, color: r() < 0.18 ? '#ffe9a8' : r() < 0.3 ? '#ffd0dc' : '#ffffff',
    }));
  }
  function pintar(ms) {
    ctx.clearRect(0, 0, ancho, alto);
    for (const e of estrellas) {
      const brillo = 0.45 + 0.55 * Math.sin(ms / 1000 * e.f + e.p) ** 2;
      ctx.globalAlpha = brillo;
      ctx.fillStyle = e.color;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.r, 0, 6.283);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (estrellaFugaz) {
      const s = estrellaFugaz;
      s.t += 1;
      const k = s.t / s.dur;
      const x = s.x0 + (s.x1 - s.x0) * k;
      const y = s.y0 + (s.y1 - s.y0) * k;
      const g = ctx.createLinearGradient(x, y, x - (s.x1 - s.x0) * 0.16, y - (s.y1 - s.y0) * 0.16);
      g.addColorStop(0, 'rgba(255,255,255,.95)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.strokeStyle = g;
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - (s.x1 - s.x0) * 0.16, y - (s.y1 - s.y0) * 0.16);
      ctx.stroke();
      if (s.t >= s.dur) estrellaFugaz = null;
    }
  }
  function bucle(ms) {
    if (!visible) { activo = false; return; }
    pintar(ms);
    requestAnimationFrame(bucle);
  }
  function arrancar() {
    if (activo || reducir) return;
    activo = true;
    requestAnimationFrame(bucle);
  }
  medir();
  pintar(0);
  if ('ResizeObserver' in window) new ResizeObserver(() => { medir(); pintar(performance.now()); }).observe(escena);
  new IntersectionObserver((es) => { visible = es[0].isIntersecting; if (visible) arrancar(); }).observe(escena);

  return {
    fugaz() {
      const desdeDerecha = Math.random() < 0.6;
      estrellaFugaz = {
        x0: desdeDerecha ? ancho * (0.7 + Math.random() * 0.25) : ancho * 0.05, y0: alto * (0.05 + Math.random() * 0.12),
        x1: desdeDerecha ? ancho * 0.2 : ancho * 0.7, y1: alto * (0.42 + Math.random() * 0.1), t: 0, dur: 55,
      };
      if (reducir) { pintar(performance.now()); return; }
      arrancar();
    },
  };
}

// ---------- constelación en forma de corazón ----------
function constelacion() {
  const svg = $('#constelacion');
  const D = estado.D;
  const W = 300;
  const H = 270;
  const puntos = [];
  const N = 15;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2 + 0.05;
    const x = 16 * Math.sin(a) ** 3;
    const y = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a));
    puntos.push([W / 2 + x * 8.4, 128 + y * 8.4]);
  }
  const d = puntos.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ') + ' Z';
  const linea = sv('path', { d, fill: 'none', stroke: 'rgba(255,233,168,.75)', 'stroke-width': 1.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
  svg.append(linea);
  const astros = puntos.map((p, i) => {
    const g = sv('g', { class: 'astro', transform: `translate(${p[0].toFixed(1)} ${p[1].toFixed(1)})` });
    g.append(sv('circle', { r: 9, fill: 'rgba(255,233,168,.18)' }), sv('circle', { r: i % 3 === 0 ? 3.6 : 2.6, fill: '#fff4cf' }));
    svg.append(g);
    return g;
  });
  // las dos estrellas del centro: ella y yo
  const dos = [[W / 2 - 24, 124, D.nombre], [W / 2 + 26, 136, D.firma]].map(([x, y, nombre], i) => {
    const g = sv('g', { class: 'astro astro--yo', transform: `translate(${x} ${y})` });
    g.append(sv('circle', { r: 13, fill: 'rgba(246,196,69,.28)' }), sv('circle', { r: 5, fill: '#ffd35c' }));
    if (nombre) {
      const tx = sv('text', { x: i ? 4 : -4, y: i ? 28 : -14, 'text-anchor': 'middle', class: 'constelacion__nombre' });
      tx.textContent = nombre;
      g.append(tx);
    }
    svg.append(g);
    return g;
  });
  const union = sv('path', { d: `M${W / 2 - 24} 124 Q ${W / 2} 118 ${W / 2 + 26} 136`, fill: 'none', stroke: 'rgba(246,196,69,.85)', 'stroke-width': 1.4, 'stroke-dasharray': '3 4', 'stroke-linecap': 'round' });
  svg.append(union);

  const largo = linea.getTotalLength();
  const cuando = gsap.timeline({ paused: true });
  if (reducir) { cuando.progress(1); } else {
    gsap.set(linea, { strokeDasharray: largo, strokeDashoffset: largo });
    gsap.set([...astros, ...dos], { opacity: 0, scale: 0, transformOrigin: 'center', svgOrigin: undefined });
    gsap.set(union, { opacity: 0 });
    cuando
      .to(astros, { opacity: 1, scale: 1, duration: 0.5, stagger: 0.12, ease: 'back.out(3)' }, 0)
      .to(linea, { strokeDashoffset: 0, duration: 2.1, ease: 'power1.inOut' }, 0.1)
      .to(dos, { opacity: 1, scale: 1, duration: 0.8, stagger: 0.3, ease: 'back.out(2.5)' }, 2.1)
      .to(union, { opacity: 1, duration: 0.8 }, 2.7);
  }
  return cuando;
}

// ---------- colinas de papel, flores y luciérnagas ----------
function campo(escena) {
  const colinas = $('.cierre__colinas');
  const capas = [
    { color: '#34194a', d: 'M0 90 C 60 40, 130 40, 190 70 C 250 98, 300 50, 360 40 L360 140 L0 140 Z', k: 0.35 },
    { color: '#24113a', d: 'M0 110 C 70 70, 140 96, 200 84 C 260 72, 310 86, 360 70 L360 140 L0 140 Z', k: 0.2 },
    { color: '#150a26', d: 'M0 124 C 80 98, 150 120, 220 108 C 280 98, 330 112, 360 104 L360 140 L0 140 Z', k: 0.08 },
  ];
  capas.forEach((c, i) => {
    const s = sv('svg', { class: `colina colina--${i}`, viewBox: '0 0 360 140', preserveAspectRatio: 'none', 'aria-hidden': 'true' });
    s.append(sv('path', { d: c.d, fill: c.color }));
    colinas.append(s);
    if (!reducir) {
      gsap.fromTo(s, { y: 36 * c.k * 3 }, { y: -10, ease: 'none', scrollTrigger: { trigger: escena, start: 'top bottom', end: 'bottom bottom', scrub: 0.6 } });
    }
  });
  // flores amarillas que brillan en la oscuridad
  const jardin = $('.cierre__flores');
  const r = rng(9);
  const lista = [[2, 90, 7], [15, 70, 12], [27, 110, 5], [70, 84, 8], [82, 118, 31], [93, 76, 13], [55, 64, 16]];
  lista.forEach(([x, w, seed], i) => {
    const f = el('div', { class: 'luz-flor' }, CATALOGO.flor({ tam: w, seed, petalos: 8 + (i % 3) }));
    f.style.left = `${x}%`;
    f.style.setProperty('--r', `${((r() - 0.5) * 16).toFixed(1)}deg`);
    jardin.append(f);
    if (!reducir) {
      gsap.from(f.firstElementChild, {
        scale: 0.1, transformOrigin: '50% 100%', duration: 1.4, delay: i * 0.12, ease: 'back.out(1.7)',
        scrollTrigger: { trigger: escena, start: 'top 45%', once: true },
      });
    }
  });
  // luciérnagas
  for (let i = 0; i < 16; i++) {
    const l = el('span', { class: 'luciernaga', 'aria-hidden': 'true' });
    l.style.left = `${r() * 100}%`;
    l.style.bottom = `${6 + r() * 38}%`;
    l.style.animationDelay = `${-r() * 5}s`;
    jardin.append(l);
    if (!reducir) {
      gsap.to(l, { x: () => (r() - 0.5) * 90, y: () => (r() - 0.5) * 70, duration: 4 + r() * 4, repeat: -1, yoyo: true, ease: 'sine.inOut', delay: -r() * 4 });
    }
  }
}

function dividirPalabras(nodo) {
  const palabras = nodo.textContent.trim().split(/\s+/);
  nodo.textContent = '';
  return palabras.map((p, i) => {
    const sp = el('span', { class: 'palabra' }, p);
    nodo.append(sp, i < palabras.length - 1 ? ' ' : '');
    return sp;
  });
}

export function cierre() {
  const seccion = $('#cierre');
  if (!seccion) return;
  const D = estado.D;
  const escena = $('.cierre__escena', seccion);

  // fechas bajo la luna
  const [y, m, d] = D.fecha.split('-').map(Number);
  const anios = Math.max(1, Math.round((Date.now() - new Date(y, m - 1, d)) / (365.25 * 864e5)));
  const f2 = (n) => String(n).padStart(2, '0');
  $('#cierre-fechas').textContent = `${f2(d)} · ${f2(m)} · ${y}   ✦   ${f2(d)} · ${f2(m)} · ${y + anios}`;

  const cieloApi = cielo(escena);
  const hilo = constelacion();
  campo(escena);

  const palabras = dividirPalabras($('.cierre__mensaje', seccion));
  const resto = $$('.cierre__firma, #btn-deseo', seccion);
  if (!reducir) {
    gsap.set(palabras, { opacity: 0, y: 26 });
    gsap.set(resto, { opacity: 0, y: 14 });
  }
  ScrollTrigger.create({
    trigger: seccion, start: 'top 55%', once: true,
    onEnter: () => {
      hilo.play();
      if (reducir) return;
      gsap.to(palabras, { opacity: 1, y: 0, duration: 0.9, stagger: 0.14, ease: 'power3.out', delay: 3.2 });
      gsap.to(resto, { opacity: 1, y: 0, duration: 0.9, stagger: 0.25, ease: 'power3.out', delay: 3.2 + palabras.length * 0.14 });
      setTimeout(() => cieloApi.fugaz(), 1800);
    },
  });

  // fuegos artificiales (solo se ponen en marcha al pedir el deseo)
  let fuegos = null;
  const deseo = $('#btn-deseo');
  deseo?.addEventListener('click', () => {
    cieloApi.fugaz();
    aviso('Cierra los ojos… y pide un deseo ✨');
    if (!fuegos) {
      fuegos = new Fireworks($('#fuegos'), {
        autoresize: true, opacity: 0.5, acceleration: 1.04, friction: 0.97, gravity: 1.6, particles: 70,
        explosion: 6, intensity: 0, flickering: 45, lineStyle: 'round', traceLength: 3, traceSpeed: 9,
        hue: { min: 20, max: 62 }, brightness: { min: 55, max: 85 }, decay: { min: 0.014, max: 0.028 },
        delay: { min: 25, max: 45 }, rocketsPoint: { min: 15, max: 85 },
        lineWidth: { explosion: { min: 1, max: 3 }, trace: { min: 1, max: 2 } },
        mouse: { click: false, move: false, max: 1 }, sound: { enabled: false },
      });
      fuegos.start();
    }
    fuegos.launch(reducir ? 1 : 5);
    setTimeout(() => confeti({ y: innerHeight * 0.55, cantidad: 90 }), 900);
  });
}
