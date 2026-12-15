// La página en sí. Se carga solo después de acertar la fecha del candado:
// todo el contenido personal llega ya descifrado en `datos`.
import {
  $, $$, el, s, icono, camino, mezclar, fechaLarga, normalizar, reducir,
  estado, foto, t, guardado, aviso, abrirCapa, confirmar, confeti, confetiDesde,
  aparecer, cargarImg, diferirImg, marcadorFoto, gsap, ScrollTrigger,
} from './utiles.js';
import { montarEscena } from './fondo.js';
import { frasco } from './frasco.js';
import { parejas } from './parejas.js';
import { cierre } from './final.js';
import { inicio } from './inicio.js';
import { plataformas } from './plataformas.js';
import { musica } from './musica.js';
export { decorarCandado } from './entrada.js';

let D; // datos descifrados

// ============================================================
// PORTADA + CONTADOR
// ============================================================
function portada() {
  const caja = $('#portada-foto .polaroid__img');
  const id = D.portada?.idFoto;
  if (id) {
    const img = el('img', { alt: '', 'data-foto': id, 'data-var': 't' });
    caja.append(img);
    cargarImg(img);
  } else {
    caja.append(marcadorFoto());
  }
  const [y, m, d] = D.fecha.split('-');
  $('#portada-pie').textContent = `${d} · ${m} · ${y}`;
}

function contador() {
  const [y, m, d] = D.fecha.split('-').map(Number);
  const inicio = new Date(y, m - 1, d, 0, 0, 0);
  $('#desde').textContent = fechaLarga(D.fecha);
  let primera = true;
  const num = (id, v) => {
    const n = $(id);
    if (n.textContent === String(v)) return;
    n.textContent = v;
    if (!primera && !reducir) gsap.fromTo(n, { y: -12, opacity: 0.25 }, { y: 0, opacity: 1, duration: 0.4, ease: 'back.out(2.2)', clearProps: 'transform,opacity' });
  };
  const plural = (n, uno, varios) => (n === 1 ? uno : varios);

  function pintar() {
    const ahora = new Date();
    if (ahora < inicio) return;
    let a = ahora.getFullYear() - inicio.getFullYear();
    let me = ahora.getMonth() - inicio.getMonth();
    let di = ahora.getDate() - inicio.getDate();
    let h = ahora.getHours();
    let mi = ahora.getMinutes();
    let se = ahora.getSeconds();
    if (di < 0) { di += new Date(ahora.getFullYear(), ahora.getMonth(), 0).getDate(); me -= 1; }
    if (me < 0) { me += 12; a -= 1; }
    num('#c-anios', a); num('#c-meses', me); num('#c-dias', di);
    num('#c-horas', h); num('#c-minutos', String(mi).padStart(2, '0')); num('#c-segundos', String(se).padStart(2, '0'));
    $('#e-anios').textContent = plural(a, 'año', 'años');
    $('#e-meses').textContent = plural(me, 'mes', 'meses');
    $('#e-dias').textContent = plural(di, 'día', 'días');
    const total = Math.round((Date.UTC(ahora.getFullYear(), ahora.getMonth(), ahora.getDate()) - Date.UTC(y, m - 1, d)) / 864e5);
    $('#c-total').textContent = `${total.toLocaleString('es-ES')} días juntos, y los que nos quedan por vivir.`;
  }
  pintar();
  primera = false;
  setInterval(pintar, 1000);
}

// ============================================================
// ÁLBUM
// ============================================================
function album() {
  const lista = $('#album-lista');
  const fotos = D.fotos || [];
  const items = fotos.length ? fotos : Array.from({ length: 6 }, (_, i) => ({ id: null, pie: `Recuerdo ${i + 1}`, fecha: '' }));

  items.forEach((f, i) => {
    const caja = el('div', { class: 'polaroid__img' });
    if (f.id) {
      const img = el('img', { alt: f.pie || 'Foto de nuestro álbum', 'data-foto': f.id, 'data-var': 't', loading: 'lazy' });
      caja.append(img);
      diferirImg(img);
    } else {
      caja.append(marcadorFoto());
    }
    const boton = el('button', { type: 'button', 'aria-label': f.pie ? `Ver foto: ${f.pie}` : 'Ver foto', disabled: !f.id }, caja);
    if (f.id) boton.addEventListener('click', () => abrirVisor(i));
    const li = el('li', { class: 'aparece' },
      el('figure', { class: 'polaroid' }, el('span', { class: 'cinta', 'aria-hidden': 'true' }), boton, el('figcaption', { texto: f.pie || '' })));
    lista.append(li);
    aparecer(li);
  });
}

function abrirVisor(inicial) {
  const fotos = D.fotos;
  let i = inicial;
  let ticket = 0;
  const contenedor = el('div', { class: 'visor' });
  let x0 = null;
  contenedor.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  contenedor.addEventListener('touchend', (e) => {
    if (x0 == null) return;
    const dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 50) mover(dx < 0 ? 1 : -1);
    x0 = null;
  }, { passive: true });

  function mover(delta) {
    i = (i + delta + fotos.length) % fotos.length;
    pintar();
  }
  function pintar() {
    const f = fotos[i];
    const miTicket = ++ticket;
    const img = el('img', { alt: f.pie || '' });
    img.addEventListener('load', () => img.classList.add('cargada'));
    foto(f.id, 't').then((u) => { if (miTicket === ticket && !img.src) img.src = u; });
    foto(f.id, 'f').then((u) => { if (miTicket === ticket) img.src = u; });
    contenedor.replaceChildren(
      el('figure', { class: 'polaroid' },
        el('div', { class: 'polaroid__img' }, img),
        f.fecha ? el('span', { class: 'visor__fecha', texto: fechaLarga(f.fecha) }) : '',
        el('figcaption', { texto: f.pie || '' })),
      fotos.length > 1
        ? el('div', { class: 'visor__nav' },
          el('button', { class: 'chapa', type: 'button', 'aria-label': 'Anterior', onclick: () => mover(-1) }, icono('i-flecha')),
          el('button', { class: 'chapa', type: 'button', 'aria-label': 'Siguiente', onclick: () => mover(1) }, icono('i-flecha')))
        : '');
  }
  pintar();
  abrirCapa('capa--visor', contenedor, {
    teclas: (e) => { if (e.key === 'ArrowRight') mover(1); else if (e.key === 'ArrowLeft') mover(-1); },
  });
}

// ============================================================
// CARTA
// ============================================================
function carta() {
  const C = D.carta;
  const sobre = $('#sobre');
  if (!C) { $('#carta').remove(); return; }
  sobre.addEventListener('click', () => {
    sobre.classList.add('abierto');
    setTimeout(abrirCarta, reducir ? 0 : 750);
  });

  function abrirCarta() {
    const lineas = [
      el('p', { class: 'carta-saludo carta-linea', texto: t(C.saludo) }),
      ...(C.parrafos || []).map((p) => el('p', { class: 'carta-linea', texto: t(p) })),
      el('p', { class: 'carta-despedida carta-linea', texto: t(C.despedida) }),
      el('p', { class: 'carta-firma carta-linea', texto: D.firma || '' }),
      ...(C.posdata ? [el('p', { class: 'carta-posdata carta-linea', texto: t(C.posdata) })] : []),
    ];
    const papel = el('article', { class: 'carta-papel' }, lineas);
    abrirCapa('capa--carta', papel, { alCerrar: () => sobre.classList.remove('abierto') });
    lineas.forEach((p, k) => setTimeout(() => p.classList.add('visto'), reducir ? 0 : 450 + k * 1100));
  }
}

// ============================================================
// VALES
// ============================================================
// Dibuja el vale canjeado como imagen, para mandarla por WhatsApp o guardarla.
async function imagenVale(v, iso) {
  try { await Promise.all([document.fonts.load('700 90px Caveat'), document.fonts.load('400 40px Lora'), document.fonts.load('400 34px "Special Elite"')]); } catch { /* con la letra por defecto */ }
  const W = 1080, H = 1080;
  const c = el('canvas', { width: W, height: H });
  const x = c.getContext('2d');
  const lineas = (texto, ancho) => {
    const out = [''];
    for (const p of String(texto).split(/\s+/)) {
      const prueba = out[out.length - 1] ? `${out[out.length - 1]} ${p}` : p;
      if (out[out.length - 1] && x.measureText(prueba).width > ancho) out.push(p);
      else out[out.length - 1] = prueba;
    }
    return out;
  };
  x.fillStyle = '#5b1a2c'; x.fillRect(0, 0, W, H);
  x.fillStyle = '#fffcf2'; x.beginPath(); x.roundRect?.(70, 70, W - 140, H - 140, 28); if (!x.roundRect) x.rect(70, 70, W - 140, H - 140); x.fill();
  x.strokeStyle = 'rgba(138,47,69,.45)'; x.lineWidth = 4; x.setLineDash([18, 14]); x.strokeRect(108, 108, W - 216, H - 216); x.setLineDash([]);
  x.textAlign = 'center';
  x.fillStyle = '#c45b72'; x.font = '400 38px "Special Elite", monospace';
  x.fillText('V A L E   C A N J E A D O', W / 2, 240);
  x.font = '700 104px Caveat, cursive';
  const titulo = lineas(t(v.titulo), W - 300);
  x.font = 'italic 400 42px Lora, serif';
  const detalle = v.detalle ? lineas(t(v.detalle), W - 320) : [];
  let y = 520 - (titulo.length * 100 + detalle.length * 58) / 2;
  x.fillStyle = '#8a2f45'; x.font = '700 104px Caveat, cursive';
  for (const l of titulo) { y += 100; x.fillText(l, W / 2, y); }
  y += 34;
  x.fillStyle = '#6b5550'; x.font = 'italic 400 42px Lora, serif';
  for (const l of detalle) { y += 58; x.fillText(l, W / 2, y); }
  x.fillStyle = '#e4788f'; x.font = '400 60px serif'; x.fillText('♥', W / 2, 840);
  x.fillStyle = '#8a2f45'; x.font = '400 34px "Special Elite", monospace';
  x.fillText(fechaLarga(iso), W / 2, 912);
  const blob = await new Promise((ok, mal) => c.toBlob((b) => (b ? ok(b) : mal(new Error('sin imagen'))), 'image/png'));
  return new File([blob], 'mi-vale.png', { type: 'image/png' });
}

async function ofrecerEnvio(v, iso) {
  let archivo;
  try { archivo = await imagenVale(v, iso); } catch (e) { console.error(e); aviso('No he podido preparar la imagen'); return; }
  const url = URL.createObjectURL(archivo);
  const texto = `Quiero canjear mi vale: «${t(v.titulo)}» ♥`;
  const enviar = async () => {
    if (navigator.canShare?.({ files: [archivo] })) {
      try { await navigator.share({ files: [archivo], text: texto }); return; } catch (e) { if (e?.name === 'AbortError') return; }
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(texto)}`, '_blank', 'noopener');
  };
  abrirCapa('capa--envio', el('div', { class: 'envio' },
    el('img', { class: 'envio__img', src: url, alt: texto }),
    el('div', { class: 'envio__botones' },
      el('button', { class: 'btn', type: 'button', texto: 'Enviármelo por WhatsApp', onclick: enviar }),
      el('a', { class: 'btn btn--suave', href: url, download: 'mi-vale.png', texto: 'Guardar la imagen' }))),
  { alCerrar: () => setTimeout(() => URL.revokeObjectURL(url), 500) });
}

function vales() {
  const V = D.vales;
  const lista = V?.lista || [];
  if (!lista.length) { $('#vales').remove(); return; }
  const ul = $('#vales-lista');
  const canjeados = guardado.leer('vales', {});

  const crear = (v, i, etiqueta) => {
    const sello = el('div', { class: 'vale__sello', 'aria-hidden': 'true' }, el('span', {}, 'CANJEADO', el('small', { texto: canjeados[i] ? fechaLarga(canjeados[i]) : '' })));
    const boton = el('button', { class: 'btn', type: 'button', texto: 'Canjear' });
    const vale = el('div', { class: 'vale' + (canjeados[i] ? ' canjeado' : '') },
      el('div', { class: 'vale__cuerpo' },
        el('p', { class: 'vale__sup', texto: etiqueta }),
        el('h3', { class: 'vale__titulo', texto: t(v.titulo) }),
        v.detalle ? el('p', { class: 'vale__detalle', texto: t(v.detalle) }) : ''),
      el('div', { class: 'vale__talon' }, boton),
      sello);
    if (canjeados[i]) boton.textContent = 'Enviar';
    boton.addEventListener('click', async () => {
      if (canjeados[i]) { ofrecerEnvio(v, canjeados[i]); return; }
      const si = await confirmar({
        titulo: '¿Canjeamos este vale?',
        texto: `«${t(v.titulo)}». Una vez canjeado, ¡no hay marcha atrás!`,
        si: 'Sí, canjear', no: 'Aún no',
      });
      if (!si) return;
      const hoy = new Date();
      const iso = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`;
      canjeados[i] = iso;
      guardado.escribir('vales', canjeados);
      sello.querySelector('small').textContent = fechaLarga(iso);
      vale.classList.add('canjeado');
      boton.textContent = 'Enviar';
      confetiDesde(vale, 60);
      setTimeout(() => ofrecerEnvio(v, iso), 900);
    });
    return vale;
  };
  const poner = (vale) => {
    const li = el('li', { class: 'aparece' }, vale);
    ul.append(li);
    aparecer(li);
    return li;
  };

  lista.forEach((v, i) => poner(crear(v, i, `Vale nº ${i + 1}`)));

  // vale especial: solo se descubre al ganar el juego de parejas
  const E = V.especial;
  if (!E) return;
  const abierto = () => {
    const vale = crear(E, 'especial', 'Vale secreto');
    vale.classList.add('vale--especial');
    return vale;
  };
  if (guardado.leer('memory-mejor', null) != null) { poner(abierto()); return; }
  const li = poner(el('div', { class: 'vale vale--cerrado' },
    el('div', { class: 'vale__cuerpo' },
      el('p', { class: 'vale__sup', texto: 'Vale secreto' }),
      el('h3', { class: 'vale__titulo', texto: '? ? ?' }),
      el('p', { class: 'vale__detalle', texto: 'Encuentra todas las parejas para descubrirlo.' })),
    el('div', { class: 'vale__talon' }, el('a', { class: 'btn', href: '#memory', texto: 'Jugar' }))));
  document.addEventListener('memory:ganado', () => li.replaceChildren(abierto()), { once: true });
}

// ============================================================
// YINKANA
// ============================================================
function yinkana() {
  const Y = D.yinkana;
  if (!Y || !(Y.paradas || []).length) {
    $('#yinkana').remove();
    $('#indice a[href="#yinkana"]')?.parentElement.remove();
    return;
  }
  const bloqueo = $('#yink-bloqueo');
  const juego = $('#yink-juego');
  const abrirJuego = () => { bloqueo.hidden = true; juego.hidden = false; montar(); };

  if (guardado.leer('yinkana-abierta', false)) abrirJuego();
  $('#yink-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const v = normalizar($('#yink-palabra').value);
    if (v && v === normalizar(Y.palabra)) {
      guardado.escribir('yinkana-abierta', true);
      confeti();
      abrirJuego();
      juego.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      $('#yink-error').textContent = 'Esa no es la palabra secreta… todavía. Paciencia 😉';
    }
  });

  function montar() {
    const P = Y.paradas;
    const estancias = Y.plano?.estancias || [];
    const W = Y.plano?.ancho || 400;
    const H = Y.plano?.alto || 300;
    let hechas = Math.min(guardado.leer('yinkana', 0), P.length);
    let sel = Math.min(hechas, P.length - 1);
    let fallos = 0;
    let ayudaVista = false;

    // posición de cada pin: centro de su estancia (repartidos si comparten estancia)
    const grupos = {};
    P.forEach((p, i) => { (grupos[p.estancia] ||= []).push(i); });
    const pos = P.map((p, i) => {
      if (p.x != null && p.y != null) return { x: p.x, y: p.y };
      const h = estancias.find((e) => e.id === p.estancia);
      if (!h) return { x: 40 + i * 36, y: 40 };
      const g = grupos[p.estancia];
      return { x: h.x + h.w / 2 + (g.indexOf(i) - (g.length - 1) / 2) * 30, y: h.y + h.h / 2 + 8 };
    });

    // --- dibujo del plano ---
    const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Plano de la casa' });
    const rects = new Map();
    estancias.forEach((h) => {
      const r = s('rect', { class: 'hab', x: h.x, y: h.y, width: h.w, height: h.h, rx: 5 });
      rects.set(h.id, r);
      svg.append(r, s('text', { class: 'hab-nombre', x: h.x + 8, y: h.y + 19 }, h.nombre));
    });
    const ruta = s('path', { class: 'ruta' });
    svg.append(ruta);
    const pins = P.map((p, i) => {
      const g = s('g', { class: 'pin', tabindex: '0', role: 'button', 'aria-label': `Parada ${i + 1}` },
        s('circle', { class: 'onda', cx: pos[i].x, cy: pos[i].y, r: 13 }),
        s('circle', { class: 'cuerpo', cx: pos[i].x, cy: pos[i].y, r: 13 }),
        s('text', { x: pos[i].x, y: pos[i].y }, String(i + 1)));
      g.addEventListener('click', () => seleccionar(i));
      g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); seleccionar(i); } });
      svg.append(g);
      return g;
    });
    $('#yink-plano').replaceChildren(svg);

    function pintarPlano() {
      rects.forEach((r) => r.setAttribute('class', 'hab'));
      for (let i = 0; i < hechas; i++) rects.get(P[i].estancia)?.setAttribute('class', 'hab hab--hecha');
      if (hechas < P.length) rects.get(P[hechas].estancia)?.setAttribute('class', 'hab hab--actual');
      pins.forEach((g, i) => {
        g.style.display = i <= hechas && i < P.length ? '' : 'none';
        g.setAttribute('class', 'pin' + (i < hechas ? ' pin--hecha' : '') + (i === sel ? ' pin--sel' : ''));
        g.querySelector('.onda').style.display = i === hechas ? '' : 'none';
      });
      const tramo = pos.slice(0, Math.min(hechas + 1, P.length));
      ruta.setAttribute('d', tramo.length > 1 ? tramo.map((q, k) => `${k ? 'L' : 'M'}${q.x} ${q.y}`).join(' ') : '');
    }

    function seleccionar(i) {
      if (i > hechas) return;
      sel = i;
      fallos = 0;
      ayudaVista = false;
      pintar();
      $('#yink-panel').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    // --- panel con la pista ---
    function pintarPanel() {
      const panel = $('#yink-panel');
      const fin = hechas >= P.length;
      $('#yink-progreso-texto').textContent = fin ? '¡Completada!' : `Parada ${hechas + 1} de ${P.length}`;
      $('#yink-barra').style.width = `${(hechas / P.length) * 100}%`;

      const p = P[sel];
      const resuelta = sel < hechas;
      const contenido = [
        el('p', { class: 'yink-panel__sup', texto: `Parada ${sel + 1} de ${P.length}${resuelta ? ' · resuelta' : ''}` }),
        el('h3', { class: 'yink-panel__titulo', texto: t(p.titulo) }),
        el('p', { class: 'yink-panel__pista' + (resuelta ? ' apagada' : ''), texto: t(p.pista) }),
      ];

      if (resuelta) {
        if (p.mensaje) contenido.push(el('p', { class: 'yink-panel__exito', texto: t(p.mensaje) }));
        const acciones = el('div', { class: 'yink-panel__acciones' });
        if (!fin) {
          acciones.append(el('button', { class: 'btn', type: 'button', onclick: () => seleccionar(hechas) },
            sel === hechas - 1 ? 'Ir a la siguiente pista' : 'Volver a la pista actual'));
        }
        if (acciones.childNodes.length) contenido.push(acciones);
      } else {
        const mensaje = el('p', { class: 'mensaje-error', role: 'alert' });
        const entrada = el('input', { type: 'text', placeholder: 'La palabra de la tarjeta', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-label': 'Palabra de la tarjeta' });
        const formulario = el('form', { class: 'yink-form', novalidate: true }, entrada, el('button', { class: 'btn', type: 'submit', texto: 'Comprobar' }));
        formulario.addEventListener('submit', (e) => {
          e.preventDefault();
          const v = normalizar(entrada.value);
          if (!v) return;
          const correcta = [].concat(p.respuesta).some((r) => normalizar(r) === v);
          if (correcta) {
            hechas += 1;
            guardado.escribir('yinkana', hechas);
            fallos = 0;
            ayudaVista = false;
            pintar();
            confeti({ cantidad: hechas >= P.length ? 170 : 90 });
          } else {
            fallos += 1;
            mensaje.textContent = fallos > 2 ? 'Todavía no… ¿has mirado bien la tarjeta?' : 'Esa no es la palabra. Prueba otra vez.';
            if (fallos >= 3 && p.ayuda) { ayudaVista = true; pintar(true); return; }
            formulario.classList.remove('sacudir');
            entrada.select();
          }
        });
        contenido.push(formulario, mensaje);
        if (ayudaVista && p.ayuda) contenido.push(el('p', { class: 'yink-panel__ayuda', texto: t(p.ayuda) }));
        else if (p.ayuda) contenido.push(el('button', { class: 'link-suave', type: 'button', texto: 'Necesito una ayudita', onclick: () => { ayudaVista = true; pintar(true); } }));
      }

      if (fin && Y.final && sel === P.length - 1) {
        contenido.push(el('div', { class: 'yink-final' }, el('h3', { texto: t(Y.final.titulo) }), el('p', { texto: t(Y.final.mensaje) })));
      }
      panel.replaceChildren(...contenido);
    }

    function pintar(mantenerFoco = false) {
      pintarPlano();
      pintarPanel();
      if (mantenerFoco) $('#yink-panel input')?.focus({ preventScroll: true });
    }
    pintar();
  }
}

// ============================================================
// MENÚ, MÚSICA Y AJUSTES
// ============================================================
function menu() {
  const indice = $('#indice');
  const abrir = $('#btn-indice');
  const alternar = (mostrar) => {
    indice.hidden = !mostrar;
    abrir.setAttribute('aria-expanded', String(mostrar));
    document.body.classList.toggle('con-capa', mostrar);
  };
  abrir.addEventListener('click', () => alternar(indice.hidden));
  indice.addEventListener('click', (e) => { if (e.target === indice || e.target.closest('a')) alternar(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !indice.hidden) alternar(false); });

  $('#btn-reiniciar').addEventListener('click', async () => {
    alternar(false);
    const si = await confirmar({ titulo: '¿Reiniciar los juegos?', texto: 'Se borra lo que has abierto, los vales canjeados y el progreso de los juegos en este dispositivo.', si: 'Sí, reiniciar', no: 'Cancelar' });
    if (!si) return;
    Object.keys(localStorage).filter((k) => k.startsWith('an.')).forEach((k) => localStorage.removeItem(k));
    location.reload();
  });
  $('#btn-cerrar-candado').addEventListener('click', () => {
    sessionStorage.removeItem('an.f');
    location.reload();
  });
}

// ============================================================
// ARRANQUE
// ============================================================
export function iniciar({ datos, media: funcionMedia }) {
  D = datos;
  estado.D = datos;
  estado.media = funcionMedia;
  document.documentElement.classList.add('js');
  document.title = `Para ${D.nombre || 'ti'}`;

  $$('[data-txt]').forEach((n) => {
    const v = camino(D, n.dataset.txt);
    if (typeof v === 'string') n.textContent = t(v);
  });

  const seguro = (fn) => { try { fn(); } catch (e) { console.error(`Error en ${fn.name}:`, e); } };
  [portada, contador, inicio, album, carta, frasco, plataformas, parejas, vales, yinkana, cierre, menu, musica].forEach(seguro);
  $$('.aparece').forEach(aparecer);
  seguro(montarEscena);
}
