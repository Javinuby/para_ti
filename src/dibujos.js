// Dibujitos "hechos a mano" (trazo irregular tipo rotulador) generados con roughjs.
// Cada función devuelve un <svg> listo para colocar. Con la misma `seed` sale siempre igual.
import rough from 'roughjs';

const NS = 'http://www.w3.org/2000/svg';
const gen = rough.generator();

export const COLOR = {
  amarillo: '#f6c445', amarilloOsc: '#c8860f', centro: '#6b3a10',
  salvia: '#8fb08a', salviaOsc: '#4f7a4c',
  rosa: '#e4788f', vino: '#8a2f45', crema: '#fff8e6', tinta: '#3d2b26',
};

function lienzo(ancho, alto, tam) {
  const n = document.createElementNS(NS, 'svg');
  n.setAttribute('viewBox', `0 0 ${ancho} ${alto}`);
  n.setAttribute('width', tam);
  n.setAttribute('height', +(tam * alto / ancho).toFixed(1));
  n.setAttribute('class', 'dib');
  n.setAttribute('aria-hidden', 'true');
  n.setAttribute('focusable', 'false');
  return n;
}
function pintar(padre, dibujo) {
  for (const p of gen.toPaths(dibujo)) {
    const n = document.createElementNS(NS, 'path');
    n.setAttribute('d', p.d);
    n.setAttribute('stroke', p.stroke);
    n.setAttribute('stroke-width', p.strokeWidth);
    n.setAttribute('fill', p.fill || 'none');
    n.setAttribute('stroke-linecap', 'round');
    n.setAttribute('stroke-linejoin', 'round');
    padre.append(n);
  }
}
function grupo(padre, transform) {
  const g = document.createElementNS(NS, 'g');
  if (transform) g.setAttribute('transform', transform);
  padre.append(g);
  return g;
}
const hoja = (x, y, giro, escala = 1, espejo = false) =>
  `translate(${x} ${y}) rotate(${giro}) scale(${espejo ? -escala : escala} ${escala})`;
const HOJA = 'M0 0 C 6 -12, 20 -16, 34 -10 C 28 3, 12 8, 0 0 Z';

// Flor amarilla (margarita) con tallo y hojas
export function flor({ tam = 120, seed = 1, color = COLOR.amarillo, borde = COLOR.amarilloOsc, petalos = 9, tallo = true } = {}) {
  const W = 120;
  const H = tallo ? 172 : 112;
  const n = lienzo(W, H, tam);
  const cx = 60;
  const cy = 54;
  if (tallo) {
    pintar(n, gen.curve([[60, 82], [55, 106], [65, 136], [58, 170]], { stroke: COLOR.salviaOsc, strokeWidth: 3.4, roughness: 0.9, seed }));
    pintar(grupo(n, hoja(57, 132, 200, 1.05, true)), gen.path(HOJA, { fill: COLOR.salvia, stroke: COLOR.salviaOsc, strokeWidth: 1.6, fillStyle: 'solid', roughness: 1, seed: seed + 1 }));
    pintar(grupo(n, hoja(62, 116, -20, 1.0)), gen.path(HOJA, { fill: COLOR.salvia, stroke: COLOR.salviaOsc, strokeWidth: 1.6, fillStyle: 'solid', roughness: 1, seed: seed + 2 }));
  }
  for (let i = 0; i < petalos; i++) {
    const g = grupo(n, `rotate(${(360 / petalos * i).toFixed(1)} ${cx} ${cy})`);
    pintar(g, gen.path(
      `M${cx} ${cy} C ${cx - 13} ${cy - 14}, ${cx - 11} ${cy - 40}, ${cx} ${cy - 48} C ${cx + 11} ${cy - 40}, ${cx + 13} ${cy - 14}, ${cx} ${cy} Z`,
      { fill: color, stroke: borde, strokeWidth: 1.5, fillStyle: 'solid', roughness: 1.1, seed: seed + i * 3 },
    ));
  }
  pintar(n, gen.circle(cx, cy, 25, { fill: COLOR.centro, stroke: '#3b1f06', strokeWidth: 1.4, fillStyle: 'hachure', hachureGap: 2.8, roughness: 1.3, seed }));
  return n;
}

// Corazón de rotulador
export function corazon({ tam = 60, seed = 1, color = COLOR.rosa, borde = COLOR.vino, relleno = 'hachure' } = {}) {
  const n = lienzo(100, 90, tam);
  pintar(n, gen.path(
    'M50 84 C 8 54, -4 24, 20 9 C 35 0, 47 8, 50 20 C 53 8, 65 0, 80 9 C 104 24, 92 54, 50 84 Z',
    { fill: color, stroke: borde, strokeWidth: 2.2, fillStyle: relleno, hachureGap: 5, fillWeight: 2.2, roughness: 1.3, seed },
  ));
  return n;
}

// Estrella de cinco puntas
export function estrella({ tam = 50, seed = 1, color = COLOR.amarillo, borde = COLOR.amarilloOsc, puntas = 5, fino = 20 } = {}) {
  const n = lienzo(100, 100, tam);
  const pts = [];
  for (let i = 0; i < puntas * 2; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / puntas;
    const r = i % 2 ? fino : 46;
    pts.push([50 + r * Math.cos(a), 52 + r * Math.sin(a)]);
  }
  pintar(n, gen.polygon(pts, { fill: color, stroke: borde, strokeWidth: 2, fillStyle: 'solid', roughness: 1.3, seed }));
  return n;
}
// Destello de cuatro puntas
export const destello = (o = {}) => estrella({ puntas: 4, fino: 9, ...o });

// Ramita con hojas
export function ramita({ tam = 150, seed = 1, color = COLOR.salvia, borde = COLOR.salviaOsc, hojas = 6 } = {}) {
  const n = lienzo(170, 100, tam);
  pintar(n, gen.curve([[6, 88], [50, 68], [104, 56], [158, 24]], { stroke: borde, strokeWidth: 2.8, roughness: 0.8, seed }));
  for (let i = 0; i < hojas; i++) {
    const p = (i + 1) / (hojas + 1);
    const x = 6 + p * 150;
    const y = 88 - p * 64 - Math.sin(p * 3.1) * 6;
    const arriba = i % 2 === 0;
    pintar(grupo(n, hoja(x, y, arriba ? -48 : 42, 0.8 + p * 0.35, !arriba)), gen.path(HOJA, { fill: color, stroke: borde, strokeWidth: 1.5, fillStyle: 'solid', roughness: 1, seed: seed + i * 5 }));
  }
  return n;
}

// Garabato en espiral
export function espiral({ tam = 80, seed = 1, color = COLOR.vino } = {}) {
  const n = lienzo(100, 100, tam);
  const pts = [];
  for (let a = 0; a < Math.PI * 4.4; a += 0.28) {
    const r = 3 + a * 3.3;
    pts.push([50 + r * Math.cos(a), 50 + r * Math.sin(a)]);
  }
  pintar(n, gen.curve(pts, { stroke: color, strokeWidth: 2.2, roughness: 1, seed }));
  return n;
}

// Flecha curva
export function flecha({ tam = 110, seed = 1, color = COLOR.vino } = {}) {
  const n = lienzo(120, 74, tam);
  pintar(n, gen.curve([[6, 64], [30, 22], [70, 10], [108, 30]], { stroke: color, strokeWidth: 2.6, roughness: 1, seed }));
  pintar(n, gen.linearPath([[91, 15], [110, 31], [88, 43]], { stroke: color, strokeWidth: 2.6, roughness: 1, seed: seed + 1 }));
  return n;
}

// Línea ondulada (subrayado)
export function onda({ tam = 120, seed = 1, color = COLOR.rosa, ciclos = 6 } = {}) {
  const n = lienzo(160, 24, tam);
  const pts = [];
  for (let i = 0; i <= ciclos * 2; i++) pts.push([6 + (i * 148) / (ciclos * 2), 12 + (i % 2 ? 7 : -7)]);
  pintar(n, gen.curve(pts, { stroke: color, strokeWidth: 3, roughness: 0.9, seed }));
  return n;
}

// Puntitos (rastro)
export function puntos({ tam = 120, seed = 1, color = COLOR.vino, cuantos = 9 } = {}) {
  const n = lienzo(160, 60, tam);
  for (let i = 0; i < cuantos; i++) {
    const p = i / (cuantos - 1);
    pintar(n, gen.circle(10 + p * 140, 30 + Math.sin(p * 6.2) * 16, 5 + (i % 2), { fill: color, stroke: color, fillStyle: 'solid', roughness: 1.2, seed: seed + i }));
  }
  return n;
}

// Clip metálico
export function clip({ tam = 40, seed = 1, color = '#8b8f99' } = {}) {
  const n = lienzo(40, 100, tam);
  pintar(n, gen.path('M14 70 V20 a8 8 0 0 1 16 0 V76 a12 12 0 0 1 -24 0 V28', { stroke: color, strokeWidth: 3.4, roughness: 0.7, seed }));
  return n;
}

// Capullo / pétalo suelto
export function petalo({ tam = 40, seed = 1, color = COLOR.amarillo, borde = COLOR.amarilloOsc } = {}) {
  const n = lienzo(60, 80, tam);
  pintar(n, gen.path('M30 76 C 6 58, 4 22, 30 4 C 56 22, 54 58, 30 76 Z', { fill: color, stroke: borde, strokeWidth: 1.8, fillStyle: 'solid', roughness: 1.2, seed }));
  return n;
}

// Marco irregular (para rodear algo, p. ej. un sello)
export function marco({ ancho = 200, alto = 120, seed = 1, color = COLOR.vino, grosor = 2.2 } = {}) {
  const n = lienzo(ancho, alto, ancho);
  pintar(n, gen.rectangle(4, 4, ancho - 8, alto - 8, { stroke: color, strokeWidth: grosor, roughness: 1.4, seed }));
  return n;
}

// Guirnalda de banderines colgada de una cuerda
export function guirnalda({ tam = 400, seed = 1, banderines = 7, colores = ['#f8c5d0', '#f6c445', '#cfe3c8', '#fff4d6', '#e4788f', '#bfe0e6'] } = {}) {
  const W = 400;
  const H = 104;
  const n = lienzo(W, H, tam);
  n.setAttribute('class', 'dib guirnalda');
  const cuerda = [];
  for (let i = 0; i <= 20; i++) cuerda.push([(i / 20) * W, 8 + 26 * Math.sin((Math.PI * i) / 20)]);
  pintar(n, gen.curve(cuerda, { stroke: '#e9d3a4', strokeWidth: 2.2, roughness: 0.8, seed }));
  for (let i = 0; i < banderines; i++) {
    const p = (i + 0.5) / banderines;
    const x = p * W;
    const y = 8 + 26 * Math.sin(Math.PI * p);
    const g = grupo(n, `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
    g.setAttribute('class', 'banderin');
    g.setAttribute('data-px', x.toFixed(1));
    g.setAttribute('data-py', y.toFixed(1));
    pintar(g, gen.polygon([[-17, 0], [17, 0], [0, 50]], { fill: colores[i % colores.length], fillStyle: 'solid', stroke: '#6b4a34', strokeWidth: 1.3, roughness: 1.2, seed: seed + i }));
    const adorno = i % 3;
    if (adorno === 0) {
      pintar(grupo(g, 'translate(0 9) scale(.62)'), gen.path('M0 6 C -7 -2, -16 6, 0 20 C 16 6, 7 -2, 0 6 Z', { fill: COLOR.vino, fillStyle: 'solid', stroke: COLOR.vino, strokeWidth: 1, roughness: 1, seed: seed + i * 2 }));
    } else if (adorno === 1) {
      pintar(grupo(g, 'translate(0 17)'), gen.circle(0, 0, 9, { fill: COLOR.amarillo, fillStyle: 'solid', stroke: COLOR.amarilloOsc, strokeWidth: 1.2, roughness: 1.2, seed: seed + i }));
      pintar(grupo(g, 'translate(0 17)'), gen.circle(0, 0, 3.5, { fill: COLOR.centro, fillStyle: 'solid', stroke: COLOR.centro, strokeWidth: 1, roughness: 1, seed: seed + i }));
    } else {
      pintar(grupo(g, 'translate(0 16)'), gen.polygon([[0, -9], [3, -3], [9, 0], [3, 3], [0, 9], [-3, 3], [-9, 0], [-3, -3]], { fill: '#fffdf6', fillStyle: 'solid', stroke: COLOR.vino, strokeWidth: 1, roughness: 1, seed: seed + i }));
    }
  }
  return n;
}

// Mariposa (las alas llevan la clase "ala" para poder aletear)
export function mariposa({ tam = 44, seed = 1, color = '#f8a5b8', borde = '#8a2f45', dentro = '#ffe9a8' } = {}) {
  const n = lienzo(80, 64, tam);
  n.setAttribute('class', 'dib mariposa');
  [-1, 1].forEach((lado, k) => {
    const X = (x) => 40 + lado * (x - 40);
    const g = grupo(n);
    g.setAttribute('class', 'ala');
    pintar(g, gen.path(`M${X(40)} 30 C ${X(26)} 4, ${X(4)} 2, ${X(5)} 18 C ${X(6)} 31, ${X(24)} 37, ${X(40)} 31 Z`, { fill: color, fillStyle: 'solid', stroke: borde, strokeWidth: 1.6, roughness: 1.1, seed: seed + k }));
    pintar(g, gen.path(`M${X(40)} 33 C ${X(30)} 40, ${X(14)} 52, ${X(22)} 55 C ${X(34)} 58, ${X(41)} 46, ${X(40)} 33 Z`, { fill: color, fillStyle: 'solid', stroke: borde, strokeWidth: 1.6, roughness: 1.1, seed: seed + 5 + k }));
    pintar(g, gen.circle(X(19), 18, 8, { fill: dentro, fillStyle: 'solid', stroke: borde, strokeWidth: 1, roughness: 1, seed: seed + 9 + k }));
  });
  pintar(n, gen.path('M40 14 L40 50', { stroke: borde, strokeWidth: 3.6, roughness: 0.6, seed }));
  pintar(n, gen.curve([[40, 15], [36, 6], [31, 3]], { stroke: borde, strokeWidth: 1.4, roughness: 0.6, seed: seed + 1 }));
  pintar(n, gen.curve([[40, 15], [44, 6], [49, 3]], { stroke: borde, strokeWidth: 1.4, roughness: 0.6, seed: seed + 2 }));
  return n;
}

// Sello de correos redondo con texto alrededor
let contadorSello = 0;
export function sello({ tam = 110, seed = 1, color = '#fbe9cf', texto = 'SIEMPRE JUNTOS · SIEMPRE JUNTOS · ' } = {}) {
  const n = lienzo(120, 120, tam);
  n.setAttribute('class', 'dib sello');
  const id = `sello-${++contadorSello}`;
  const defs = document.createElementNS(NS, 'defs');
  const ruta = document.createElementNS(NS, 'path');
  ruta.setAttribute('id', id);
  ruta.setAttribute('d', 'M60 60 m-45 0 a45 45 0 1 1 90 0 a45 45 0 1 1 -90 0');
  defs.append(ruta);
  n.append(defs);
  pintar(n, gen.circle(60, 60, 112, { stroke: color, strokeWidth: 2.6, roughness: 1.4, seed }));
  pintar(n, gen.circle(60, 60, 74, { stroke: color, strokeWidth: 1.6, roughness: 1.2, seed: seed + 1 }));
  const t = document.createElementNS(NS, 'text');
  t.setAttribute('fill', color);
  t.setAttribute('font-size', '10.5');
  t.setAttribute('font-family', "'Special Elite', 'Courier New', monospace");
  const tp = document.createElementNS(NS, 'textPath');
  tp.setAttribute('href', `#${id}`);
  tp.setAttribute('textLength', '280');
  tp.setAttribute('lengthAdjust', 'spacing');
  tp.textContent = texto;
  t.append(tp);
  n.append(t);
  pintar(grupo(n, 'translate(60 58) scale(.55)'), gen.path('M0 22 C -26 4, -30 -14, -14 -20 C -6 -23, -1 -17, 0 -12 C 1 -17, 6 -23, 14 -20 C 30 -14, 26 4, 0 22 Z', { fill: color, fillStyle: 'solid', stroke: color, strokeWidth: 1.4, roughness: 1.2, seed: seed + 2 }));
  return n;
}

// Lápiz tumbado
export function lapiz({ tam = 150, seed = 1, color = '#f6c445' } = {}) {
  const n = lienzo(170, 26, tam);
  pintar(n, gen.rectangle(32, 4, 100, 18, { fill: color, fillStyle: 'solid', stroke: '#8a5a12', strokeWidth: 1.5, roughness: 1, seed }));
  for (let i = 0; i < 4; i++) pintar(n, gen.line(48 + i * 20, 5, 48 + i * 20, 21, { stroke: 'rgba(138,90,18,.55)', strokeWidth: 1.2, roughness: 0.8, seed: seed + i }));
  pintar(n, gen.polygon([[32, 4], [32, 22], [6, 13]], { fill: '#f1d3a0', fillStyle: 'solid', stroke: '#8a5a12', strokeWidth: 1.4, roughness: 1, seed: seed + 5 }));
  pintar(n, gen.polygon([[14, 10], [14, 16], [6, 13]], { fill: '#3d2b26', fillStyle: 'solid', stroke: '#3d2b26', strokeWidth: 1, roughness: 0.6, seed: seed + 6 }));
  pintar(n, gen.rectangle(132, 4, 14, 18, { fill: '#c9ccd3', fillStyle: 'solid', stroke: '#7a7e88', strokeWidth: 1.3, roughness: 0.8, seed: seed + 7 }));
  pintar(n, gen.rectangle(146, 4, 18, 18, { fill: '#f2a1b3', fillStyle: 'solid', stroke: '#b4506a', strokeWidth: 1.3, roughness: 1, seed: seed + 8 }));
  return n;
}

// Tijeras
export function tijeras({ tam = 90, seed = 1 } = {}) {
  const n = lienzo(100, 100, tam);
  pintar(n, gen.polygon([[50, 52], [90, 6], [95, 12], [54, 56]], { fill: '#dfe3ea', fillStyle: 'solid', stroke: '#6b7080', strokeWidth: 1.4, roughness: 0.9, seed }));
  pintar(n, gen.polygon([[50, 52], [10, 6], [5, 12], [46, 56]], { fill: '#cdd2db', fillStyle: 'solid', stroke: '#6b7080', strokeWidth: 1.4, roughness: 0.9, seed: seed + 1 }));
  pintar(n, gen.ellipse(32, 80, 30, 24, { stroke: COLOR.vino, strokeWidth: 5, roughness: 1, seed: seed + 2 }));
  pintar(n, gen.ellipse(68, 80, 30, 24, { stroke: COLOR.rosa, strokeWidth: 5, roughness: 1, seed: seed + 3 }));
  pintar(n, gen.circle(50, 52, 6, { fill: '#8b8f99', fillStyle: 'solid', stroke: '#555a66', strokeWidth: 1, roughness: 0.6, seed: seed + 4 }));
  return n;
}

// Rollo de cinta washi
export function rollo({ tam = 62, seed = 1, color = '#f8c5d0', borde = '#c46b82' } = {}) {
  const n = lienzo(80, 76, tam);
  pintar(n, gen.polygon([[44, 62], [78, 70], [76, 58], [58, 52]], { fill: color, fillStyle: 'solid', stroke: borde, strokeWidth: 1.2, roughness: 1, seed: seed + 3 }));
  pintar(n, gen.circle(38, 38, 68, { fill: color, fillStyle: 'solid', stroke: borde, strokeWidth: 1.8, roughness: 1.1, seed }));
  for (let i = 0; i < 6; i++) pintar(n, gen.line(14 + i * 9, 18 + (i % 2) * 6, 22 + i * 9, 8 + (i % 2) * 6, { stroke: 'rgba(255,255,255,.6)', strokeWidth: 3, roughness: 0.6, seed: seed + i }));
  pintar(n, gen.circle(38, 38, 24, { fill: '#fff8e6', fillStyle: 'solid', stroke: borde, strokeWidth: 1.5, roughness: 1, seed: seed + 1 }));
  pintar(n, gen.circle(38, 38, 11, { fill: '#e7d6b4', fillStyle: 'solid', stroke: '#9b8458', strokeWidth: 1, roughness: 0.8, seed: seed + 2 }));
  return n;
}

// Botón de costura
export function boton({ tam = 30, seed = 1, color = '#e4788f' } = {}) {
  const n = lienzo(40, 40, tam);
  pintar(n, gen.circle(20, 20, 34, { fill: color, fillStyle: 'solid', stroke: 'rgba(60,20,30,.6)', strokeWidth: 1.5, roughness: 1, seed }));
  pintar(n, gen.circle(20, 20, 24, { stroke: 'rgba(255,255,255,.55)', strokeWidth: 1.4, roughness: 0.8, seed: seed + 1 }));
  [[15, 15], [25, 15], [15, 25], [25, 25]].forEach(([x, y], i) => pintar(n, gen.circle(x, y, 3.4, { fill: 'rgba(40,10,20,.75)', fillStyle: 'solid', stroke: 'rgba(40,10,20,.75)', strokeWidth: 1, roughness: 0.5, seed: seed + 2 + i })));
  return n;
}

export const CATALOGO = { flor, corazon, estrella, destello, ramita, espiral, flecha, onda, puntos, clip, petalo, guirnalda, mariposa, sello, lapiz, tijeras, rollo, boton };

// Dibuja directamente sobre un contexto de canvas con roughjs (lo usa el frasco).
export { rough };
