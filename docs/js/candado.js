// Pantalla del candado: interpreta la fecha escrita, intenta descifrar datos.json
// con ella y, si acierta, carga la página.
import { crearMedia, deB64, derivarClave, descifrar } from './cripto.js';

const $ = (s) => document.querySelector(s);
const form = $('#form-fecha');
const campo = $('#fecha');
const boton = $('#btn-abrir');
const papel = $('#candado-papel');
const icono = $('#candado-icono');
const aviso = $('#candado-error');
const pista = $('#candado-pista');
const CLAVE_SESION = 'an.f';

// La clave secreta llega en el enlace, detrás de la #. Se recuerda en este dispositivo porque
// luego los enlaces del menú cambian la #. Sin ella no se puede descifrar, ni con la fecha.
const CLAVE_ENLACE = 'llave-enlace';
let llave = null;
function leerLlave() {
  const m = /^#([A-Za-z0-9]{22})$/.exec(location.hash);
  if (m) {
    llave = m[1];
    try { localStorage.setItem(CLAVE_ENLACE, llave); } catch { /* sin almacenamiento */ }
  } else if (!llave) {
    try { llave = localStorage.getItem(CLAVE_ENLACE); } catch { /* sin almacenamiento */ }
  }
  return llave;
}
leerLlave();

// El código de la página se descarga ya mismo (no lleva nada personal: los textos y fotos
// siguen cifrados) y así el candado se ve más vivo mientras escribes la fecha.
let efectos = null;
const cargaApp = import('./app.js');
cargaApp.then((m) => { efectos = m.decorarCandado?.() || null; }).catch((e) => console.error(e));

// ---------- interpretar lo que escribe ----------
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const sinTildes = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '');

// Acepta: 05/03/2021, 05-03-2021, 5.3.21, 05032021, 2021-03-05, "5 de marzo de 2021", "5 mar 2021"...
// Devuelve "AAAA-MM-DD" o null.
export function interpretarFecha(texto) {
  const t = sinTildes(String(texto).toLowerCase());
  const tokens = t.match(/[a-z]+|\d+/g) || [];
  const numeros = tokens.filter((x) => /^\d+$/.test(x));
  const palabras = tokens.filter((x) => /^[a-z]+$/.test(x) && x.length >= 3 && x !== 'del');
  const mesPorNombre = palabras.map((p) => MESES.findIndex((m) => m.startsWith(p))).find((i) => i >= 0);

  let d, m, a;
  if (mesPorNombre !== undefined) {
    m = mesPorNombre + 1;
    const dia = numeros.find((n) => n.length <= 2);
    const anio = numeros.find((n) => n !== dia && (n.length === 4 || n.length === 2));
    d = Number(dia);
    a = Number(anio);
  } else if (numeros.length === 1 && numeros[0].length === 8) {
    const n = numeros[0];
    if (Number(n.slice(0, 4)) > 1900) [a, m, d] = [n.slice(0, 4), n.slice(4, 6), n.slice(6, 8)].map(Number);
    else [d, m, a] = [n.slice(0, 2), n.slice(2, 4), n.slice(4, 8)].map(Number);
  } else if (numeros.length === 1 && numeros[0].length === 6) {
    const n = numeros[0];
    [d, m, a] = [n.slice(0, 2), n.slice(2, 4), n.slice(4, 6)].map(Number);
  } else if (numeros.length === 3) {
    if (numeros[0].length === 4) [a, m, d] = numeros.map(Number);
    else [d, m, a] = numeros.map(Number);
  } else {
    return null;
  }
  if (!d || !m || !a) return null;
  if (a < 100) a += 2000;
  const f = new Date(Date.UTC(a, m - 1, d));
  if (f.getUTCFullYear() !== a || f.getUTCMonth() !== m - 1 || f.getUTCDate() !== d) return null;
  return `${a}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

// ---------- escritura cómoda en el móvil: dd/mm/aaaa automático ----------
campo.addEventListener('input', () => {
  if (!/^[\d\s/.\-]*$/.test(campo.value)) return; // si escribe letras ("5 de marzo...") no tocamos nada
  const n = campo.value.replace(/\D/g, '').slice(0, 8);
  campo.value = n.slice(0, 2) + (n.length > 2 ? '/' + n.slice(2, 4) : '') + (n.length > 4 ? '/' + n.slice(4) : '');
});

// ---------- mensajes ----------
const FALLOS = [
  'Mmm, esa no es… pero te quiero igual.',
  'Casi. Piensa en el día que lo cambió todo.',
  'Esa fecha no abre el candado. ¡Inténtalo otra vez!',
  'Ay… ¿seguro que te acuerdas? Yo sí.',
];
let fallos = 0;

function mostrarError(texto) {
  aviso.textContent = texto;
  papel.classList.remove('sacudir');
  void papel.offsetWidth; // reinicia la animación
  papel.classList.add('sacudir');
  efectos?.fallo();
}

// ---------- abrir ----------
let datosCifrados = null;
async function cargarDatos() {
  if (!datosCifrados) {
    const r = await fetch('datos.json', { cache: 'no-store' });
    if (!r.ok) throw new Error('datos.json ' + r.status);
    datosCifrados = await r.json();
  }
  return datosCifrados;
}

async function descifrarConFecha(fecha) {
  const d = await cargarDatos();
  const clave = await derivarClave(`${fecha}|${llave}`, deB64(d.salt), d.iter);
  try {
    const plano = await descifrar(clave, deB64(d.iv), deB64(d.ct));
    return { datos: JSON.parse(new TextDecoder().decode(plano)), clave };
  } catch {
    return null; // la fecha no era la correcta
  }
}

async function entrar(fecha, { animar = true } = {}) {
  if (!window.crypto || !window.crypto.subtle) {
    mostrarError('Este navegador no deja abrir el candado desde aquí. Prueba con el enlace https o con otro navegador.');
    return false;
  }
  if (!leerLlave()) {
    if (animar) mostrarError('Para entrar, abre esta página desde el enlace que te he mandado.');
    return false;
  }
  boton.disabled = true;
  papel.classList.add('pensando');
  let resultado;
  try {
    resultado = await descifrarConFecha(fecha);
  } catch (e) {
    console.error(e);
    mostrarError('No he podido cargar la página. Comprueba la conexión e inténtalo de nuevo.');
    boton.disabled = false;
    papel.classList.remove('pensando');
    return false;
  }
  papel.classList.remove('pensando');
  boton.disabled = false;

  if (!resultado) {
    sessionStorage.removeItem(CLAVE_SESION);
    if (!animar) return false; // era una fecha recordada que ya no sirve: pedimos la fecha sin regañar
    fallos += 1;
    mostrarError(FALLOS[(fallos - 1) % FALLOS.length]);
    if (fallos >= 3) pista.hidden = false;
    campo.focus();
    return false;
  }

  sessionStorage.setItem(CLAVE_SESION, fecha);
  aviso.textContent = '';
  const { iniciar } = await cargaApp;
  const media = crearMedia(resultado.clave);

  icono.classList.add('abierto');
  if (animar) efectos?.exito();
  await new Promise((ok) => setTimeout(ok, animar ? 1000 : 0));
  document.body.classList.remove('bloqueado');
  $('#app').hidden = false;
  window.scrollTo(0, 0);
  $('#candado').classList.add('fuera');
  iniciar({ datos: resultado.datos, media });
  setTimeout(() => $('#candado').remove(), 1400);
  return true;
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const fecha = interpretarFecha(campo.value);
  if (!fecha) {
    mostrarError('Escríbela con día, mes y año, por ejemplo 01/01/2020.');
    return;
  }
  entrar(fecha);
});

// si recarga la página durante la misma sesión, no le volvemos a pedir la fecha
const guardada = sessionStorage.getItem(CLAVE_SESION);
if (guardada) entrar(guardada, { animar: false });
