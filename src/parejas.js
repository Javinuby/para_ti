// Memory de parejas: fotos sobre una mesa de manualidades (tapete de corte verde)
// con lápiz, tijeras y cinta washi, huecos que se llenan de flores, rachas y pistas.
import { CATALOGO } from './dibujos.js';
import { $, el, estado, t, guardado, mezclar, confeti, reducir, gsap, alEntrar, diferirImg, rng } from './utiles.js';

const EMOJIS = ['💌', '🌹', '📷', '🧸', '☕', '🍂', '⭐', '🎁', '🎈', '🍓'];
const CINTAS = ['#f6c445', '#f08aa0', '#9db39a', '#8ec5d6'];

// dibujo del sello del dorso (cambia de una carta a otra)
const SELLOS = [
  (k) => CATALOGO.corazon({ tam: 34, seed: k + 5, relleno: 'solid', color: '#e4788f' }),
  (k) => CATALOGO.flor({ tam: 42, tallo: false, seed: k + 2, petalos: 8 }),
  (k) => CATALOGO.estrella({ tam: 38, seed: k + 3 }),
  (k) => CATALOGO.corazon({ tam: 34, seed: k + 9, relleno: 'hachure', color: '#8a2f45', borde: '#8a2f45' }),
];

// cosas de manualidades que descansan sobre la mesa
const OBJETOS = [
  { dibujo: () => CATALOGO.lapiz({ tam: 150, seed: 3 }), x: '101.5%', y: '46%', giro: 88 },
  { dibujo: () => CATALOGO.tijeras({ tam: 74, seed: 2 }), x: '5%', y: '100%', giro: -28 },
  { dibujo: () => CATALOGO.rollo({ tam: 56, seed: 5, color: '#f8c5d0' }), x: '95%', y: '-1%', giro: 14 },
  { dibujo: () => CATALOGO.boton({ tam: 24, seed: 3, color: '#f6c445' }), x: '9%', y: '-1.2%', giro: 0 },
  { dibujo: () => CATALOGO.boton({ tam: 20, seed: 8, color: '#8ec5d6' }), x: '88%', y: '101%', giro: 0 },
];

export function parejas() {
  const D = estado.D;
  const M = D.memory || {};
  const tablero = $('#memory-tablero');
  const mesa = $('.mesa');
  const conFotos = (M.ids || []).length >= 2;
  const base = conFotos
    ? M.ids.map((id) => ({ k: id, id }))
    : EMOJIS.slice(0, Math.min(M.parejas || 8, EMOJIS.length)).map((e) => ({ k: e, emoji: e }));
  const pieDe = (id) => D.fotos?.find((f) => f.id === id)?.pie || '';

  let abiertas = [];
  let bloqueo = false;
  let movs = 0;
  let aciertos = 0;
  let racha = 0;
  let partida = 0;
  let reloj = null;

  // ---------- objetos sobre la mesa y huecos de progreso ----------
  OBJETOS.forEach((o, i) => {
    const n = el('span', { class: 'mesa__objeto', 'aria-hidden': 'true' }, o.dibujo());
    n.style.left = o.x;
    n.style.top = o.y;
    mesa.append(n);
    gsap.set(n, { xPercent: -50, yPercent: -50, rotation: o.giro });
    if (!reducir) {
      gsap.from(n, { scale: 0.2, opacity: 0, duration: 0.8, delay: i * 0.12, ease: 'back.out(1.8)', scrollTrigger: { trigger: mesa, start: 'top 80%', once: true } });
    }
  });
  const progreso = el('div', { class: 'mesa__progreso', 'aria-label': 'Parejas encontradas' });
  tablero.before(progreso);

  const mejorTxt = () => {
    const mejor = guardado.leer('memory-mejor', null);
    $('#memory-mejor').textContent = mejor ? `Récord: ${mejor}` : '';
  };

  function dorso(k) {
    const d = el('span', { class: 'mcarta__dorso' },
      el('span', { class: 'mcarta__sello', 'aria-hidden': 'true' }, SELLOS[(k + (k >> 2) * 3) % SELLOS.length](k)));
    d.style.setProperty('--cinta', CINTAS[(k * 3 + (k >> 2)) % CINTAS.length]);
    d.style.setProperty('--cx', `${28 + ((k * 23) % 44)}%`);
    d.style.setProperty('--cr', `${((k % 5) - 2) * 3}deg`);
    d.dataset.tono = String(k % 3);
    return d;
  }

  function pista() {
    clearTimeout(reloj);
    if (reducir) return;
    reloj = setTimeout(() => {
      const libres = [...tablero.querySelectorAll('.mcarta:not(.volteada):not(.acertada)')];
      if (libres.length && !document.hidden && !bloqueo) {
        const caja = libres[Math.floor(Math.random() * libres.length)].parentElement;
        gsap.fromTo(caja, { rotation: '-=5' }, { rotation: '+=5', duration: 0.09, yoyo: true, repeat: 5, ease: 'sine.inOut' });
      }
      pista();
    }, 9000);
  }

  function nueva() {
    abiertas = []; bloqueo = false; movs = 0; aciertos = 0; racha = 0; partida++;
    $('#memory-movs').textContent = 'Movimientos: 0';
    $('#memory-final').hidden = true;
    $('#memory-nota').textContent = '';
    mejorTxt();
    progreso.replaceChildren(...base.map(() => el('span', { class: 'hueco' })));
    const r = rng(partida * 31 + 5);
    const baraja = mezclar([...base, ...base].map((c) => ({ ...c })));
    const cajas = baraja.map((c, k) => {
      const frente = el('span', { class: 'mcarta__frente' });
      if (c.id) {
        const img = el('img', { alt: '', 'data-foto': c.id, 'data-var': 't' });
        frente.append(img);
        diferirImg(img);
      } else {
        frente.textContent = c.emoji;
      }
      const b = el('button', { class: 'mcarta', type: 'button', 'aria-label': 'Carta boca abajo' }, dorso(k), frente);
      const caja = el('div', { class: 'mcarta-caja' }, b);
      caja.style.setProperty('--g', `${((r() - 0.5) * 7).toFixed(1)}deg`);
      caja.style.setProperty('--dx', `${((r() - 0.5) * 6).toFixed(1)}px`);
      caja.style.setProperty('--dy', `${((r() - 0.5) * 6).toFixed(1)}px`);
      b.addEventListener('click', () => { pista(); voltear(b, caja, c); });
      return caja;
    });
    tablero.replaceChildren(...cajas);
    pista();
    if (!reducir) {
      gsap.from(cajas, {
        opacity: 0, scale: 0.4, y: -90, rotation: () => (Math.random() - 0.5) * 70,
        duration: 0.65, stagger: 0.05, ease: 'back.out(1.6)', clearProps: 'opacity,scale,y,rotation,transform',
      });
    }
  }

  function chispas(caja) {
    if (reducir) return;
    const m = mesa.getBoundingClientRect();
    const c = caja.getBoundingClientRect();
    const cx = c.left - m.left + c.width / 2;
    const cy = c.top - m.top + c.height / 2;
    for (let i = 0; i < 7; i++) {
      const chispa = el('span', { class: 'chispa', 'aria-hidden': 'true' }, CATALOGO.destello({ tam: 10 + Math.random() * 10, seed: i + 1 }));
      chispa.style.left = `${cx}px`;
      chispa.style.top = `${cy}px`;
      mesa.append(chispa);
      const a = (Math.PI * 2 * i) / 7 + Math.random() * 0.6;
      const d = 34 + Math.random() * 34;
      gsap.fromTo(chispa, { x: 0, y: 0, scale: 0.3, opacity: 1 }, {
        x: Math.cos(a) * d, y: Math.sin(a) * d, scale: 1.1, opacity: 0, rotation: (Math.random() - 0.5) * 180,
        duration: 0.9, ease: 'power2.out', onComplete: () => chispa.remove(),
      });
    }
  }

  // un hueco de la fila de arriba se llena con una florecita
  function llenarHueco(n) {
    const hueco = progreso.children[n - 1];
    if (!hueco) return;
    const flor = CATALOGO.flor({ tam: 26, tallo: false, seed: 60 + n, petalos: 8 });
    hueco.classList.add('lleno');
    hueco.append(flor);
    if (!reducir) gsap.from(flor, { scale: 0, rotation: -120, duration: 0.7, ease: 'back.out(2.6)' });
  }

  function rachaTexto(n) {
    if (reducir) return;
    const g = el('span', { class: 'racha', 'aria-hidden': 'true', texto: n >= 4 ? `¡racha ×${n}, increíble!` : `¡racha ×${n}!` });
    mesa.append(g);
    gsap.fromTo(g, { y: 16, scale: 0.4, opacity: 0, rotation: -8 }, {
      y: -26, scale: 1, opacity: 1, rotation: -4, duration: 0.5, ease: 'back.out(2.4)',
      onComplete: () => gsap.to(g, { y: -60, opacity: 0, duration: 0.7, delay: 0.5, onComplete: () => g.remove() }),
    });
  }

  function voltear(b, caja, c) {
    if (bloqueo || b.classList.contains('volteada') || b.classList.contains('acertada')) return;
    b.classList.add('volteada');
    abiertas.push({ b, caja, c });
    if (abiertas.length < 2) return;
    movs += 1;
    $('#memory-movs').textContent = `Movimientos: ${movs}`;
    const [a, z] = abiertas;
    if (a.c.k === z.c.k) {
      abiertas = [];
      aciertos += 1;
      racha += 1;
      const n = aciertos;
      setTimeout(() => {
        [a, z].forEach((p, i) => {
          p.b.classList.add('acertada');
          p.b.setAttribute('aria-label', 'Pareja encontrada');
          const flor = el('span', { class: 'mcarta__flor', 'aria-hidden': 'true' }, CATALOGO.flor({ tam: 30, tallo: false, seed: 40 + i + n, petalos: 8 }));
          p.caja.append(flor);
          if (!reducir) gsap.from(flor, { scale: 0, rotation: -90, duration: 0.6, ease: 'back.out(2.4)' });
          chispas(p.caja);
          if (!reducir) gsap.fromTo(p.caja, { scale: 1 }, { scale: 1.1, duration: 0.18, yoyo: true, repeat: 1, ease: 'power1.inOut' });
        });
        llenarHueco(n);
        if (racha >= 2) rachaTexto(racha);
        const pie = a.c.id ? pieDe(a.c.id) : '';
        if (pie) $('#memory-nota').textContent = `✓ ${pie}`;
      }, 380);
      if (aciertos === base.length) setTimeout(ganar, 1400);
    } else {
      bloqueo = true;
      racha = 0;
      setTimeout(() => {
        if (!reducir) gsap.fromTo([a.caja, z.caja], { x: -5 }, { x: 0, duration: 0.5, ease: 'elastic.out(2.2,.3)' });
        a.b.classList.remove('volteada');
        z.b.classList.remove('volteada');
        abiertas = [];
        bloqueo = false;
      }, 950);
    }
  }

  function ganar() {
    clearTimeout(reloj);
    const mejor = guardado.leer('memory-mejor', null);
    if (!mejor || movs < mejor) guardado.escribir('memory-mejor', movs);
    mejorTxt();
    document.dispatchEvent(new Event('memory:ganado'));
    $('#memory-mensaje').textContent = t(M.mensaje || '¡Las has encontrado todas!') + `  (${movs} movimientos)`;
    const final = $('#memory-final');
    final.hidden = false;
    if (!reducir) {
      // ola de saltitos por todo el tablero
      gsap.to([...tablero.children], { y: -18, duration: 0.28, yoyo: true, repeat: 1, stagger: { each: 0.06, from: 'start' }, ease: 'power2.out' });
      gsap.from(final, { y: 40, opacity: 0, scale: 0.9, rotation: 4, duration: 0.7, delay: 0.5, ease: 'back.out(1.5)' });
    }
    final.scrollIntoView({ behavior: reducir ? 'auto' : 'smooth', block: 'center' });
    confeti({ cantidad: 170 });
  }

  $('#memory-otra').addEventListener('click', nueva);
  nueva();
  // el reparto de cartas se anima cuando la mesa entra en pantalla
  if (!reducir) {
    gsap.getTweensOf(tablero.children).forEach((tw) => tw.pause(0));
    alEntrar(tablero, () => gsap.getTweensOf(tablero.children).forEach((tw) => tw.play()), '0px 0px -20% 0px');
  }
}
