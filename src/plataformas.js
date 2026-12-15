// "El camino de las flores": un plataformas para llevar a ella hasta él.
// Teclado en ordenador, joystick y botón en móvil. Las razones doradas que se encuentran
// por el camino caen dentro del tarro de las razones.
import { CATALOGO } from './dibujos.js';
import { $, el, s, estado, t, guardado, aviso, confeti, reducir, rng } from './utiles.js';
import { NIVEL, SUELO, razonesDoradas } from './nivel.js';
import { C, VW, VH, crearMundo, paso } from './fisica.js';
import { crearSprites, CORAZON } from './sprites.js';
import { leerDorada } from './frasco.js';

const PASO = 1 / 60;
const TECLAS = {
  ArrowLeft: 'izq', KeyA: 'izq', ArrowRight: 'der', KeyD: 'der',
  ArrowUp: 'salto', KeyW: 'salto', Space: 'salto', KeyZ: 'salto', KeyX: 'salto',
};
const vibrar = (ms) => { try { if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(ms); } catch { /* sin vibración */ } };

export function plataformas() {
  const D = estado.D;
  const seccion = $('#juego');
  if (!seccion) return;
  if (!D.juego) {
    seccion.remove();
    $('#razones-doradas')?.setAttribute('hidden', '');
    $('#indice a[href="#juego"]')?.parentElement?.remove();
    return;
  }
  const J = D.juego;
  const textos = razonesDoradas(D);
  const total = textos.length; // la última la da él al llegar; las demás están escondidas
  const escondidas = Math.max(0, Math.min(total - 1, NIVEL.doradas.length));
  const firma = D.firma || 'mí';

  const lienzo = $('#juego-lienzo');
  const ctx = lienzo.getContext('2d');
  const marco = $('#juego-marco');
  const pantalla = $('#juego-pantalla');
  const mandos = $('#juego-mandos');
  const ayuda = $('#juego-ayuda');

  // ---------- estado ----------
  let mundo;
  let S = null;
  let PRact = 0;
  let escala = 1;
  let modo = 'inicio'; // inicio | jugando | pausa | fin
  let tactil = matchMedia('(pointer: coarse)').matches;
  let cam = 0;
  let tiempo = 0;
  let deforma = 0;
  let destello = 0;
  let recogidas = 0;
  let particulas = [];
  let flotantes = [];
  const teclas = { izq: false, der: false, salto: false };
  const joy = { eje: 0, arriba: false };
  let botonSalto = false;
  let enPantalla = false;
  let girado = false; // en móvil con la rotación bloqueada: giramos nosotros el juego 90º
  const faltaGirar = () => tactil && enPantalla && !girado && innerHeight > innerWidth;

  const encontradas = () => new Set(guardado.leer('razones-doradas', []).filter((j) => j < total));
  const objetivoCamara = () => {
    const p = mundo.p;
    return Math.max(0, Math.min(NIVEL.ancho - VW, p.x - VW * 0.45 + p.mira * 36 * Math.min(1, Math.abs(p.vx) / C.VEL)));
  };
  function nuevoMundo() {
    mundo = crearMundo(NIVEL, { omitir: encontradas(), maxDoradas: escondidas });
    recogidas = 0;
    particulas = [];
    flotantes = [];
    cam = objetivoCamara();
    hudFlores();
  }

  // ---------- adornos fijos del suelo (siempre los mismos) ----------
  const deco = [];
  {
    const r = rng(4242);
    const fuera = (x) => NIVEL.carteles.some((c) => Math.abs(c.x - x) < 36) || NIVEL.muelles.some((m) => Math.abs(m.x - x) < 34)
      || NIVEL.banderas.some((b) => Math.abs(b.x - x) < 26) || NIVEL.bloques.some((b) => b.y < SUELO && x > b.x - 22 && x < b.x + b.w + 22)
      || Math.abs(NIVEL.meta.novio - x) < 30;
    for (const b of NIVEL.bloques.filter((q) => q.y === SUELO && q.w >= 250)) {
      for (let x = b.x + 24 + r() * 30; x < b.x + b.w - 20; x += 46 + r() * 60) {
        if (fuera(x)) continue;
        const q = r();
        deco.push({ x, y: SUELO + 3, k: q < 0.28 ? 'mata' : q < 0.7 ? 'florita' : 'hierba', v: Math.floor(r() * 3) });
      }
    }
  }
  const nubesFondo = [{ x: 40, y: 34, k: 0, v: 5, par: 0.1 }, { x: 250, y: 60, k: 1, v: 7, par: 0.14 }, { x: 420, y: 26, k: 2, v: 4, par: 0.08 }, { x: 600, y: 52, k: 0, v: 6, par: 0.12 }];

  // ---------- interfaz dentro de la pantalla ----------
  const hud = el('div', { class: 'juego__hud' },
    el('span', { class: 'ticket ticket--flor', title: 'Flores recogidas' }, CATALOGO.flor({ tam: 15, tallo: false, seed: 3, petalos: 8 }), el('b', { id: 'hud-flores', texto: '0' }), el('i', { id: 'hud-flores-t', texto: '/0' })),
    total ? el('span', { class: 'ticket ticket--oro', title: 'Razones doradas' }, CATALOGO.estrella({ tam: 16, seed: 5 }), el('b', { id: 'hud-doradas', texto: '0' }), el('i', { texto: `/${total}` })) : '');
  const iconoPantalla = (dentro) => s('svg', { viewBox: '0 0 24 24', class: 'icono', 'aria-hidden': 'true' },
    s('path', { d: dentro ? 'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5' : 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5', fill: 'none', stroke: 'currentColor', 'stroke-width': 2.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
  const botonPantalla = el('button', { class: 'chapa juego__pant', type: 'button', 'aria-label': 'Pantalla completa' }, iconoPantalla(false));
  const velo = el('div', { class: 'juego__velo' });
  pantalla.append(hud, botonPantalla, velo);

  const hudFlores = () => {
    const a = $('#hud-flores');
    if (!a) return;
    a.textContent = String(recogidas);
    $('#hud-flores-t').textContent = `/${mundo.flores.length}`;
    a.classList.remove('sube'); void a.offsetWidth; a.classList.add('sube');
  };
  const hudDoradas = () => {
    const a = $('#hud-doradas');
    if (!a) return;
    a.textContent = String(encontradas().size);
    a.classList.remove('sube'); void a.offsetWidth; a.classList.add('sube');
  };

  const kbd = (texto) => el('kbd', { texto });
  function textoAyuda() {
    ayuda.textContent = tactil
      ? 'Se juega en grande y con el móvil en horizontal. Joystick para caminar y botón para saltar.'
      : 'Flechas o A D para moverte · Espacio para saltar (mantenlo para saltar más alto) · Esc para pausar.';
  }

  function mostrarVelo(tipo) {
    velo.hidden = false;
    velo.dataset.tipo = tipo;
    const hecho = guardado.leer('juego-fin', false);
    const hijos = [el('span', { class: 'velo__cinta', 'aria-hidden': 'true' })];
    if (tipo === 'inicio') {
      hijos.push(
        el('p', { class: 'velo__kicker', texto: hecho ? 'Ya llegaste una vez' : 'Minijuego' }),
        el('h3', { texto: tactil ? 'Amplíalo y juega en horizontal' : t(J.cartel || `Ayuda a {nombre} a llegar hasta ${firma}`) }),
        el('p', { class: 'velo__texto', texto: t(J.intro || `Salta, recoge flores y busca las razones doradas escondidas por el camino: cada una que encuentres caerá dentro del tarro.`) }),
        tactil
          ? el('p', { class: 'velo__teclas' }, 'Joystick para caminar · botón ', el('b', { texto: 'saltar' }))
          : el('p', { class: 'velo__teclas' }, kbd('←'), kbd('→'), ' o ', kbd('A'), kbd('D'), ' moverte · ', kbd('espacio'), ' saltar · ', kbd('Esc'), ' pausa'),
        el('button', { class: 'btn', type: 'button', texto: tactil ? 'Ampliar y jugar' : hecho ? 'Jugar otra vez' : '¡A jugar!', onclick: empezar }));
    } else if (tipo === 'pausa') {
      hijos.push(
        el('h3', { texto: 'En pausa' }),
        el('div', { class: 'velo__botones' },
          el('button', { class: 'btn', type: 'button', texto: 'Seguir jugando', onclick: empezar }),
          el('button', { class: 'btn btn--suave', type: 'button', texto: 'Volver a empezar', onclick: () => { nuevoMundo(); empezar(); } })));
    } else {
      const n = encontradas().size;
      hijos.push(
        el('p', { class: 'velo__kicker', texto: '¡Lo has conseguido!' }),
        el('h3', { texto: t(J.finalTitulo || `Has llegado hasta ${firma}`) }),
        el('p', { class: 'velo__texto', texto: t(J.final || 'Contigo cualquier camino merece la pena.') }),
        el('p', { class: 'velo__stats', texto: `Flores: ${recogidas} de ${mundo.flores.length}${total ? ` · Razones doradas: ${n} de ${total}` : ''}` }),
        total && n < total ? el('p', { class: 'velo__texto velo__texto--peq', texto: `Aún hay ${total - n} escondida${total - n > 1 ? 's' : ''} por el camino. ¿Las buscas?` }) : '',
        el('div', { class: 'velo__botones' },
          $('#razones') ? el('button', { class: 'btn', type: 'button', texto: 'Ver el tarro', onclick: verTarro }) : '',
          el('button', { class: 'btn btn--suave', type: 'button', texto: 'Jugar otra vez', onclick: () => { nuevoMundo(); empezar(); } })));
    }
    velo.replaceChildren(el('div', { class: 'velo__caja' }, hijos));
  }

  function verTarro() {
    pantallaCompleta(false);
    anclar($('#frasco') || $('#razones'));
  }
  // Al girar el móvil la página cambia de alto y la misma posición de scroll cae en otra sección:
  // tras salir del juego la sujetamos a su sitio hasta que ella vuelva a tocar.
  let soltarAncla = null;
  function anclar(destino) {
    soltarAncla?.();
    if (!destino) return;
    let relojes = [];
    const ir = () => destino.scrollIntoView({ behavior: 'instant', block: 'center' });
    const recolocar = () => {
      relojes.forEach(clearTimeout);
      requestAnimationFrame(() => { if (soltarAncla === soltar) ir(); });
      relojes = [120, 350, 700, 1200].map((ms) => setTimeout(ir, ms));
    };
    const gestos = ['touchstart', 'pointerdown', 'wheel', 'keydown'];
    function soltar() {
      relojes.forEach(clearTimeout);
      window.removeEventListener('resize', recolocar);
      window.removeEventListener('orientationchange', recolocar);
      gestos.forEach((n) => window.removeEventListener(n, soltar, true));
      soltarAncla = null;
    }
    soltarAncla = soltar;
    window.addEventListener('resize', recolocar);
    window.addEventListener('orientationchange', recolocar);
    // en el siguiente ciclo, para no soltarla con la misma pulsación que la ha puesto
    setTimeout(() => { if (soltarAncla === soltar) gestos.forEach((n) => window.addEventListener(n, soltar, { capture: true, passive: true })); });
    ir();
    recolocar();
  }
  // la banda sonora cambia mientras se juega
  let sonandoJuego = false;
  function avisarMusica() {
    const activo = enPantalla || modo === 'jugando';
    if (activo === sonandoJuego) return;
    sonandoJuego = activo;
    window.dispatchEvent(new CustomEvent('juego:musica', { detail: activo }));
  }
  function empezar() {
    if (mundo.fin) nuevoMundo();
    modo = 'jugando';
    velo.hidden = true;
    marco.classList.add('jugando');
    textoAyuda();
    if (tactil && !enPantalla) pantallaCompleta(true);
    avisarMusica();
    const r = marco.getBoundingClientRect();
    if (!enPantalla && (r.top < 0 || r.bottom > innerHeight)) marco.scrollIntoView({ behavior: reducir ? 'auto' : 'smooth', block: 'center' });
  }
  function pausar() {
    if (modo !== 'jugando' || mundo.fin) return;
    modo = 'pausa';
    marco.classList.remove('jugando');
    soltarTodo();
    mostrarVelo('pausa');
    avisarMusica();
  }
  function soltarTodo() {
    teclas.izq = teclas.der = teclas.salto = false;
    botonSalto = false;
    joy.eje = 0; joy.arriba = false;
  }
  // aviso de "gira el móvil" (el juego espera en pausa hasta que se ponga en horizontal)
  const giro = el('div', { class: 'juego__giro', hidden: true },
    el('span', { class: 'giro__movil', 'aria-hidden': 'true' }),
    el('h3', { texto: 'Gira el móvil' }),
    el('p', { texto: 'Se juega mucho mejor en horizontal.' }),
    el('div', { class: 'giro__botones' },
      el('button', { class: 'btn', type: 'button', texto: 'No se me gira', onclick: () => { girado = true; orientar(); } }),
      el('button', { class: 'btn btn--suave', type: 'button', texto: 'Salir', onclick: () => pantallaCompleta(false) })));
  marco.append(giro);
  function orientar() {
    if (!enPantalla || innerWidth > innerHeight) girado = false;
    marco.classList.toggle('girado', girado);
    giro.hidden = !faltaGirar() || modo === 'fin';
    if (!giro.hidden) soltarTodo();
    requestAnimationFrame(() => { if (ajustar()) dibujar(); });
  }
  window.addEventListener('resize', orientar);
  window.addEventListener('orientationchange', () => setTimeout(orientar, 250));
  function pantallaCompleta(si) {
    const salia = enPantalla && !si;
    enPantalla = si;
    if (si) soltarAncla?.();
    if (!si && tactil) pausar();
    marco.classList.toggle('en-pantalla', si);
    document.body.classList.toggle('juego-pantalla', si);
    mostrarMandos();
    orientar();
    avisarMusica();
    botonPantalla.replaceChildren(iconoPantalla(si));
    botonPantalla.setAttribute('aria-label', si ? 'Salir de pantalla completa' : 'Pantalla completa');
    requestAnimationFrame(() => { ajustar(); dibujar(); });
    if (salia) anclar(marco);
  }
  botonPantalla.addEventListener('click', () => pantallaCompleta(!enPantalla));

  // ---------- entradas: teclado ----------
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (document.body.classList.contains('con-capa')) return;
      if (modo === 'jugando') pausar();
      else if (enPantalla) pantallaCompleta(false);
      return;
    }
    const k = TECLAS[e.code];
    if (!k || e.ctrlKey || e.metaKey || e.altKey) return;
    if (modo !== 'jugando' || document.body.classList.contains('con-capa')) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName)) return;
    e.preventDefault();
    teclas[k] = true;
  }, true);
  window.addEventListener('keyup', (e) => {
    const k = TECLAS[e.code];
    if (!k) return;
    // si hay dos teclas para lo mismo (A y flecha) se sueltan a la vez: basta para este juego
    teclas[k] = false;
  });
  window.addEventListener('blur', soltarTodo);

  // ---------- entradas: joystick y botón táctiles ----------
  const base = $('#joystick');
  const palo = $('.joystick__palo', base);
  let idJoy = null;
  function moverPalo(e) {
    const r = base.getBoundingClientRect();
    const R = r.width * 0.34;
    let dx = e.clientX - (r.left + r.width / 2);
    let dy = e.clientY - (r.top + r.height / 2);
    if (girado) [dx, dy] = [dy, -dx]; // el juego está girado 90º respecto a la pantalla
    const d = Math.hypot(dx, dy);
    if (d > R) { dx *= R / d; dy *= R / d; }
    palo.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
    const nx = dx / R;
    joy.eje = Math.abs(nx) < 0.2 ? 0 : Math.sign(nx) * Math.min(1, (Math.abs(nx) - 0.2) / 0.55);
    joy.arriba = dy / R < -0.78;
  }
  function soltarPalo() {
    idJoy = null;
    joy.eje = 0; joy.arriba = false;
    palo.style.transform = '';
  }
  base.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    idJoy = e.pointerId;
    try { base.setPointerCapture(e.pointerId); } catch { /* sin captura: seguimos igual */ }
    moverPalo(e);
  });
  base.addEventListener('pointermove', (e) => { if (e.pointerId === idJoy) moverPalo(e); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((n) => base.addEventListener(n, (e) => { if (e.pointerId === idJoy) soltarPalo(); }));
  const saltar = $('#boton-salto');
  saltar.addEventListener('pointerdown', (e) => { e.preventDefault(); try { saltar.setPointerCapture(e.pointerId); } catch { /* sin captura */ } botonSalto = true; saltar.classList.add('pulsado'); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((n) => saltar.addEventListener(n, () => { botonSalto = false; saltar.classList.remove('pulsado'); }));
  [base, saltar].forEach((n) => n.addEventListener('contextmenu', (e) => e.preventDefault()));
  const mostrarMandos = () => { mandos.hidden = !(tactil && enPantalla); marco.style.setProperty('--reserva', tactil ? '176px' : '28px'); textoAyuda(); };
  marco.addEventListener('touchstart', () => { if (!tactil) { tactil = true; mostrarMandos(); if (modo === 'inicio') mostrarVelo('inicio'); } }, { passive: true });

  // ---------- tamaño y dibujos ----------
  function ajustar() {
    const ancho = lienzo.clientWidth; // ancho real, también cuando el juego está girado
    if (ancho < 20) return false;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(ancho * dpr);
    const h = Math.round((w * VH) / VW);
    if (lienzo.width !== w || lienzo.height !== h) { lienzo.width = w; lienzo.height = h; }
    escala = w / VW;
    const PR = escala <= 1.25 ? 1.25 : escala <= 2 ? 2 : 3;
    if (PR !== PRact) { PRact = PR; S = crearSprites(PR, { pelo: J.pelo || '#17131a' }); }
    return true;
  }
  const alinear = (x) => Math.round(x * escala) / escala;

  // ---------- partículas y textos flotantes ----------
  function polvo(x, y, n) {
    if (reducir) return;
    for (let i = 0; i < n; i++) particulas.push({ x: x + (Math.random() - 0.5) * 10, y: y - 1, vx: (Math.random() - 0.5) * 50, vy: -10 - Math.random() * 25, g: 40, vida: 0.4, max: 0.4, col: '255,250,238', r: 2 + Math.random() * 2, tipo: 'c' });
  }
  function chispas(x, y, col, n) {
    if (reducir) return;
    const rgb = col === '#ffd24d' ? '255,210,77' : col === '#ffffff' ? '255,255,255' : col === '#e4788f' ? '228,120,143' : '246,196,69';
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = 40 + Math.random() * 90;
      particulas.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, g: 220, vida: 0.7 + Math.random() * 0.4, max: 1, col: rgb, r: 2.4 + Math.random() * 3, tipo: Math.random() < 0.5 ? 's' : 'c' });
    }
  }
  const corazones = (x, y, n) => {
    if (reducir) return;
    for (let i = 0; i < n; i++) particulas.push({ x: x + (Math.random() - 0.5) * 20, y, vx: (Math.random() - 0.5) * 60, vy: -50 - Math.random() * 60, g: -10, vida: 1.6, max: 1.6, col: '228,120,143', r: 5 + Math.random() * 4, tipo: 'h' });
  };
  const flotante = (x, y, txt) => flotantes.push({ x, y, txt, vida: 1.5, max: 1.5 });

  // ---------- eventos de la física ----------
  const origenPantalla = (x, y) => {
    const r = lienzo.getBoundingClientRect();
    if (girado) return { x: r.left + (1 - y / VH) * r.width, y: r.top + ((x - cam) / VW) * r.height };
    return { x: r.left + ((x - cam) / VW) * r.width, y: r.top + (y / VH) * r.height };
  };
  function procesar() {
    for (const e of mundo.eventos.splice(0)) {
      if (e.t === 'salto') { polvo(e.x, e.y, 3); deforma = 1; }
      else if (e.t === 'aterriza') { polvo(e.x, e.y, 5); deforma = -Math.min(1, e.fuerza / 600); }
      else if (e.t === 'muelle') { chispas(e.x, e.y - 8, '#e4788f', 8); deforma = 1; }
      else if (e.t === 'flor') { recogidas += 1; hudFlores(); chispas(e.x, e.y, '#f6c445', 7); vibrar(8); }
      else if (e.t === 'dorada') {
        chispas(e.x, e.y, '#ffd24d', 18);
        vibrar(25);
        const origen = origenPantalla(e.x, e.y);
        leerDorada(e.j, origen, () => { aviso('Tu razón dorada ya está dentro del tarro'); });
        hudDoradas();
      } else if (e.t === 'bandera') { flotante(e.x, e.y - 66, 'punto guardado'); chispas(e.x, e.y - 50, '#f6c445', 10); }
      else if (e.t === 'cae') { flotante(e.x, 262, '¡ups!'); chispas(e.x, 262, '#ffffff', 14); destello = 0.6; }
      else if (e.t === 'reaparece') { cam = objetivoCamara(); chispas(e.x, e.y - 16, '#ffffff', 12); }
      else if (e.t === 'meta') { corazones(NIVEL.meta.novio, SUELO - 50, 10); flotante(NIVEL.meta.novio, SUELO - 84, `¡${firma}!`); }
      else if (e.t === 'llego') llegada();
    }
  }
  function llegada() {
    modo = 'fin';
    avisarMusica();
    marco.classList.remove('jugando');
    soltarTodo();
    guardado.escribir('juego-fin', true);
    corazones(NIVEL.meta.novio - 20, SUELO - 40, 18);
    confeti({ cantidad: 150 });
    const ultima = total - 1;
    if (total > 0 && !encontradas().has(ultima)) {
      setTimeout(() => {
        leerDorada(ultima, origenPantalla(NIVEL.meta.novio, SUELO - 40), () => { hudDoradas(); setTimeout(() => mostrarVelo('fin'), 300); });
        hudDoradas();
      }, 900);
    } else {
      setTimeout(() => mostrarVelo('fin'), 1100);
    }
  }

  // ---------- dibujo ----------
  function dibujar() {
    if (!S) return;
    const p = mundo.p;
    ctx.setTransform(escala, 0, 0, escala, 0, 0);
    ctx.imageSmoothingQuality = 'high';
    // cielo
    const g = ctx.createLinearGradient(0, 0, 0, VH);
    g.addColorStop(0, '#9dd2e3'); g.addColorStop(0.55, '#dcefe3'); g.addColorStop(1, '#fff3d2');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VW, VH);
    ctx.drawImage(S.sol.c, VW - 112 - cam * 0.02, 14, 86, 86);
    for (const n of nubesFondo) {
      const sp = S.nubes[n.k];
      const ancho = VW + 200;
      const x = (((n.x + tiempo * n.v - cam * n.par) % ancho) + ancho) % ancho - 90;
      ctx.drawImage(sp.c, x, n.y, sp.w, sp.h);
    }
    // colinas con parallax
    const tile = (sp, par, y) => {
      let x = -((cam * par) % sp.w);
      if (x > 0) x -= sp.w;
      for (; x < VW; x += sp.w) ctx.drawImage(sp.c, alinear(x), y, sp.w + 0.5, sp.h);
    };
    tile(S.lejos, 0.22, 128);
    tile(S.cerca, 0.45, 176);

    // río (se ve por los huecos del camino)
    const agua = ctx.createLinearGradient(0, 258, 0, VH);
    agua.addColorStop(0, '#a6dbe3'); agua.addColorStop(1, '#6fb2c8');
    ctx.fillStyle = agua;
    ctx.beginPath();
    ctx.moveTo(0, VH);
    for (let x = 0; x <= VW; x += 12) ctx.lineTo(x, 262 + Math.sin((x + cam) * 0.045 + tiempo * 1.8) * 2.2);
    ctx.lineTo(VW, VH);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.75)';
    ctx.lineWidth = 1.5;
    ctx.lineCap = 'round';
    for (let k = 0; k < 9; k++) {
      const wx = (((k * 83 - cam * 0.9 + tiempo * 8) % (VW + 60)) + VW + 60) % (VW + 60) - 30;
      const wy = 272 + (k % 3) * 8;
      ctx.beginPath(); ctx.moveTo(wx, wy); ctx.quadraticCurveTo(wx + 5, wy - 3, wx + 10, wy); ctx.quadraticCurveTo(wx + 15, wy + 3, wx + 20, wy); ctx.stroke();
    }

    const x0 = cam - 90;
    const x1 = cam + VW + 90;
    const dentro = (x, w = 0) => x + w >= x0 && x <= x1;
    const pos = (x) => alinear(x - cam);

    // bloques
    for (const b of NIVEL.bloques) {
      if (!dentro(b.x, b.w)) continue;
      const sp = S.bloque(b.w, 314 - b.y);
      ctx.drawImage(sp.c, pos(b.x), b.y - sp.oy, sp.w, sp.h);
    }
    // adornos del suelo
    for (const d of deco) {
      if (!dentro(d.x, 20)) continue;
      const sp = d.k === 'mata' ? S.mata[d.v % 2] : d.k === 'florita' ? S.florita[d.v] : S.hierba;
      ctx.drawImage(sp.c, pos(d.x) - sp.ax, d.y - sp.ay, sp.w, sp.h);
    }
    // carteles
    const aviso2 = {
      mover: tactil ? ['joystick', 'para moverte'] : ['← →  o  A D', 'para moverte'],
      saltar: tactil ? ['botón “saltar”', 'para saltar'] : ['espacio o ↑', 'para saltar'],
      hueco: ['¡cuidado!', 'con el hueco'],
      meta: [`${firma} te`, 'espera →'],
    };
    for (const c of NIVEL.carteles) {
      if (!dentro(c.x, 20)) continue;
      const sp = S.cartel;
      const px = pos(c.x);
      ctx.drawImage(sp.c, px - sp.ax, c.y - sp.ay, sp.w, sp.h);
      ctx.fillStyle = '#7a1f3a';
      ctx.font = '600 13px Caveat, "Reenie Beanie", cursive';
      ctx.textAlign = 'center';
      const l = aviso2[c.txt] || [c.txt, ''];
      ctx.fillText(l[0], px, c.y - sp.ay + 17);
      ctx.fillText(l[1], px, c.y - sp.ay + 29.5);
    }
    // banderas
    for (const b of mundo.banderas) {
      if (!dentro(b.x, 10)) continue;
      const sp = S.bandera[b.activa ? 1 : 0];
      ctx.drawImage(sp.c, pos(b.x) - sp.ax, b.y - sp.ay, sp.w, sp.h);
    }
    // tablas, nubes y plataformas que se mueven
    mundo.una.forEach((u, i) => {
      if (!dentro(u.x, u.w)) return;
      const sp = u.tipo === 'nube' ? S.nube(u.w, i) : S.tabla(u.w, i);
      ctx.drawImage(sp.c, pos(u.x), u.y - sp.oy, sp.w, sp.h);
    });
    for (const m of mundo.moviles) {
      if (!dentro(m.x, m.w)) continue;
      const sp = S.tabla(m.w, 9, true);
      ctx.drawImage(sp.c, pos(m.x), m.y - sp.oy, sp.w, sp.h);
    }
    // muelles
    for (const m of mundo.muelles) {
      if (!dentro(m.x, 20)) continue;
      const sp = S.muelle;
      const apr = 1 - 0.5 * (m.c / 0.28);
      ctx.save();
      ctx.translate(pos(m.x), m.y);
      ctx.scale(1 + (1 - apr) * 0.5, apr);
      ctx.drawImage(sp.c, -sp.ax, -sp.ay, sp.w, sp.h);
      ctx.restore();
      if (Math.abs(p.x - m.x) < 150) {
        ctx.save();
        ctx.textAlign = 'center';
        ctx.font = '700 15px Caveat, "Reenie Beanie", cursive';
        ctx.lineJoin = 'round'; ctx.lineWidth = 3.5; ctx.strokeStyle = '#8a2f45';
        const ty = m.y - 30 + Math.sin(tiempo * 4) * 2;
        ctx.strokeText('¡rebota!', pos(m.x), ty);
        ctx.fillStyle = '#fff6d6';
        ctx.fillText('¡rebota!', pos(m.x), ty);
        ctx.restore();
      }
    }
    // flores
    for (const f of mundo.flores) {
      if (f.cogida || !dentro(f.x, 10)) continue;
      const sp = S.flor;
      const bob = Math.sin(tiempo * 2.6 + f.id * 0.9) * 1.6;
      ctx.drawImage(sp.c, pos(f.x) - 11, f.y - 11 + bob, sp.w, sp.h);
    }
    // razones doradas
    for (const d of mundo.doradas) {
      if (d.cogida || !dentro(d.x, 20)) continue;
      const sp = S.dorada;
      const px = pos(d.x);
      const py = d.y + Math.sin(tiempo * 3 + d.j) * 3;
      const brillo = 0.35 + 0.15 * Math.sin(tiempo * 4 + d.j);
      const halo = ctx.createRadialGradient(px, py, 2, px, py, 30);
      halo.addColorStop(0, `rgba(255,222,110,${brillo + 0.2})`); halo.addColorStop(1, 'rgba(255,222,110,0)');
      ctx.fillStyle = halo;
      ctx.fillRect(px - 32, py - 32, 64, 64);
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(Math.sin(tiempo * 2 + d.j) * 0.14);
      ctx.drawImage(sp.c, -sp.w / 2, -sp.h / 2, sp.w, sp.h);
      ctx.restore();
      // destellitos alrededor
      ctx.fillStyle = '#fff3b0';
      for (let k = 0; k < 3; k++) {
        const a = tiempo * 1.6 + k * 2.1 + d.j;
        const rr = 15 + (k % 2) * 4;
        const sx = px + Math.cos(a) * rr;
        const sy = py + Math.sin(a) * rr * 0.7;
        const z = 1.6 + Math.sin(tiempo * 6 + k) * 0.9;
        ctx.beginPath();
        ctx.moveTo(sx, sy - z * 2); ctx.lineTo(sx + z * 0.6, sy - z * 0.6); ctx.lineTo(sx + z * 2, sy);
        ctx.lineTo(sx + z * 0.6, sy + z * 0.6); ctx.lineTo(sx, sy + z * 2); ctx.lineTo(sx - z * 0.6, sy + z * 0.6);
        ctx.lineTo(sx - z * 2, sy); ctx.lineTo(sx - z * 0.6, sy - z * 0.6); ctx.closePath();
        ctx.fill();
      }
    }
    // él, con un corazón flotando
    if (dentro(NIVEL.meta.novio, 30)) {
      const sp = S.novio[Math.floor(tiempo * 2.2) % 2];
      const jx = pos(NIVEL.meta.novio);
      ctx.fillStyle = 'rgba(50,28,14,.22)';
      ctx.beginPath(); ctx.ellipse(jx, SUELO + 1, 13, 3, 0, 0, Math.PI * 2); ctx.fill();
      ctx.drawImage(sp.c, jx - sp.ax, SUELO - sp.ay, sp.w, sp.h);
      const hy = SUELO - 80 + Math.sin(tiempo * 2.4) * 4;
      ctx.save();
      ctx.translate(jx - 14, hy);
      ctx.scale(1.2, 1.2);
      ctx.fillStyle = '#e4788f'; ctx.strokeStyle = '#8a2f45'; ctx.lineWidth = 1.2;
      ctx.fill(CORAZON); ctx.stroke(CORAZON);
      ctx.restore();
    }
    // ella
    if (mundo.caida <= 0) {
      const llega = mundo.fin && mundo.llego;
      const pose = llega ? 'alegre' : !p.suelo ? (p.vy < -40 ? 'salta' : 'cae') : Math.abs(p.vx) > 25 ? (Math.floor(tiempo * 9) % 2 ? 'corre1' : 'corre2') : 'quieta';
      const sp = S.prota[pose];
      const px = pos(p.x);
      ctx.fillStyle = 'rgba(50,28,14,.2)';
      if (p.suelo) { ctx.beginPath(); ctx.ellipse(px, p.y + 1, 9, 2.6, 0, 0, Math.PI * 2); ctx.fill(); }
      ctx.save();
      ctx.translate(px, p.y + 3);
      const respira = pose === 'quieta' ? Math.sin(tiempo * 3) * 0.015 : 0;
      ctx.scale(p.mira * (1 - deforma * 0.1), 1 + deforma * 0.13 + respira);
      ctx.drawImage(sp.c, -sp.ax, -sp.ay, sp.w, sp.h);
      ctx.restore();
    }
    // partículas
    for (const q of particulas) {
      const a = Math.max(0, q.vida / q.max);
      ctx.fillStyle = `rgba(${q.col},${a})`;
      const qx = pos(q.x);
      if (q.tipo === 'h') {
        ctx.save(); ctx.translate(qx, q.y); ctx.scale(q.r / 12, q.r / 12); ctx.translate(-12, -12);
        ctx.globalAlpha = a; ctx.fillStyle = '#e4788f'; ctx.fill(CORAZON); ctx.restore();
      } else if (q.tipo === 's') {
        const z = q.r * 0.9;
        ctx.beginPath();
        ctx.moveTo(qx, q.y - z * 1.6); ctx.lineTo(qx + z * 0.5, q.y - z * 0.5); ctx.lineTo(qx + z * 1.6, q.y);
        ctx.lineTo(qx + z * 0.5, q.y + z * 0.5); ctx.lineTo(qx, q.y + z * 1.6); ctx.lineTo(qx - z * 0.5, q.y + z * 0.5);
        ctx.lineTo(qx - z * 1.6, q.y); ctx.lineTo(qx - z * 0.5, q.y - z * 0.5); ctx.closePath(); ctx.fill();
      } else {
        ctx.beginPath(); ctx.arc(qx, q.y, q.r, 0, Math.PI * 2); ctx.fill();
      }
    }
    // textos flotantes
    ctx.textAlign = 'center';
    ctx.font = '700 17px Caveat, "Reenie Beanie", cursive';
    ctx.lineJoin = 'round';
    for (const f of flotantes) {
      const a = Math.min(1, f.vida / (f.max * 0.4));
      ctx.globalAlpha = a;
      ctx.lineWidth = 4; ctx.strokeStyle = '#8a2f45';
      ctx.strokeText(f.txt, pos(f.x), f.y);
      ctx.fillStyle = '#fff6d6';
      ctx.fillText(f.txt, pos(f.x), f.y);
    }
    ctx.globalAlpha = 1;
    if (destello > 0.02) { ctx.fillStyle = `rgba(255,255,255,${destello * 0.55})`; ctx.fillRect(0, 0, VW, VH); }
  }

  // ---------- bucle ----------
  let visible = false;
  let raf = 0;
  let ultimo = 0;
  let acum = 0;
  const hayCapa = () => document.body.classList.contains('con-capa');
  function bucle(ahora) {
    raf = requestAnimationFrame(bucle);
    const dt = Math.min(0.05, (ahora - ultimo) / 1000);
    ultimo = ahora;
    tiempo += dt;
    if (modo === 'jugando' && !hayCapa() && !document.hidden && !faltaGirar()) {
      acum += dt;
      let n = 0;
      const ent = { eje: 0, salto: false };
      while (acum >= PASO && n < 4 && !hayCapa()) {
        ent.eje = (teclas.der ? 1 : 0) - (teclas.izq ? 1 : 0) || joy.eje;
        ent.salto = teclas.salto || botonSalto || joy.arriba;
        paso(mundo, ent, PASO);
        acum -= PASO;
        n += 1;
        procesar();
      }
      if (n === 4) acum = 0;
    } else {
      acum = 0;
    }
    deforma *= Math.exp(-dt * 11);
    destello = Math.max(0, destello - dt * 2.4);
    cam += (objetivoCamara() - cam) * Math.min(1, dt * 5);
    for (const q of particulas) { q.vida -= dt; q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; }
    particulas = particulas.filter((q) => q.vida > 0);
    for (const f of flotantes) { f.vida -= dt; f.y -= 18 * dt; }
    flotantes = flotantes.filter((f) => f.vida > 0);
    dibujar();
  }
  const arrancar = () => { if (!raf) { ultimo = performance.now(); raf = requestAnimationFrame(bucle); } };
  const parar = () => { cancelAnimationFrame(raf); raf = 0; };

  // ---------- arranque ----------
  nuevoMundo();
  mostrarMandos();
  mostrarVelo('inicio');
  textoAyuda();
  if ('ResizeObserver' in window) new ResizeObserver(() => { if (ajustar()) dibujar(); }).observe(lienzo);
  if ('IntersectionObserver' in window) {
    // preparar los dibujos un poco antes de llegar, sin bloquear la carga de la página
    const cerca = new IntersectionObserver((es) => {
      if (!es[0].isIntersecting) return;
      cerca.disconnect();
      (window.requestIdleCallback || ((f) => setTimeout(f, 80)))(() => { if (ajustar()) dibujar(); });
    }, { rootMargin: '900px 0px' });
    cerca.observe(pantalla);
    new IntersectionObserver((es) => {
      visible = es[0].isIntersecting && es[0].intersectionRatio >= 0.2;
      if (visible) { if (ajustar()) arrancar(); }
      else { parar(); if (modo === 'jugando') pausar(); }
    }, { threshold: [0, 0.2, 0.5, 1] }).observe(pantalla);
  } else if (ajustar()) arrancar();
  document.addEventListener('visibilitychange', () => { if (document.hidden && modo === 'jugando') pausar(); });

  if (typeof __DEV__ !== 'undefined' && __DEV__) {
    window.__juego = { crear: (PR) => crearSprites(PR), avanzar(n, ent = { eje: 0, salto: false }) { for (let i = 0; i < n; i++) { paso(mundo, ent, PASO); procesar(); } cam = objetivoCamara(); dibujar(); }, get m() { return mundo; }, get S() { return S; }, teclas, joy, empezar, pausar, llegada, set modo(v) { modo = v; }, get modo() { return modo; }, ajustar, dibujar, get cam() { return cam; }, set cam(v) { cam = v; } };
  }
}
