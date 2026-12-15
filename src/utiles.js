// Utilidades compartidas: DOM, progreso guardado, avisos, ventanas, confeti y fotos.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);
// por defecto gsap va a cámara lenta si hay tirones, y lo que aparece con un fundido se queda invisible
gsap.ticker.lagSmoothing(0);
export { gsap, ScrollTrigger };
// solo en la versión de depuración: permite acelerar las animaciones al probar
if (typeof __DEV__ !== 'undefined' && __DEV__) { window.__gsap = gsap; window.__ST = ScrollTrigger; }

const NS = 'http://www.w3.org/2000/svg';
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const reducir = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const sinTildes = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '');
export const normalizar = (s) => sinTildes(String(s).toLowerCase()).replace(/[^a-z0-9]/g, '');

// Datos descifrados y función para pedir fotos/música (los pone app.js al arrancar)
export const estado = { D: null, media: null };
export const foto = (id, variante) => estado.media(`${id}.${variante}.bin`, 'image/jpeg');
export const t = (s) => String(s ?? '').replaceAll('{nombre}', estado.D?.nombre || '');

// ---------- utilidades de DOM ----------
export function el(tag, props = {}, ...hijos) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === false || v == null) continue;
    if (k === 'class') n.className = v;
    else if (k === 'texto') n.textContent = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v === true ? '' : v);
  }
  for (const h of hijos.flat()) n.append(h?.nodeType ? h : document.createTextNode(h ?? ''));
  return n;
}
export function s(tag, props = {}, ...hijos) {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(props)) if (v != null) n.setAttribute(k, v);
  for (const h of hijos.flat()) n.append(h?.nodeType ? h : document.createTextNode(h ?? ''));
  return n;
}
export function icono(id, clase = '') {
  const svg = s('svg', { class: `icono ${clase}`.trim(), 'aria-hidden': 'true' });
  svg.append(s('use', { href: `#${id}` }));
  return svg;
}
export const camino = (obj, ruta) => ruta.split('.').reduce((o, k) => o?.[k], obj);
export const mezclar = (a) => {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
// aleatorio con semilla (para que los dibujos y colocaciones sean siempre iguales)
export const rng = (semilla = 1) => {
  let x = semilla >>> 0 || 1;
  return () => {
    x ^= x << 13; x >>>= 0;
    x ^= x >>> 17;
    x ^= x << 5; x >>>= 0;
    return x / 4294967296;
  };
};
export const fechaLarga = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
};

// ---------- progreso guardado (en este dispositivo) ----------
export const guardado = {
  leer(k, def) {
    try {
      const v = localStorage.getItem('an.' + k);
      return v == null ? def : JSON.parse(v);
    } catch { return def; }
  },
  escribir(k, v) {
    try { localStorage.setItem('an.' + k, JSON.stringify(v)); } catch { /* sin almacenamiento: no pasa nada */ }
  },
};

// ---------- avisos, capas y confirmaciones ----------
export function aviso(texto) {
  const n = el('div', { class: 'aviso', texto });
  $('#avisos').append(n);
  setTimeout(() => n.remove(), 3900);
}

let capaActual = null;
export function abrirCapa(clase, contenido, { alCerrar, teclas, cerrable = true } = {}) {
  cerrarCapa();
  const capa = el('div', { class: `capa ${clase}`, role: 'dialog', 'aria-modal': 'true' }, contenido);
  if (cerrable) {
    capa.append(el('button', { class: 'chapa capa__cerrar', type: 'button', 'aria-label': 'Cerrar', onclick: cerrarCapa }, icono('i-cerrar')));
    capa.addEventListener('click', (e) => { if (e.target === capa) cerrarCapa(); });
  }
  document.body.append(capa);
  document.body.classList.add('con-capa');
  capaActual = { capa, alCerrar, teclas, previo: document.activeElement };
  return capa;
}
export function cerrarCapa() {
  if (!capaActual) return;
  const { capa, alCerrar, previo } = capaActual;
  capaActual = null;
  capa.remove();
  document.body.classList.remove('con-capa');
  alCerrar?.();
  previo?.focus?.({ preventScroll: true });
}
document.addEventListener('keydown', (e) => {
  if (!capaActual) return;
  if (e.key === 'Escape') cerrarCapa();
  else capaActual.teclas?.(e);
});

export function confirmar({ titulo, texto, si = 'Sí', no = 'Ahora no' }) {
  return new Promise((resolver) => {
    let hecho = false;
    const fin = (v) => {
      if (hecho) return;
      hecho = true;
      cerrarCapa();
      resolver(v);
    };
    const dialogo = el('div', { class: 'dialogo' },
      el('h3', { texto: titulo }),
      el('p', { texto }),
      el('div', { class: 'dialogo__botones' },
        el('button', { class: 'btn', type: 'button', texto: si, onclick: () => fin(true) }),
        el('button', { class: 'btn btn--suave', type: 'button', texto: no, onclick: () => fin(false) })));
    abrirCapa('capa--dialogo', dialogo, { alCerrar: () => { if (!hecho) { hecho = true; resolver(false); } } });
  });
}

// ---------- confeti de corazones, flores y papelitos ----------
const CORAZON = typeof Path2D === 'function'
  ? new Path2D('M12 21s-7.5-4.6-9.6-9.2C.9 8.4 2.7 4.5 6.4 4.5c2.1 0 3.8 1.2 5.6 3.3 1.8-2.1 3.5-3.3 5.6-3.3 3.7 0 5.5 3.9 4 7.3C19.5 16.4 12 21 12 21z')
  : null;
function florCanvas(c, r) {
  c.fillStyle = '#f6c445';
  for (let i = 0; i < 6; i++) {
    c.save();
    c.rotate((i * Math.PI) / 3);
    c.beginPath();
    c.ellipse(0, -r * 0.62, r * 0.36, r * 0.55, 0, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }
  c.fillStyle = '#7a4412';
  c.beginPath();
  c.arc(0, 0, r * 0.3, 0, Math.PI * 2);
  c.fill();
}
export function confeti({ x = innerWidth / 2, y = innerHeight * 0.38, cantidad = 110 } = {}) {
  if (reducir) return;
  const lienzo = el('canvas', { class: 'confeti' });
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  lienzo.width = innerWidth * dpr;
  lienzo.height = innerHeight * dpr;
  document.body.append(lienzo);
  const c = lienzo.getContext('2d');
  c.scale(dpr, dpr);
  const colores = ['#e4788f', '#8a2f45', '#f6c445', '#9db39a', '#f4cdd5', '#fffdf6'];
  const piezas = Array.from({ length: cantidad }, () => {
    const q = Math.random();
    return {
      x, y,
      vx: (Math.random() - 0.5) * 15,
      vy: -Math.random() * 13 - 4,
      g: 0.3 + Math.random() * 0.12,
      giro: Math.random() * 6.28,
      vg: (Math.random() - 0.5) * 0.35,
      tam: 8 + Math.random() * 9,
      color: colores[Math.floor(Math.random() * colores.length)],
      forma: q < 0.4 && CORAZON ? 'c' : q < 0.62 ? 'f' : 'p',
    };
  });
  const inicio = performance.now();
  (function cuadro(ahora) {
    c.clearRect(0, 0, innerWidth, innerHeight);
    let vivas = 0;
    for (const p of piezas) {
      p.vy += p.g; p.vx *= 0.992; p.x += p.vx; p.y += p.vy; p.giro += p.vg;
      if (p.y < innerHeight + 30) vivas++;
      c.save();
      c.translate(p.x, p.y);
      c.rotate(p.giro);
      c.fillStyle = p.color;
      if (p.forma === 'c') {
        const k = (p.tam / 24) * 1.5;
        c.scale(k, k);
        c.translate(-12, -12);
        c.fill(CORAZON);
      } else if (p.forma === 'f') {
        florCanvas(c, p.tam * 0.8);
      } else {
        c.fillRect(-p.tam / 2, -p.tam / 3, p.tam, p.tam * 0.6);
      }
      c.restore();
    }
    if (vivas && ahora - inicio < 5500) requestAnimationFrame(cuadro);
    else lienzo.remove();
  })(inicio);
}
export const confetiDesde = (nodo, cantidad = 70) => {
  const r = nodo.getBoundingClientRect();
  confeti({ x: r.left + r.width / 2, y: r.top + r.height / 2, cantidad });
};

// ---------- aparición al hacer scroll ----------
const observadorAparecer = 'IntersectionObserver' in window
  ? new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('visto'); observadorAparecer.unobserve(e.target); }
  }), { threshold: 0.12, rootMargin: '0px 0px -6% 0px' })
  : null;
export const aparecer = (n) => (observadorAparecer ? observadorAparecer.observe(n) : n.classList.add('visto'));

// ---------- carga perezosa de fotos ----------
export function cargarImg(img) {
  const id = img.dataset.foto;
  if (!id) return;
  foto(id, img.dataset.var || 't')
    .then((url) => {
      img.addEventListener('load', () => img.classList.add('cargada'), { once: true });
      img.src = url;
    })
    .catch(() => { img.alt = '(no se pudo cargar la foto)'; });
}
const observadorImg = 'IntersectionObserver' in window
  ? new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { cargarImg(e.target); observadorImg.unobserve(e.target); }
  }), { rootMargin: '500px' })
  : null;
export const diferirImg = (img) => (observadorImg ? observadorImg.observe(img) : cargarImg(img));
export const marcadorFoto = (texto = 'Aquí irá una foto') => el('div', { class: 'foto-vacia' }, icono('i-camara'), el('span', { texto }));

// ---------- ejecutar algo una sola vez cuando un elemento entra en pantalla ----------
export function alEntrar(nodo, fn, margen = '0px 0px -15% 0px') {
  if (!('IntersectionObserver' in window)) { fn(); return; }
  const o = new IntersectionObserver((es) => {
    if (es.some((e) => e.isIntersecting)) { o.disconnect(); fn(); }
  }, { rootMargin: margen });
  o.observe(nodo);
}
