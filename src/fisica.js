// Física del plataformas (sin DOM): se ejecuta igual en el navegador y en un script de pruebas.
export const VW = 480; // ancho de la pantalla del juego, en unidades
export const VH = 300;

export const C = {
  G: 1650, SALTO: 548, MUELLE: 800, VEL: 172, ACEL: 1500, FRENO: 2000, AIRE: 0.8,
  CAIDA: 780, COYOTE: 0.1, BUFFER: 0.13, CORTE: 2.3, W: 14, H: 32,
};

const solapa = (a1, a2, b1, b2) => a1 < b2 && a2 > b1;
const acercar = (v, a, d) => (v < a ? Math.min(a, v + d) : Math.max(a, v - d));

export function crearMundo(nivel, { omitir = new Set(), maxDoradas = Infinity } = {}) {
  return {
    nivel,
    t: 0,
    p: { x: nivel.inicio.x, y: nivel.inicio.y, vx: 0, vy: 0, mira: 1, suelo: null, coyote: 0, buffer: 0, vyAntes: 0 },
    solidos: nivel.bloques.map((b) => ({ x: b.x, y: b.y, w: b.w, h: 440 - b.y })),
    una: [
      ...nivel.tablas.map((b) => ({ ...b, h: 12, tipo: 'tabla' })),
      ...nivel.nubes.map((b) => ({ ...b, h: 14, tipo: 'nube' })),
    ],
    moviles: nivel.moviles.map((m) => ({ ...m, x: m.x0, h: 12, dx: 0, t: 0, tipo: 'movil' })),
    muelles: nivel.muelles.map((m) => ({ ...m, c: 0 })),
    flores: nivel.flores.map((f, i) => ({ ...f, id: i, cogida: false })),
    doradas: nivel.doradas.slice(0, maxDoradas).map((d, j) => ({ ...d, j, cogida: omitir.has(j) })),
    banderas: nivel.banderas.map((b) => ({ ...b, activa: false })),
    punto: { x: nivel.inicio.x, y: nivel.inicio.y },
    saltoPrev: false,
    caida: 0,
    fin: false,
    llego: false,
    eventos: [],
  };
}

const evento = (m, t, datos = {}) => m.eventos.push({ t, ...datos });

function reaparecer(m) {
  const p = m.p;
  p.x = m.punto.x; p.y = m.punto.y; p.vx = 0; p.vy = 0; p.suelo = null; p.buffer = 0;
  evento(m, 'reaparece', { x: p.x, y: p.y });
}

// ent = { eje: -1..1, salto: bool (mantenido) }
export function paso(m, ent, dt) {
  m.t += dt;
  const p = m.p;
  const mitad = C.W / 2;

  for (const mv of m.moviles) {
    mv.t += dt;
    const nx = mv.x0 + mv.rango * (0.5 - 0.5 * Math.cos((mv.t * 2 * Math.PI) / mv.periodo));
    mv.dx = nx - mv.x;
    mv.x = nx;
  }
  for (const s of m.muelles) s.c = Math.max(0, s.c - dt);

  if (m.caida > 0) {
    m.caida -= dt;
    if (m.caida <= 0) { m.caida = 0; reaparecer(m); } // a 0 exacto: si queda en -0.0001, la siguiente caída no se detecta
    return;
  }

  // al llegar a la meta, ella corre sola hacia él
  let eje = m.fin ? 0 : ent.eje;
  let salto = m.fin ? false : ent.salto;
  if (m.fin) {
    const destino = m.nivel.meta.novio - 34;
    if (p.x < destino - 2) eje = 0.8;
    else if (!m.llego) { m.llego = true; evento(m, 'llego'); }
  }

  // entrada de salto: se recuerda un instante (buffer) y se permite un poco después de caer (coyote)
  if (salto && !m.saltoPrev) p.buffer = C.BUFFER; else p.buffer = Math.max(0, p.buffer - dt);
  m.saltoPrev = salto;
  p.coyote = p.suelo ? C.COYOTE : Math.max(0, p.coyote - dt);

  // horizontal
  const objetivo = eje * C.VEL;
  const aire = p.suelo ? 1 : C.AIRE;
  if (eje !== 0) {
    const frena = Math.sign(objetivo) !== Math.sign(p.vx) && p.vx !== 0;
    p.vx = acercar(p.vx, objetivo, (frena ? C.FRENO : C.ACEL) * aire * dt);
    p.mira = eje > 0 ? 1 : -1;
  } else {
    p.vx = acercar(p.vx, 0, C.FRENO * (p.suelo ? 1 : 0.35) * dt);
  }

  // salto
  if (p.buffer > 0 && p.coyote > 0) {
    p.vy = -C.SALTO; p.buffer = 0; p.coyote = 0; p.suelo = null;
    evento(m, 'salto', { x: p.x, y: p.y });
  }
  p.vy = Math.min(C.CAIDA, p.vy + C.G * (p.vy < 0 && !salto && !p.rebote ? C.CORTE : 1) * dt);

  // se mueve con la plataforma sobre la que está
  if (p.suelo && p.suelo.dx) p.x += p.suelo.dx;

  // ---- eje x ----
  p.x += p.vx * dt;
  p.x = Math.max(mitad, Math.min(m.nivel.ancho - mitad, p.x));
  for (const s of m.solidos) {
    if (solapa(p.x - mitad, p.x + mitad, s.x, s.x + s.w) && solapa(p.y - C.H, p.y, s.y, s.y + s.h)) {
      if (p.vx > 0 || (p.vx === 0 && p.x < s.x + s.w / 2)) p.x = s.x - mitad;
      else p.x = s.x + s.w + mitad;
      p.vx = 0;
    }
  }

  // ---- eje y ----
  const antes = p.y;
  p.vyAntes = p.vy;
  p.y += p.vy * dt;
  let suelo = null;
  for (const s of m.solidos) {
    if (solapa(p.x - mitad, p.x + mitad, s.x, s.x + s.w) && solapa(p.y - C.H, p.y, s.y, s.y + s.h)) {
      if (p.vy >= 0 && antes <= s.y + 4) { p.y = s.y; p.vy = 0; suelo = s; }
      else if (p.vy < 0) { p.y = s.y + s.h + C.H; p.vy = 0; }
    }
  }
  if (p.vy >= 0) {
    for (const u of [...m.una, ...m.moviles]) {
      if (solapa(p.x - mitad, p.x + mitad, u.x, u.x + u.w) && antes <= u.y + 0.5 && p.y >= u.y) {
        p.y = u.y; p.vy = 0; suelo = u;
      }
    }
  }
  if (suelo || p.vy >= 0) p.rebote = false;
  if (suelo && !p.suelo && p.vyAntes > 220) evento(m, 'aterriza', { x: p.x, y: p.y, fuerza: p.vyAntes });
  p.suelo = suelo;

  // muelles de corazón
  for (const s of m.muelles) {
    if (p.vy >= 0 && Math.abs(p.x - s.x) < 14 && p.y >= s.y - 4 && p.y <= s.y + 6) {
      p.vy = -(salto ? C.MUELLE : C.MUELLE * 0.92);
      p.suelo = null; p.coyote = 0; p.rebote = true;
      s.c = 0.28;
      evento(m, 'muelle', { x: s.x, y: s.y });
    }
  }

  // flores y papelitos dorados
  const cy = p.y - C.H / 2;
  for (const f of m.flores) {
    if (!f.cogida && Math.hypot(f.x - p.x, f.y - cy) < 17) { f.cogida = true; evento(m, 'flor', { x: f.x, y: f.y, id: f.id }); }
  }
  for (const d of m.doradas) {
    if (!d.cogida && Math.hypot(d.x - p.x, d.y - cy) < 20) { d.cogida = true; evento(m, 'dorada', { x: d.x, y: d.y, j: d.j }); }
  }

  // banderas (puntos de control) y meta
  for (const b of m.banderas) {
    if (!b.activa && p.x >= b.x) {
      b.activa = true;
      m.punto = { x: b.x, y: b.y };
      evento(m, 'bandera', { x: b.x, y: b.y });
    }
  }
  if (!m.fin && p.x >= m.nivel.meta.x) { m.fin = true; evento(m, 'meta'); }

  // si se cae por un hueco, vuelve a la última bandera
  if (p.y > 390 && !m.caida) { m.caida = 0.6; evento(m, 'cae', { x: p.x }); }
}
