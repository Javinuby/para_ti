// El nivel del plataformas: solo datos (sin DOM) para poder comprobarlo con un script.
// Coordenadas en "unidades del mundo": la pantalla del juego mide 480 × 300.
// El suelo está en y = 250; los números más pequeños son más arriba.
export const SUELO = 250;

const linea = (x0, x1, y, n) => Array.from({ length: n }, (_, i) => ({ x: n === 1 ? x0 : x0 + ((x1 - x0) * i) / (n - 1), y }));
const arco = (x0, x1, y, alto, n) => Array.from({ length: n }, (_, i) => {
  const u = n === 1 ? 0.5 : i / (n - 1);
  return { x: x0 + (x1 - x0) * u, y: y - alto * 4 * u * (1 - u) };
});

export const NIVEL = {
  ancho: 3800,
  inicio: { x: 70, y: SUELO },

  // bloques macizos (césped por arriba, tierra hasta abajo): x, y (arriba), w
  bloques: [
    { x: 0, y: SUELO, w: 650 },
    { x: 1010, y: SUELO, w: 500 },
    { x: 1760, y: SUELO, w: 290 },
    { x: 2650, y: SUELO, w: 360 },
    { x: 3250, y: SUELO, w: 550 },
    // peldaños de la colina
    { x: 1130, y: 215, w: 60 },
    { x: 1190, y: 180, w: 60 },
    { x: 1250, y: 145, w: 92 },
    // escalón del principio y roca de la zona final
    { x: 410, y: 224, w: 56 },
    { x: 2750, y: 202, w: 60 },
  ],

  // tablas de cartón con washi (se pueden atravesar desde abajo): x, y (arriba), w
  tablas: [
    { x: 502, y: 192, w: 64 },
    { x: 700, y: 226, w: 56 },
    { x: 818, y: 202, w: 56 },
    { x: 932, y: 226, w: 56 },
    { x: 3050, y: 230, w: 56 },
    { x: 3152, y: 210, w: 56 },
  ],

  // nubes (también se atraviesan desde abajo)
  nubes: [
    { x: 1405, y: 124, w: 72 },
    { x: 2092, y: 226, w: 60 },
    { x: 2200, y: 198, w: 60 },
    { x: 2310, y: 168, w: 60 },
    { x: 2420, y: 198, w: 60 },
    { x: 2530, y: 226, w: 60 },
    { x: 2866, y: 110, w: 72 },
  ],

  // plataformas que van y vienen: x0 (izquierda), y, w, rango (cuánto se mueven), periodo (segundos)
  moviles: [{ x0: 1520, y: 236, w: 62, rango: 160, periodo: 5.6 }],

  // muelles de corazón: x (centro), y (el suelo sobre el que están)
  muelles: [{ x: 1392, y: SUELO }, { x: 2870, y: SUELO }],

  banderas: [{ x: 1040, y: SUELO }, { x: 1470, y: SUELO }, { x: 1790, y: SUELO }, { x: 2680, y: SUELO }, { x: 3280, y: SUELO }],

  carteles: [
    { x: 120, y: SUELO, txt: 'mover' },
    { x: 330, y: SUELO, txt: 'saltar' },
    { x: 618, y: SUELO, txt: 'hueco' },
    { x: 3330, y: SUELO, txt: 'meta' },
  ],

  // razones doradas escondidas, de izquierda a derecha (el centro del papelito)
  doradas: [
    { x: 534, y: 170 },
    { x: 1296, y: 121 },
    { x: 1441, y: 100 },
    { x: 1612, y: 198 },
    { x: 2340, y: 136 },
    { x: 2780, y: 172 },
    { x: 2902, y: 90 },
  ],

  // él espera aquí; al pasar de `meta` ella corre hacia él
  meta: { x: 3580, novio: 3690 },

  flores: [
    ...linea(190, 300, 226, 4), ...linea(360, 392, 226, 2), ...linea(520, 590, 226, 2),
    ...arco(662, 996, 210, 46, 8),
    ...linea(1060, 1100, 226, 2), { x: 1160, y: 190 }, { x: 1220, y: 156 }, { x: 1340, y: 160 }, ...linea(1420, 1480, 226, 2),
    ...arco(1514, 1746, 212, 38, 6),
    ...linea(1810, 1990, 226, 3),
    ...linea(2690, 2730, 226, 2), { x: 2850, y: 176 }, { x: 2990, y: 226 },
    ...arco(3016, 3244, 214, 40, 6),
    ...linea(3320, 3540, 226, 6),
  ],
};

// una flor sobre cada tabla, nube y plataforma móvil (si no choca con un papelito dorado)
for (const p of [...NIVEL.tablas, ...NIVEL.nubes, ...NIVEL.moviles.map((m) => ({ x: m.x0 + m.rango / 2, y: m.y, w: m.w }))]) {
  const f = { x: p.x + p.w / 2, y: p.y - 24 };
  if (!NIVEL.doradas.some((d) => Math.hypot(d.x - f.x, d.y - f.y) < 34)) NIVEL.flores.push(f);
}
// y nada de flores dentro de los bloques o encima de un muelle
NIVEL.flores = NIVEL.flores.filter((f) => !NIVEL.bloques.some((b) => f.x > b.x - 6 && f.x < b.x + b.w + 6 && f.y > b.y - 6)
  && !NIVEL.muelles.some((m) => Math.abs(m.x - f.x) < 20 && f.y > m.y - 40));

// Las razones doradas de la configuración: las primeras están escondidas en el nivel y la última la da él al final
export const razonesDoradas = (D) => (D?.juego?.razones || []).slice(0, NIVEL.doradas.length + 1);
