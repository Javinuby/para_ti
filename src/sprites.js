// Dibujos del plataformas: se pintan una sola vez con roughjs sobre lienzos sueltos
// y luego el juego solo los copia en cada fotograma (así va fluido hasta en móviles viejos).
import { rough } from './dibujos.js';
import { rng } from './utiles.js';

const TINTA = '#5a3a28';
const PASTEL = ['#f8c5d0', '#fde08c', '#bfe0c8', '#bfe0e6', '#d8d0f0'];
export const CORAZON = new Path2D('M12 21s-7.5-4.6-9.6-9.2C.9 8.4 2.7 4.5 6.4 4.5c2.1 0 3.8 1.2 5.6 3.3 1.8-2.1 3.5-3.3 5.6-3.3 3.7 0 5.5 3.9 4 7.3C19.5 16.4 12 21 12 21z');

function hoja(w, h, PR) {
  const c = document.createElement('canvas');
  c.width = Math.ceil(w * PR);
  c.height = Math.ceil(h * PR);
  const x = c.getContext('2d');
  x.scale(PR, PR);
  return { c, x, rc: rough.canvas(c), w, h };
}
const trazo = (seed, extra = {}) => ({ stroke: TINTA, strokeWidth: 1.4, roughness: 0.8, bowing: 0.8, seed, ...extra });
const relleno = (color, seed, extra = {}) => trazo(seed, { fill: color, fillStyle: 'solid', ...extra });

// ---------- ella ----------
const POSES = {
  quieta: { pies: [[17, 47], [23, 47]], manos: [[11, 34], [29, 34]] },
  corre1: { pies: [[11, 45], [28, 43]], manos: [[29, 31], [11, 33]] },
  corre2: { pies: [[28, 45], [12, 43]], manos: [[11, 31], [29, 33]] },
  salta: { pies: [[15, 43], [26, 40]], manos: [[9, 16], [31, 18]] },
  cae: { pies: [[16, 46], [24, 46]], manos: [[8, 27], [32, 27]] },
  alegre: { pies: [[17, 47], [23, 47]], manos: [[9, 12], [31, 12]] },
};

function miembro(x, ax, ay, bx, by, color, grosor) {
  x.lineCap = 'round';
  x.strokeStyle = TINTA;
  x.lineWidth = grosor + 2.2;
  x.beginPath(); x.moveTo(ax, ay); x.lineTo(bx, by); x.stroke();
  x.strokeStyle = color;
  x.lineWidth = grosor;
  x.beginPath(); x.moveTo(ax, ay); x.lineTo(bx, by); x.stroke();
}

function prota(PR, pose, pelo) {
  const { c, x, rc, w, h } = hoja(40, 50, PR);
  const P = POSES[pose];
  const piel = '#f7d2b3';
  // melena larga por detrás
  rc.path('M11 10 C 8 20, 9 30, 13 35 L 27 35 C 31 30, 32 20, 29 10 Z', relleno(pelo, 3, { strokeWidth: 1.2 }));
  // brazos de atrás y piernas
  miembro(x, 26, 24, P.manos[1][0], P.manos[1][1], piel, 2.6);
  const vaquero = '#35405c';
  miembro(x, 17.5, 35, P.pies[0][0], P.pies[0][1] - 2, vaquero, 4);
  miembro(x, 22.5, 35, P.pies[1][0], P.pies[1][1] - 2, vaquero, 4);
  x.fillStyle = '#8a2f45';
  for (const [fx, fy] of P.pies) { x.beginPath(); x.ellipse(fx + 1, fy - 0.5, 4, 2.4, 0, 0, Math.PI * 2); x.fill(); }
  // vaqueros y camiseta azul con la cara de un dragón negro
  rc.polygon([[13.5, 32], [26.5, 32], [26.5, 38], [13.5, 38]], relleno(vaquero, 4, { roughness: 0.5, strokeWidth: 1.1 }));
  rc.polygon([[14.5, 21.5], [25.5, 21.5], [27.5, 35], [12.5, 35]], relleno('#3d6db5', 5, { stroke: '#1f3a66', roughness: 0.5 }));
  x.fillStyle = '#141118';
  x.beginPath(); x.ellipse(20, 29.6, 5.2, 3.7, 0, 0, Math.PI * 2); x.fill();
  x.beginPath(); x.moveTo(15.6, 28.5); x.lineTo(15.4, 23.2); x.lineTo(18.8, 27); x.closePath(); x.fill();
  x.beginPath(); x.moveTo(24.4, 28.5); x.lineTo(24.6, 23.2); x.lineTo(21.2, 27); x.closePath(); x.fill();
  x.fillStyle = '#7ee04f';
  [17.7, 22.3].forEach((ex) => { x.beginPath(); x.ellipse(ex, 30.1, 1.25, 0.95, 0, 0, Math.PI * 2); x.fill(); });
  // brazo de delante, con su manga
  miembro(x, 14, 24, P.manos[0][0], P.manos[0][1], piel, 2.6);
  x.fillStyle = '#3d6db5';
  x.beginPath(); x.arc(14, 24, 2.7, 0, Math.PI * 2); x.fill();
  // cabeza
  rc.circle(20, 12.5, 17, relleno(piel, 8, { strokeWidth: 1.3 }));
  rc.path('M11.5 12 C 10.5 4, 15 1.2, 20 1.2 C 25.5 1.2, 29.5 4.5, 28.5 12 C 27 8.5, 24 7, 20 7 C 16 7, 13 8.5, 11.5 12 Z', relleno(pelo, 9, { strokeWidth: 1.1 }));
  // flor amarilla en el pelo
  for (let i = 0; i < 5; i++) {
    const a = (i * 2 * Math.PI) / 5;
    rc.circle(27.5 + Math.cos(a) * 2.6, 5.5 + Math.sin(a) * 2.6, 3.4, relleno('#f6c445', 20 + i, { stroke: '#c8860f', strokeWidth: 0.8, roughness: 0.5 }));
  }
  x.fillStyle = '#6b3a10'; x.beginPath(); x.arc(27.5, 5.5, 1.5, 0, Math.PI * 2); x.fill();
  // cara
  x.fillStyle = '#3b2418';
  [[16.8, 13], [23.4, 13]].forEach(([ex, ey]) => { x.beginPath(); x.ellipse(ex, ey, 1.1, 1.5, 0, 0, Math.PI * 2); x.fill(); });
  x.fillStyle = 'rgba(232,110,140,.45)';
  [[14.6, 16.4], [25.6, 16.4]].forEach(([ex, ey]) => { x.beginPath(); x.arc(ex, ey, 1.9, 0, Math.PI * 2); x.fill(); });
  x.strokeStyle = '#7a3a3a'; x.lineWidth = 1.1; x.lineCap = 'round';
  x.beginPath(); x.arc(20.1, 15.6, 2.4, 0.2 * Math.PI, 0.8 * Math.PI); x.stroke();
  return { c, w, h, ax: 20, ay: 47 };
}

// ---------- él (mira hacia la izquierda, con un ramo de flores) ----------
function novio(PR, saludo) {
  const { c, x, rc, w, h } = hoja(44, 56, PR);
  const piel = '#f2c7a3';
  // piernas
  rc.polygon([[15, 40], [29, 40], [28, 53], [23, 53], [22, 44], [21, 44], [20, 53], [15, 53]], relleno('#3d4a63', 3));
  x.fillStyle = '#2a2420';
  [[16.5, 53.5], [25.5, 53.5]].forEach(([fx, fy]) => { x.beginPath(); x.ellipse(fx, fy, 4.5, 2.2, 0, 0, Math.PI * 2); x.fill(); });
  // brazo que saluda
  miembro(x, 30, 25, 36, saludo ? 11 : 17, piel, 2.8);
  // camisa azul
  rc.polygon([[14, 24], [30, 24], [31, 41], [13, 41]], relleno('#6f9fd0', 5, { stroke: '#2f5a8a' }));
  rc.line(22, 25, 22, 41, trazo(6, { stroke: '#2f5a8a', strokeWidth: 1 }));
  // brazo con el ramo
  miembro(x, 14, 26, 9, 36, piel, 2.8);
  rc.line(9, 36, 7, 28, trazo(7, { stroke: '#4f7a4c', strokeWidth: 1.6 }));
  rc.line(9, 36, 11, 28, trazo(8, { stroke: '#4f7a4c', strokeWidth: 1.6 }));
  [[5, 24, 0], [10.5, 22, 1], [8, 27.5, 2]].forEach(([fx, fy, k]) => {
    rc.circle(fx, fy, 6.5, relleno('#f6c445', 30 + k, { stroke: '#c8860f', strokeWidth: 0.9, roughness: 0.6 }));
    x.fillStyle = '#6b3a10'; x.beginPath(); x.arc(fx, fy, 1.4, 0, Math.PI * 2); x.fill();
  });
  // cabeza y pelo
  rc.circle(22, 14, 17, relleno(piel, 10, { strokeWidth: 1.3 }));
  rc.path('M13 14 C 11.5 4, 17 1, 22 1.4 C 28 1.6, 32.5 5, 31 14 C 29 9, 26 7.5, 22 8 C 18 8.4, 15 9.5, 13 14 Z', relleno('#3b2a22', 11, { strokeWidth: 1.1 }));
  x.fillStyle = '#3b2418';
  [[18.4, 14.6], [25.4, 14.6]].forEach(([ex, ey]) => { x.beginPath(); x.ellipse(ex, ey, 1.1, 1.5, 0, 0, Math.PI * 2); x.fill(); });
  x.fillStyle = 'rgba(232,110,140,.4)';
  [[16.4, 17.8], [27.6, 17.8]].forEach(([ex, ey]) => { x.beginPath(); x.arc(ex, ey, 1.8, 0, Math.PI * 2); x.fill(); });
  x.strokeStyle = '#7a3a3a'; x.lineWidth = 1.2; x.lineCap = 'round';
  x.beginPath(); x.arc(22, 17, 3, 0.15 * Math.PI, 0.85 * Math.PI); x.stroke();
  return { c, w, h, ax: 22, ay: 55 };
}

// ---------- objetos pequeños ----------
function flor(PR) {
  const { c, x, rc, w, h } = hoja(22, 22, PR);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    rc.circle(11 + Math.cos(a) * 6.2, 11 + Math.sin(a) * 6.2, 7.2, relleno('#f6c445', 40 + i, { stroke: '#c8860f', strokeWidth: 0.9, roughness: 0.6 }));
  }
  rc.circle(11, 11, 7, relleno('#6b3a10', 60, { stroke: '#3b1f06', strokeWidth: 0.9, roughness: 0.5 }));
  return { c, w, h };
}

function dorada(PR) {
  const { c, x, rc, w, h } = hoja(38, 28, PR);
  x.fillStyle = 'rgba(60,35,20,.25)';
  x.fillRect(5, 8, 28, 17);
  rc.rectangle(4, 5, 28, 17, relleno('#ffd24d', 70, { stroke: '#a8740a', strokeWidth: 1.4, roughness: 1 }));
  rc.polygon([[22, 5], [32, 5], [32, 15]], relleno('#e0a526', 71, { stroke: '#a8740a', strokeWidth: 1, roughness: 0.8 }));
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 ? 3.1 : 6.4;
    pts.push([14 + r * Math.cos(a), 14.5 + r * Math.sin(a)]);
  }
  rc.polygon(pts, relleno('#fff6c8', 72, { stroke: '#a8740a', strokeWidth: 0.9, roughness: 0.6 }));
  rc.line(22, 17, 28, 17, trazo(73, { stroke: '#a8740a', strokeWidth: 1 }));
  return { c, w, h };
}

function cartel(PR) {
  const { c, x, rc, w, h } = hoja(96, 62, PR);
  rc.rectangle(44, 30, 8, 30, relleno('#b98a58', 80, { strokeWidth: 1.3 }));
  rc.rectangle(2, 2, 92, 34, relleno('#f3dcae', 81, { strokeWidth: 1.6, roughness: 1.2 }));
  x.setLineDash([4, 3]);
  x.strokeStyle = 'rgba(138,47,69,.45)'; x.lineWidth = 1;
  x.strokeRect(6, 6, 84, 26);
  x.setLineDash([]);
  return { c, w, h, ax: 48, ay: 60 };
}

function muelle(PR) {
  const { c, x, rc, w, h } = hoja(30, 22, PR);
  rc.rectangle(4, 16, 22, 5, relleno('#d9b27c', 90, { strokeWidth: 1.2 }));
  rc.path('M15 17 C 1 11, 3 2, 9 2.5 C 12.5 3, 14.5 6, 15 8 C 15.5 6, 17.5 3, 21 2.5 C 27 2, 29 11, 15 17 Z', relleno('#e4788f', 91, { stroke: '#8a2f45', strokeWidth: 1.4 }));
  rc.line(8, 6, 11, 4.4, trazo(92, { stroke: 'rgba(255,255,255,.8)', strokeWidth: 1.5, roughness: 0.4 }));
  return { c, w, h, ax: 15, ay: 21 };
}

function bandera(PR, activa) {
  const { c, x, rc, w, h } = hoja(30, 60, PR);
  rc.line(7, 6, 7, 57, trazo(100, { strokeWidth: 2, stroke: '#8b6a3e' }));
  rc.circle(7, 5, 4.5, relleno('#e9c46a', 101, { strokeWidth: 1, roughness: 0.5 }));
  rc.polygon([[8, 7], [27, 14], [8, 22]], relleno(activa ? '#f6c445' : '#d6cfc0', 102, { stroke: activa ? '#a8740a' : '#9a9283', strokeWidth: 1.3 }));
  if (activa) {
    x.fillStyle = '#8a2f45';
    x.save(); x.translate(10.5, 8.6); x.scale(0.45, 0.45); x.fill(CORAZON); x.restore();
  }
  rc.ellipse(7, 57, 15, 6, relleno('#c9b896', 103, { strokeWidth: 1, roughness: 0.8 }));
  return { c, w, h, ax: 7, ay: 57 };
}

function sol(PR) {
  const { c, x, rc, w, h } = hoja(100, 100, PR);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    const r1 = 31, r2 = i % 2 ? 40 : 47;
    rc.line(50 + Math.cos(a) * r1, 50 + Math.sin(a) * r1, 50 + Math.cos(a) * r2, 50 + Math.sin(a) * r2, trazo(110 + i, { stroke: '#e9a82a', strokeWidth: 2.4, roughness: 1 }));
  }
  rc.circle(50, 50, 52, relleno('#ffd96a', 130, { stroke: '#e9a82a', strokeWidth: 2, roughness: 1.2 }));
  x.fillStyle = '#7a3a3a'; x.lineWidth = 1.4; x.strokeStyle = '#7a3a3a'; x.lineCap = 'round';
  [[42, 47], [58, 47]].forEach(([ex, ey]) => { x.beginPath(); x.arc(ex, ey, 1.6, 0, Math.PI * 2); x.fill(); });
  x.beginPath(); x.arc(50, 52, 6, 0.2 * Math.PI, 0.8 * Math.PI); x.stroke();
  return { c, w, h };
}

function nubeSuelta(PR, k) {
  const { c, x, rc, w, h } = hoja(80, 36, PR);
  const gr = [
    [[16, 24, 22], [34, 15, 26], [54, 22, 24], [66, 26, 16]],
    [[14, 26, 18], [30, 18, 22], [48, 12, 26], [64, 24, 20]],
    [[18, 24, 24], [40, 14, 28], [62, 25, 20]],
  ][k % 3];
  const op = { fill: '#fffdf6', fillStyle: 'solid', stroke: '#9ec3d0', strokeWidth: 1.4, roughness: 1 };
  gr.forEach(([cx, cy, d], i) => rc.circle(cx, cy, d, { ...op, seed: 140 + k * 9 + i }));
  x.fillStyle = '#fffdf6';
  gr.forEach(([cx, cy, d]) => { x.beginPath(); x.arc(cx, cy, d / 2 - 1.2, 0, Math.PI * 2); x.fill(); });
  x.fillRect(12, 22, 56, 8);
  rc.line(12, 31, 68, 31, trazo(150 + k, { stroke: '#9ec3d0', strokeWidth: 1.4 }));
  return { c, w, h };
}

// ---------- paisaje lejano (se repite sin costuras) ----------
function colinas(PR, { alto, ancho, color, borde, fuerte, semilla, arboles, flores }) {
  const { c, x, rc, w, h } = hoja(ancho, alto, PR);
  const r = rng(semilla);
  const bultos = [];
  const n = Math.round(ancho / 150);
  for (let i = 0; i < n; i++) bultos.push({ cx: (i + 0.5) * (ancho / n) + (r() - 0.5) * 40, rx: 90 + r() * 70, ry: alto * (0.5 + r() * 0.3) });
  for (const b of bultos) {
    for (const dx of [-ancho, 0, ancho]) {
      rc.ellipse(b.cx + dx, alto + 8, b.rx * 2, b.ry * 2, { fill: color, fillStyle: 'solid', stroke: borde, strokeWidth: 1.6, roughness: 1.3, seed: semilla + Math.round(b.cx) });
    }
  }
  x.fillStyle = color;
  x.fillRect(0, alto - 6, ancho, 8);
  for (let i = 0; i < (arboles || 0); i++) {
    const tx = ((i + 0.3 + r() * 0.4) * ancho) / arboles;
    const th = 14 + r() * 8;
    rc.line(tx, alto - 4, tx, alto - 4 - th, trazo(semilla + 200 + i, { stroke: '#7a5a3a', strokeWidth: 2.4 }));
    rc.circle(tx, alto - 8 - th, 16 + r() * 8, relleno(fuerte, semilla + 210 + i, { stroke: borde, strokeWidth: 1.4 }));
  }
  for (let i = 0; i < (flores || 0); i++) {
    const fx = r() * ancho;
    const fy = alto - 8 + r() * 4;
    rc.circle(fx, fy - 4 - r() * 14, 4.2, relleno(i % 3 ? '#f6c445' : '#fffdf6', semilla + 300 + i, { stroke: '#c8860f', strokeWidth: 0.8, roughness: 0.5 }));
  }
  return { c, w, h };
}

// ---------- plataformas ----------
function bloque(PR, ancho, alto) {
  const pad = 9;
  const { c, x, rc, w, h } = hoja(ancho, alto + pad, PR);
  const r = rng(Math.round(ancho * 7 + alto));
  // tierra
  rc.rectangle(1, pad + 5, ancho - 2, alto - 5, relleno('#c79a62', 160, { strokeWidth: 1.7, roughness: 1.4 }));
  const trazos = Math.min(140, Math.round((ancho * alto) / 700));
  for (let i = 0; i < trazos; i++) {
    const px = 6 + r() * (ancho - 14);
    const py = pad + 22 + r() * (alto - 30);
    if (py > h - 4) continue;
    if (r() < 0.55) rc.line(px, py, px + 6 + r() * 6, py - 2 + r() * 5, trazo(170 + i, { stroke: '#a67a45', strokeWidth: 1.1, roughness: 0.6 }));
    else rc.ellipse(px, py, 4 + r() * 3, 3 + r() * 2, relleno('#e6c590', 170 + i, { stroke: '#a67a45', strokeWidth: 0.8, roughness: 0.5 }));
  }
  // costura de fieltro bajo el césped
  x.setLineDash([5, 4]);
  x.strokeStyle = 'rgba(255,248,230,.8)';
  x.lineWidth = 1.2;
  x.beginPath(); x.moveTo(5, pad + 20); x.lineTo(ancho - 5, pad + 20); x.stroke();
  x.setLineDash([]);
  // césped
  rc.rectangle(0, pad, ancho, 13, relleno('#92c47c', 161, { stroke: '#4d7d3d', strokeWidth: 1.7, roughness: 1.5 }));
  for (let px = 5; px < ancho - 3; px += 8 + r() * 6) {
    const alt = 3 + r() * 5;
    rc.linearPath([[px - 2, pad + 1], [px + (r() - 0.5) * 3, pad - alt], [px + 2, pad + 1]], trazo(300 + Math.round(px), { stroke: '#4d7d3d', strokeWidth: 1.3, roughness: 0.6 }));
  }
  return { c, w, h, oy: pad };
}

function tabla(PR, ancho, k, movil) {
  const { c, x, rc, w, h } = hoja(ancho, 20, PR);
  rc.rectangle(1, 3, ancho - 2, 12, relleno('#e6c48c', 400 + k, { strokeWidth: 1.5, roughness: 1.2 }));
  const col = movil ? '#bfe0c8' : PASTEL[k % PASTEL.length];
  rc.rectangle(3, 3, ancho - 6, 5, { fill: col, fillStyle: 'solid', stroke: 'none', roughness: 0.4, seed: 410 + k });
  x.strokeStyle = 'rgba(255,255,255,.7)'; x.lineWidth = 1.4;
  for (let px = 6; px < ancho - 6; px += 7) { x.beginPath(); x.moveTo(px, 8); x.lineTo(px + 3, 3.4); x.stroke(); }
  [6, ancho - 6].forEach((px, i) => rc.circle(px, 11.5, 2.6, relleno('#8b6a3e', 420 + i, { strokeWidth: 0.7, roughness: 0.4 })));
  if (movil) {
    x.fillStyle = '#4f7a4c';
    x.beginPath(); x.moveTo(ancho / 2 - 9, 11.5); x.lineTo(ancho / 2 - 4, 8.8); x.lineTo(ancho / 2 - 4, 14.2); x.fill();
    x.beginPath(); x.moveTo(ancho / 2 + 9, 11.5); x.lineTo(ancho / 2 + 4, 8.8); x.lineTo(ancho / 2 + 4, 14.2); x.fill();
  }
  return { c, w, h, oy: 3 };
}

function nube(PR, ancho, k) {
  const { c, x, rc, w, h } = hoja(ancho, 28, PR);
  const n = Math.max(3, Math.round(ancho / 20));
  const bolas = [];
  for (let i = 0; i < n; i++) {
    const u = n === 1 ? 0.5 : i / (n - 1);
    bolas.push([10 + u * (ancho - 20), 16 - Math.sin(u * Math.PI) * 5 + (i % 2) * 1.5, 15 + Math.sin(u * Math.PI) * 6]);
  }
  bolas.forEach(([cx, cy, d], i) => rc.circle(cx, cy, d, { fill: '#fffdf6', fillStyle: 'solid', stroke: '#9ec3d0', strokeWidth: 1.4, roughness: 1, seed: 500 + k * 11 + i }));
  x.fillStyle = '#fffdf6';
  bolas.forEach(([cx, cy, d]) => { x.beginPath(); x.arc(cx, cy, d / 2 - 1.2, 0, Math.PI * 2); x.fill(); });
  x.fillRect(10, 14, ancho - 20, 8);
  rc.line(10, 22, ancho - 10, 22, trazo(520 + k, { stroke: '#9ec3d0', strokeWidth: 1.4 }));
  return { c, w, h, oy: 8 };
}

// ---------- adornos del suelo ----------
function mata(PR, k) {
  const { c, x, rc, w, h } = hoja(40, 24, PR);
  [[11, 15, 16], [22, 12, 20], [32, 16, 14]].forEach(([cx, cy, d], i) => rc.circle(cx, cy, d, relleno(k ? '#7fb36b' : '#9ccd86', 600 + k * 5 + i, { stroke: '#4d7d3d', strokeWidth: 1.3 })));
  x.fillStyle = k ? '#7fb36b' : '#9ccd86';
  [[11, 15, 16], [22, 12, 20], [32, 16, 14]].forEach(([cx, cy, d]) => { x.beginPath(); x.arc(cx, cy, d / 2 - 1, 0, Math.PI * 2); x.fill(); });
  x.fillRect(8, 15, 28, 6);
  [[17, 9], [27, 17]].forEach(([fx, fy], i) => rc.circle(fx, fy, 4, relleno(i ? '#fffdf6' : '#f8c5d0', 610 + i, { stroke: '#a8506a', strokeWidth: 0.7, roughness: 0.4 })));
  return { c, w, h, ax: 20, ay: 22 };
}
function florita(PR, k) {
  const col = [['#fffdf6', '#b9b09c'], ['#f8a5b8', '#b4506a'], ['#f6c445', '#c8860f']][k % 3];
  const { c, x, rc, w, h } = hoja(16, 26, PR);
  rc.line(8, 24, 8, 11, trazo(620 + k, { stroke: '#4f7a4c', strokeWidth: 1.4 }));
  rc.path('M8 19 C 12 17, 14 18, 15 20 C 12 22, 9 21, 8 19 Z', relleno('#8fb08a', 625 + k, { stroke: '#4f7a4c', strokeWidth: 0.9, roughness: 0.5 }));
  for (let i = 0; i < 5; i++) {
    const a = (i * 2 * Math.PI) / 5 - Math.PI / 2;
    rc.circle(8 + Math.cos(a) * 3.4, 8 + Math.sin(a) * 3.4, 4.2, relleno(col[0], 630 + k * 7 + i, { stroke: col[1], strokeWidth: 0.8, roughness: 0.4 }));
  }
  x.fillStyle = '#e9a82a'; x.beginPath(); x.arc(8, 8, 1.7, 0, Math.PI * 2); x.fill();
  return { c, w, h, ax: 8, ay: 24 };
}
function hierba(PR) {
  const { c, rc, w, h } = hoja(22, 14, PR);
  [[4, 8], [9, 3], [13, 6], [18, 9]].forEach(([px, alt], i) => rc.linearPath([[px - 2, 13], [px, 13 - alt - 3], [px + 2, 13]], trazo(640 + i, { stroke: '#4d7d3d', strokeWidth: 1.3, roughness: 0.6 })));
  return { c, w, h, ax: 11, ay: 13 };
}

// ---------- todo junto ----------
export function crearSprites(PR, { pelo = '#4a2f22' } = {}) {
  const S = { PR, prota: {}, novio: [novio(PR, false), novio(PR, true)] };
  for (const p of Object.keys(POSES)) S.prota[p] = prota(PR, p, pelo);
  S.flor = flor(PR);
  S.dorada = dorada(PR);
  S.cartel = cartel(PR);
  S.muelle = muelle(PR);
  S.bandera = [bandera(PR, false), bandera(PR, true)];
  S.sol = sol(PR);
  S.nubes = [0, 1, 2].map((k) => nubeSuelta(PR, k));
  S.lejos = colinas(PR, { alto: 130, ancho: 720, color: '#cfe5c9', borde: '#9fc49a', fuerte: '#b6d6ae', semilla: 11 });
  S.cerca = colinas(PR, { alto: 96, ancho: 720, color: '#b3d9a3', borde: '#78a96b', fuerte: '#8fc07a', semilla: 29, arboles: 4, flores: 18 });
  S.mata = [mata(PR, 0), mata(PR, 1)];
  S.florita = [0, 1, 2].map((k) => florita(PR, k));
  S.hierba = hierba(PR);
  const cache = new Map();
  const dar = (clave, f) => { if (!cache.has(clave)) cache.set(clave, f()); return cache.get(clave); };
  S.bloque = (w, h) => dar(`b${w}x${h}`, () => bloque(PR, w, h));
  S.tabla = (w, k, movil = false) => dar(`t${w}-${k}-${movil}`, () => tabla(PR, w, k, movil));
  S.nube = (w, k) => dar(`n${w}-${k}`, () => nube(PR, w, k));
  return S;
}
