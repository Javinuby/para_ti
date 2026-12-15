// "Razones por las que te quiero": un frasco de cristal lleno de papelitos.
// Los papelitos caen con físicas reales (matter-js); al tocar uno se despliega la razón.
import Matter from 'matter-js';
import { rough, CATALOGO } from './dibujos.js';
import { razonesDoradas } from './nivel.js';
import { $, el, estado, t, guardado, aviso, abrirCapa, icono, confeti, reducir, gsap, alEntrar, rng } from './utiles.js';

const { Engine, Bodies, Body, Composite, Query, Sleeping } = Matter;

// mundo (coordenadas fijas; el canvas se escala por CSS)
const W = 360;
const H = 440;
const SW = 58; // ancho de un papelito
const SH = 34;
const PAD = 6;
// máximo de tiempo simulado por fotograma (en depuración se sube para poder probar con el navegador lento)
const TOPE_MS = typeof __DEV__ !== 'undefined' && __DEV__ ? 400 : 50;
const DPR = Math.min(window.devicePixelRatio || 1, 2);
const PASTELES = ['#f8c5d0', '#fde08c', '#cfe3c8', '#f6e4c1', '#f7cfa4', '#d8d0f0', '#ffd6c2', '#bfe0e6'];
const TINTA = '#6b4a34';
const CORAZON = new Path2D('M12 21s-7.5-4.6-9.6-9.2C.9 8.4 2.7 4.5 6.4 4.5c2.1 0 3.8 1.2 5.6 3.3 1.8-2.1 3.5-3.3 5.6-3.3 3.7 0 5.5 3.9 4 7.3C19.5 16.4 12 21 12 21z');

function lienzoAparte(ancho, alto) {
  const c = document.createElement('canvas');
  c.width = Math.ceil(ancho * DPR);
  c.height = Math.ceil(alto * DPR);
  const x = c.getContext('2d');
  x.scale(DPR, DPR);
  return { c, x, rc: rough.canvas(c) };
}

// ---------- el frasco (parte de atrás y parte de delante, dibujadas una sola vez) ----------
const CONTORNO = 'M54 64 L54 108 C40 120, 36 138, 36 160 L36 378 C36 408, 54 426, 84 426 L276 426 C306 426, 324 408, 324 378 L324 160 C324 138, 320 120, 306 108 L306 64';

function frascoAtras() {
  const { c, x, rc } = lienzoAparte(W, H);
  // sombra sobre la mesa
  x.fillStyle = 'rgba(50,28,14,.28)';
  x.beginPath();
  x.ellipse(180, 430, 150, 11, 0, 0, Math.PI * 2);
  x.fill();
  // cristal (relleno suave)
  rc.path(`${CONTORNO} Z`, { fill: 'rgba(232,244,248,.34)', fillStyle: 'solid', stroke: 'none', roughness: 0.6, seed: 4 });
  return c;
}
function frascoDelante() {
  const { c, x, rc } = lienzoAparte(W, H);
  // brillo del cristal
  x.fillStyle = 'rgba(255,255,255,.22)';
  x.fillRect(46, 150, 22, 250);
  rc.path('M52 160 C50 220, 50 300, 56 372', { stroke: 'rgba(255,255,255,.9)', strokeWidth: 4, roughness: 0.8, seed: 2 });
  rc.path('M60 150 L60 164', { stroke: 'rgba(255,255,255,.9)', strokeWidth: 4, roughness: 0.5, seed: 3 });
  rc.path('M300 190 C302 240, 300 290, 296 330', { stroke: 'rgba(255,255,255,.55)', strokeWidth: 3, roughness: 0.8, seed: 5 });
  // contorno de rotulador
  rc.path(CONTORNO, { stroke: TINTA, strokeWidth: 2.6, roughness: 1.5, bowing: 1.2, seed: 7 });
  // borde de la boca
  rc.rectangle(44, 54, 272, 16, { fill: 'rgba(255,255,255,.4)', fillStyle: 'solid', stroke: TINTA, strokeWidth: 2.4, roughness: 1.3, seed: 8 });
  // cordel y etiqueta colgada
  rc.curve([[306, 76], [322, 94], [330, 118]], { stroke: '#8b6a3e', strokeWidth: 2, roughness: 0.8, seed: 9 });
  x.save();
  x.translate(329, 130);
  x.rotate(0.12);
  rc.rectangle(-24, -2, 48, 34, { fill: '#e9d3a4', fillStyle: 'solid', stroke: '#8b6a3e', strokeWidth: 1.6, roughness: 1.2, seed: 10 });
  x.fillStyle = '#7a1f3a';
  x.save();
  x.translate(-8, 5);
  x.scale(0.7, 0.7);
  x.fill(CORAZON);
  x.restore();
  x.fillStyle = '#6b4a34';
  x.font = '16px Caveat, cursive';
  x.textAlign = 'center';
  x.fillText('léeme', 0, 28);
  x.restore();
  return c;
}

// ---------- papelitos ----------
function sprite(color, leida, semilla, dorada = false) {
  const w = SW + PAD * 2;
  const h = SH + PAD * 2;
  const { c, x, rc } = lienzoAparte(w, h);
  x.globalAlpha = leida ? 0.7 : 1;
  x.fillStyle = 'rgba(60,35,20,.2)';
  x.fillRect(PAD + 2, PAD + 3, SW, SH);
  rc.rectangle(PAD, PAD, SW, SH, { fill: leida ? '#f7f1e3' : (dorada ? '#ffd24d' : color), fillStyle: 'solid', stroke: dorada ? '#a8740a' : TINTA, strokeWidth: dorada ? 1.7 : 1.3, roughness: 1.3, seed: semilla });
  rc.polygon([[PAD + SW - 15, PAD], [PAD + SW, PAD], [PAD + SW, PAD + 15]], { fill: 'rgba(0,0,0,.13)', fillStyle: 'solid', stroke: TINTA, strokeWidth: 1, roughness: 1, seed: semilla + 1 });
  rc.curve([[PAD + 22, PAD + 14], [PAD + 30, PAD + 11], [PAD + 38, PAD + 15]], { stroke: TINTA, strokeWidth: 1.1, roughness: 0.8, seed: semilla + 2 });
  rc.curve([[PAD + 8, PAD + 25], [PAD + 22, PAD + 22], [PAD + 36, PAD + 26], [PAD + 48, PAD + 23]], { stroke: TINTA, strokeWidth: 1.1, roughness: 0.8, seed: semilla + 3 });
  if (leida) {
    rc.linearPath([[PAD + 7, PAD + 12], [PAD + 11, PAD + 16], [PAD + 18, PAD + 7]], { stroke: '#5b8f56', strokeWidth: 2.4, roughness: 0.6, seed: semilla + 4 });
  } else if (dorada) {
    x.fillStyle = '#fff6c8';
    x.strokeStyle = '#a8740a';
    x.lineWidth = 1;
    x.beginPath();
    for (let k = 0; k < 10; k++) {
      const a = -Math.PI / 2 + (k * Math.PI) / 5;
      const rr = k % 2 ? 3 : 6.5;
      x[k ? 'lineTo' : 'moveTo'](PAD + 12 + rr * Math.cos(a), PAD + 9 + rr * Math.sin(a));
    }
    x.closePath();
    x.fill();
    x.stroke();
  } else {
    x.fillStyle = '#8a2f45';
    x.save();
    x.translate(PAD + 6, PAD + 5);
    x.scale(0.6, 0.6);
    x.fill(CORAZON);
    x.restore();
  }
  return c;
}

let api = null;

// Las razones doradas del juego: las usa plataformas.js para meter un papelito nuevo en el tarro y leerlo
export function leerDorada(j, origen, alCerrar) {
  if (api) { api.leerDorada(j, origen, alCerrar); return; }
  const texto = razonesDoradas(estado.D)[j];
  if (texto != null) aviso(t(texto));
  alCerrar?.();
}

export function frasco() {
  const normales = estado.D?.razones?.lista || [];
  const doradasTxt = razonesDoradas(estado.D);
  const seccion = $('#razones');
  if (!normales.length) { seccion?.remove(); return; }

  // todos los papelitos del tarro: las razones normales y las doradas que ya se han encontrado jugando
  const items = normales.map((texto, i) => ({ clave: i, texto, dorada: false }));
  const encontradas = guardado.leer('razones-doradas', []).filter((j) => Number.isInteger(j) && j >= 0 && j < doradasTxt.length);
  [...encontradas].sort((a, b) => a - b).forEach((j) => items.push({ clave: `d${j}`, j, texto: doradasTxt[j], dorada: true }));

  const lienzo = $('#frasco-lienzo');
  lienzo.width = Math.round(W * DPR);
  lienzo.height = Math.round(H * DPR);
  const ctx = lienzo.getContext('2d');
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

  const vistas = new Set(guardado.leer('razones', []));
  const atras = frascoAtras();
  const delante = frascoDelante();
  const r = rng(77);
  const spritesDe = (it, i) => {
    const color = PASTELES[i % PASTELES.length];
    return { nueva: sprite(color, false, 100 + i * 7, it.dorada), leida: sprite(color, true, 100 + i * 7, it.dorada) };
  };
  const sprites = items.map(spritesDe);
  let iniciado = false;

  // ---------- física ----------
  const motor = Engine.create({ enableSleeping: true, positionIterations: 10, velocityIterations: 8, gravity: { x: 0, y: 1.15 } });
  const muro = (x, y, ancho, alto, giro = 0) => Bodies.rectangle(x, y, ancho, alto, { isStatic: true, angle: giro, friction: 0.7, restitution: 0.1 });
  Composite.add(motor.world, [
    muro(54 - 30, 240, 60, 420),                 // pared izquierda (cara interior en x=54)
    muro(306 + 30, 240, 60, 420),                // pared derecha
    muro(180, 414 + 30, 300, 60),                // fondo (cara interior en y=414)
    muro(70, 396, 60, 22, Math.PI / 4),          // esquinas redondeadas del fondo
    muro(290, 396, 60, 22, -Math.PI / 4),
  ]);
  const cuerpos = [];
  const quedan = items.map((_, i) => i);
  let temporizador = null;

  function soltar(i) {
    const b = Bodies.rectangle(86 + r() * 188, -30 - r() * 30, SW, SH, {
      chamfer: { radius: 6 }, restitution: 0.2, friction: 0.6, frictionStatic: 0.9, frictionAir: 0.012,
      density: 0.002, angle: (r() - 0.5) * 2.4, sleepThreshold: 45,
    });
    b.plugin.idx = i;
    Body.setVelocity(b, { x: (r() - 0.5) * 1.5, y: 2 });
    cuerpos.push(b);
    Composite.add(motor.world, b);
  }
  function soltarTodos() {
    iniciado = true;
    if (reducir) {
      quedan.splice(0).forEach((i) => { soltar(i); });
      cuerpos.forEach((b, k) => Body.setPosition(b, { x: 90 + (k % 4) * 60 + r() * 20, y: 140 + Math.floor(k / 4) * 20 }));
      for (let k = 0; k < 600; k++) Engine.update(motor, 1000 / 60);
      dibujar();
      return;
    }
    temporizador = setInterval(() => {
      if (!quedan.length) { clearInterval(temporizador); return; }
      soltar(quedan.shift());
      despertar();
    }, 120);
  }

  // ---------- dibujo ----------
  function dibujar() {
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(atras, 0, 0, W, H);
    for (const b of cuerpos) {
      const s = sprites[b.plugin.idx];
      const img = vistas.has(items[b.plugin.idx].clave) ? s.leida : s.nueva;
      ctx.save();
      ctx.translate(b.position.x, b.position.y);
      ctx.rotate(b.angle);
      ctx.drawImage(img, -SW / 2 - PAD, -SH / 2 - PAD, SW + PAD * 2, SH + PAD * 2);
      ctx.restore();
    }
    ctx.drawImage(delante, 0, 0, W, H);
  }
  let activo = false;
  let ultimo = 0;
  let acumulado = 0;
  const hayMovimiento = () => quedan.length > 0 || cuerpos.some((b) => !b.isSleeping);
  function bucle(ahora) {
    acumulado += Math.min(ahora - ultimo, TOPE_MS);
    ultimo = ahora;
    while (acumulado >= 1000 / 60) { Engine.update(motor, 1000 / 60); acumulado -= 1000 / 60; }
    dibujar();
    if (hayMovimiento()) requestAnimationFrame(bucle);
    else activo = false;
  }
  function despertar() {
    if (activo) return;
    activo = true;
    ultimo = performance.now();
    acumulado = 0;
    requestAnimationFrame(bucle);
  }
  dibujar();

  // ---------- interacción ----------
  const aMundo = (ev) => {
    const rect = lienzo.getBoundingClientRect();
    return { x: ((ev.clientX - rect.left) / rect.width) * W, y: ((ev.clientY - rect.top) / rect.height) * H };
  };
  const aPantalla = (p) => {
    const rect = lienzo.getBoundingClientRect();
    return { x: rect.left + (p.x / W) * rect.width, y: rect.top + (p.y / H) * rect.height };
  };
  function buscar(p) {
    const exacto = Query.point(cuerpos, p);
    if (exacto.length) return exacto[exacto.length - 1];
    let mejor = null;
    let dmin = 34; // un poco de margen para los dedos
    for (const b of cuerpos) {
      const d = Math.hypot(b.position.x - p.x, b.position.y - p.y);
      if (d < dmin) { dmin = d; mejor = b; }
    }
    return mejor;
  }
  let inicio = null;
  lienzo.addEventListener('pointerdown', (e) => { inicio = { x: e.clientX, y: e.clientY, t: performance.now() }; });
  lienzo.addEventListener('pointerup', (e) => {
    if (!inicio) return;
    const toque = Math.hypot(e.clientX - inicio.x, e.clientY - inicio.y) < 10 && performance.now() - inicio.t < 600;
    inicio = null;
    if (!toque) return;
    const b = buscar(aMundo(e));
    if (b) leer(b.plugin.idx, b);
  });
  lienzo.addEventListener('pointercancel', () => { inicio = null; });
  lienzo.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') lienzo.style.cursor = buscar(aMundo(e)) ? 'pointer' : 'default';
  });

  function saltar(b, fuerza = 1) {
    Sleeping.set(b, false);
    Body.setVelocity(b, { x: (r() - 0.5) * 3 * fuerza, y: -6.5 * fuerza });
    Body.setAngularVelocity(b, (r() - 0.5) * 0.3);
    despertar();
  }
  // un papelito de arriba "da un saltito" de vez en cuando para invitar a tocarlo
  let visible = false;
  setInterval(() => {
    if (!visible || reducir || document.hidden || activo || cuerpos.length < items.length || vistas.size >= items.length) return;
    const arriba = cuerpos.filter((b) => !vistas.has(items[b.plugin.idx].clave)).sort((a, z) => a.position.y - z.position.y).slice(0, 5);
    if (arriba.length) saltar(arriba[Math.floor(r() * arriba.length)], 0.7);
  }, 4200);

  $('#frasco-agitar')?.addEventListener('click', () => {
    for (const b of cuerpos) {
      Sleeping.set(b, false);
      Body.setVelocity(b, { x: (r() - 0.5) * 9, y: -5 - r() * 7 });
      Body.setAngularVelocity(b, (r() - 0.5) * 0.5);
    }
    despertar();
    gsap.fromTo(lienzo, { rotation: -2.5 }, { rotation: 0, duration: 0.7, ease: 'elastic.out(1.2,.25)' });
  });
  $('#frasco-sacar')?.addEventListener('click', () => {
    const pendientes = cuerpos.filter((b) => !vistas.has(items[b.plugin.idx].clave));
    const b = (pendientes.length ? pendientes : cuerpos)[Math.floor(Math.random() * (pendientes.length || cuerpos.length))];
    if (!b) return;
    saltar(b, 1.1);
    setTimeout(() => leer(b.plugin.idx, b), reducir ? 0 : 520);
  });

  // ---------- progreso ----------
  const progreso = () => {
    const n = vistas.size;
    $('#razones-progreso').textContent = n >= items.length
      ? 'Las has leído todas. Y aun así me quedan mil más.'
      : n ? `Has leído ${n} de ${items.length}` : `Hay ${items.length} papelitos esperándote`;
    const dor = $('#razones-doradas');
    if (dor) {
      dor.hidden = !doradasTxt.length || !$('#juego');
      dor.replaceChildren(`✦ Razones doradas: ${encontradas.length} de ${doradasTxt.length}`, encontradas.length < doradasTxt.length ? ' · se consiguen jugando ' : ' · ¡las tienes todas! ', el('a', { href: '#juego', texto: encontradas.length < doradasTxt.length ? 'al camino de las flores ↓' : '' }));
    }
  };
  progreso();

  // ---------- leer una razón ----------
  function leer(inicial, cuerpo, { origen: desde = null, alCerrar = null } = {}) {
    let i = inicial;
    const caja = el('div', { class: 'razon-wrap' });
    const mover = (d) => { i = (i + d + items.length) % items.length; pintar(d); };
    let origen = cuerpo ? aPantalla(cuerpo.position) : desde;
    let giroOrigen = cuerpo ? (cuerpo.angle * 180) / Math.PI : 0;

    function pintar(dir = 0) {
      const it = items[i];
      const nueva = !vistas.has(it.clave);
      vistas.add(it.clave);
      guardado.escribir('razones', [...vistas]);
      progreso();
      if (nueva) { dibujar(); }
      const nota = el('div', { class: `tarjeta-razon${it.dorada ? ' tarjeta-razon--dorada' : ''}` },
        el('span', { class: 'tarjeta-razon__cinta', 'aria-hidden': 'true' }),
        el('p', { class: 'tarjeta-razon__num', texto: it.dorada ? `Razón dorada nº ${it.j + 1} de ${doradasTxt.length}` : `Razón nº ${it.clave + 1} de ${normales.length}` }),
        el('p', { class: 'tarjeta-razon__texto', texto: t(it.texto) }),
        el('span', { class: 'tarjeta-razon__corazon', 'aria-hidden': 'true' }, it.dorada ? CATALOGO.estrella({ tam: 36, seed: i + 3 }) : CATALOGO.corazon({ tam: 34, seed: i + 3, relleno: 'solid' })));
      caja.replaceChildren(
        nota,
        items.length > 1
          ? el('div', { class: 'razon-nav' },
            el('button', { class: 'chapa', type: 'button', 'aria-label': 'Razón anterior', onclick: () => mover(-1) }, icono('i-flecha')),
            el('button', { class: 'chapa', type: 'button', 'aria-label': 'Razón siguiente', onclick: () => mover(1) }, icono('i-flecha')))
          : '');
      if (!reducir) {
        if (origen) {
          // el papelito sale del frasco y se despliega
          const rect = nota.getBoundingClientRect();
          gsap.from(nota, {
            x: origen.x - (rect.left + rect.width / 2), y: origen.y - (rect.top + rect.height / 2),
            scale: 0.12, rotation: giroOrigen, duration: 0.75, ease: 'back.out(1.25)',
          });
          origen = null;
        } else {
          gsap.from(nota, { x: dir * 70, opacity: 0, rotation: dir * 7, duration: 0.45, ease: 'power3.out' });
        }
      }
      if (vistas.size >= items.length && !guardado.leer('razones-fin', false)) {
        guardado.escribir('razones-fin', true);
        setTimeout(() => { confeti(); aviso('¡Las has leído todas!'); }, 600);
      }
    }
    abrirCapa('capa--razon', caja, {
      teclas: (e) => { if (e.key === 'ArrowRight') mover(1); else if (e.key === 'ArrowLeft') mover(-1); },
      alCerrar,
    });
    pintar();
  }

  // una razón dorada conseguida en el juego: cae al tarro y se abre su nota
  function agregar(j) {
    const clave = `d${j}`;
    let idx = items.findIndex((it) => it.clave === clave);
    if (idx >= 0) return idx;
    if (doradasTxt[j] == null) return -1;
    idx = items.push({ clave, j, texto: doradasTxt[j], dorada: true }) - 1;
    sprites[idx] = spritesDe(items[idx], idx);
    if (!encontradas.includes(j)) { encontradas.push(j); guardado.escribir('razones-doradas', encontradas); }
    if (iniciado) { soltar(idx); despertar(); } else quedan.push(idx);
    progreso();
    return idx;
  }
  api = {
    leerDorada(j, origen, alCerrar) {
      const idx = agregar(j);
      if (idx < 0) { alCerrar?.(); return; }
      leer(idx, null, { origen, alCerrar });
    },
  };

  // arranque: los papelitos caen cuando el frasco entra en pantalla
  alEntrar(lienzo, soltarTodos, '0px 0px -25% 0px');
  if ('IntersectionObserver' in window) new IntersectionObserver((es) => { visible = es[0].isIntersecting; }).observe(lienzo);
}
