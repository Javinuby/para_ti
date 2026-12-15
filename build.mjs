// Cifra el contenido personal (textos, fotos, música) con la fecha del candado
// y lo deja en docs/ listo para publicar en GitHub Pages.
//
//   npm run build
//
// Lee:    contenido/config.json   (textos + la fecha secreta)   <- NO se sube a GitHub
//         fotos/                  (tus fotos originales)        <- NO se sube a GitHub
// Escribe: docs/datos.json        (textos cifrados)
//          docs/media/*.bin       (fotos y música cifradas)
//
//         canciones/              (tus mp3)                     <- NO se sube a GitHub
//
// Opciones para pruebas:  --fotos <carpeta>  --contenido <carpeta>  --canciones <carpeta>  --out <carpeta>
import crypto from 'node:crypto';
import { mkdir, readdir, readFile, rm, writeFile, stat } from 'node:fs/promises';
import { basename, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const AQUI = resolve(fileURLToPath(new URL('.', import.meta.url)));
const args = process.argv.slice(2);
const opcion = (nombre, porDefecto) => {
  const i = args.indexOf(`--${nombre}`);
  return i >= 0 && args[i + 1] ? resolve(args[i + 1]) : porDefecto;
};

const DIR_CONTENIDO = opcion('contenido', join(AQUI, 'contenido'));
const DIR_FOTOS = opcion('fotos', join(AQUI, 'fotos'));
const DIR_CANCIONES = opcion('canciones', join(AQUI, 'canciones'));
const DIR_SALIDA = opcion('out', join(AQUI, 'docs'));
const DIR_MEDIA = join(DIR_SALIDA, 'media');

const ITERACIONES = 310_000; // PBKDF2: ralentiza a quien intente adivinar la fecha a la fuerza
const EXT_FOTO = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif', '.tif', '.tiff', '.gif']);

// ---------- utilidades de cifrado (AES-256-GCM, compatible con WebCrypto) ----------
const cifrar = (clave, buffer) => {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', clave, iv);
  const ct = Buffer.concat([c.update(buffer), c.final()]);
  return { iv, ct: Buffer.concat([ct, c.getAuthTag()]) }; // WebCrypto espera ct||tag
};
const idAleatorio = () => crypto.randomBytes(6).toString('hex');

// ---------- leer configuración ----------
let config;
try {
  config = JSON.parse(await readFile(join(DIR_CONTENIDO, 'config.json'), 'utf8'));
} catch (e) {
  console.error(`No puedo leer ${join(DIR_CONTENIDO, 'config.json')}:\n  ${e.message}`);
  process.exit(1);
}
if (!/^\d{4}-\d{2}-\d{2}$/.test(config.fecha || '')) {
  console.error('config.json -> "fecha" debe tener el formato AAAA-MM-DD (por ejemplo "2020-01-31").');
  process.exit(1);
}

// ---------- la carta en texto plano (contenido/carta.txt) ----------
// Bloques separados por una línea en blanco: el primero es el saludo, el último es la despedida
// (o el penúltimo, si el último empieza por "P.D."), y los de en medio son los párrafos.
// Las líneas que empiezan por # son comentarios y no salen en la carta.
try {
  const texto = await readFile(join(DIR_CONTENIDO, 'carta.txt'), 'utf8');
  const bloques = texto.replace(/\r/g, '').split(/\n[ \t]*\n/)
    .map((bl) => bl.split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#')).join(' '))
    .filter(Boolean);
  const posdata = /^p\.?\s?d\.?/i.test(bloques.at(-1) || '') ? bloques.pop() : '';
  if (bloques.length >= 3) {
    config.carta = {
      ...(config.carta || {}),
      saludo: bloques.shift(),
      despedida: bloques.pop(),
      parrafos: bloques,
      posdata,
    };
  } else {
    console.warn('  ! contenido/carta.txt: hacen falta al menos 3 bloques (saludo, un párrafo y despedida); uso la carta de config.json');
  }
} catch {
  /* sin carta.txt: se usa la carta de config.json */
}

// La fecha sola sería fácil de adivinar con un programa, así que la clave de cifrado es
// fecha + una clave aleatoria que viaja en el enlace (detrás de la #). Se genera una sola vez
// y se guarda en contenido/: si se borra ese archivo, cambia el enlace.
const RUTA_LLAVE = join(DIR_CONTENIDO, 'clave-enlace.txt');
let llave;
try {
  llave = (await readFile(RUTA_LLAVE, 'utf8')).trim();
} catch (e) {
  if (e.code !== 'ENOENT') throw e;
  const letras = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  llave = Array.from({ length: 22 }, () => letras[crypto.randomInt(letras.length)]).join('');
  await writeFile(RUTA_LLAVE, llave + '\n');
}
if (!/^[A-Za-z0-9]{22}$/.test(llave)) {
  console.error(`${RUTA_LLAVE} no tiene una clave válida (22 letras y números). Bórralo y vuelve a compilar.`);
  process.exit(1);
}

const salt = crypto.randomBytes(16);
const clave = crypto.pbkdf2Sync(`${config.fecha}|${llave}`, salt, ITERACIONES, 32, 'sha256');

// ---------- preparar carpeta de media ----------
await rm(DIR_MEDIA, { recursive: true, force: true });
await mkdir(DIR_MEDIA, { recursive: true });

const guardarMedia = async (nombre, buffer) => {
  const { iv, ct } = cifrar(clave, buffer);
  await writeFile(join(DIR_MEDIA, nombre), Buffer.concat([iv, ct]));
};

// ---------- fotos ----------
// Nombre de archivo recomendado:  "2025-02-14 Nuestra primera cena.jpg"
//   -> fecha = 2025-02-14, pie = "Nuestra primera cena"
// También puedes poner textos a mano en config.json -> "fotos": { "archivo.jpg": { "pie": "...", "fecha": "..." } }
const analizarNombre = (archivo) => {
  let base = basename(archivo, extname(archivo));
  let fecha = '';
  const m = base.match(/^(\d{4}-\d{2}-\d{2})[\s_-]*(.*)$/);
  if (m) {
    fecha = m[1];
    base = m[2];
  }
  let pie = base.replace(/^\d+[\s._-]+/, '').replace(/[_]+/g, ' ').trim();
  // nombres de cámara, WhatsApp o capturas (IMG_4028, 2ba60e58-…, PXL_2024…) no son pies de foto
  const automatico = /^(img|dsc[n]?|pxl|photo|image|imagen|foto|screenshot|captura|wa\d*|whatsapp)[\s._-]*[\w\s.-]*\d$/i.test(pie)
    || /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(pie)
    || /^[\d\s._-]+$/.test(pie);
  if (automatico) pie = '';
  return { fecha, pie };
};

const fotos = [];
const idPorArchivo = {};
let ficherosFoto = [];
try {
  const todos = (await readdir(DIR_FOTOS)).filter((f) => !f.startsWith('_') && !f.startsWith('.'));
  ficherosFoto = todos
    .filter((f) => EXT_FOTO.has(extname(f).toLowerCase()))
    .sort((a, b) => a.localeCompare(b, 'es', { numeric: true }));
  for (const f of todos.filter((x) => !EXT_FOTO.has(extname(x).toLowerCase()))) {
    const aviso = /\.hei[cf]$/i.test(f) ? ' (HEIC del iPhone: conviértela a JPG antes)' : '';
    console.warn(`  ! Ignoro "${f}": formato no admitido${aviso}`);
  }
} catch {
  /* carpeta de fotos vacía o inexistente: seguimos sin fotos */
}

for (const archivo of ficherosFoto) {
  const ruta = join(DIR_FOTOS, archivo);
  const manual = (config.fotos && config.fotos[archivo]) || {};
  if (manual.excluir) {
    console.log(`  - "${archivo}" excluida (config.json -> fotos)`);
    continue;
  }
  try {
    let entrada = ruta;
    // Algunas fotos (WhatsApp, capturas editadas) llegan giradas y sin marca de orientación:
    // "girar": 90 | 180 | 270 (en el sentido de las agujas del reloj) las endereza.
    if (manual.girar) {
      const orientada = await sharp(ruta, { failOn: 'none' }).rotate().toBuffer();
      entrada = await sharp(orientada).rotate(Number(manual.girar)).toBuffer();
    }
    const base = sharp(entrada, { failOn: 'none' }).rotate(); // respeta la orientación EXIF del móvil
    const [mini, grande] = await Promise.all([
      base.clone().resize({ width: 640, height: 640, fit: 'cover', position: 'centre' }).jpeg({ quality: 78, mozjpeg: true }).toBuffer(),
      base.clone().resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 80, mozjpeg: true }).toBuffer(),
    ]);
    const id = idAleatorio();
    await guardarMedia(`${id}.t.bin`, mini);
    await guardarMedia(`${id}.f.bin`, grande);
    const auto = analizarNombre(archivo);
    fotos.push({ id, pie: manual.pie ?? auto.pie, fecha: manual.fecha ?? auto.fecha });
    idPorArchivo[archivo] = id;
  } catch (e) {
    console.warn(`  ! No pude procesar "${archivo}": ${e.message}`);
  }
}

// ---------- música (opcional) ----------
// Quita los últimos N segundos de un mp3 cortando por tramas (sin recodificar y sin tocar el original).
function recortarMp3(buf, segundos) {
  const KBPS = { 1: [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], 2: [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160] };
  const HZ = { 3: [44100, 48000, 32000], 2: [22050, 24000, 16000], 0: [11025, 12000, 8000] };
  let i = 0;
  if (buf.toString('latin1', 0, 3) === 'ID3') i = 10 + ((buf[6] << 21) | (buf[7] << 14) | (buf[8] << 7) | buf[9]);
  const tramas = [];
  while (i + 4 <= buf.length) {
    const ver = (buf[i + 1] >> 3) & 3, br = buf[i + 2] >> 4, sr = (buf[i + 2] >> 2) & 3;
    const valida = buf[i] === 0xff && (buf[i + 1] & 0xe0) === 0xe0 && ver !== 1 && ((buf[i + 1] >> 1) & 3) === 1 && br > 0 && br < 15 && sr < 3;
    if (!valida) { i++; continue; }
    const v1 = ver === 3, hz = HZ[ver][sr];
    const tam = Math.floor(((v1 ? 144 : 72) * KBPS[v1 ? 1 : 2][br] * 1000) / hz) + ((buf[i + 2] >> 1) & 1);
    if (i + tam > buf.length) break;
    const lado = v1 ? ((buf[i + 3] >> 6) === 3 ? 17 : 32) : ((buf[i + 3] >> 6) === 3 ? 9 : 17);
    const marca = buf.toString('latin1', i + 4 + lado, i + 8 + lado);
    const indice = !tramas.length && (marca === 'Xing' || marca === 'Info') ? i + 4 + lado : 0;
    tramas.push({ ini: i, fin: i + tam, dur: indice ? 0 : (v1 ? 1152 : 576) / hz, indice });
    i += tam;
  }
  const total = tramas.reduce((s, f) => s + f.dur, 0);
  if (total <= segundos + 5) throw new Error('no puedo recortar tanto esta canción');
  let t = 0, n = 0, fin = 0;
  for (const f of tramas) {
    if (t >= total - segundos) break;
    t += f.dur; fin = f.fin;
    if (!f.indice) n++;
  }
  const out = Buffer.from(buf.subarray(0, fin));
  const x = tramas[0]?.indice; // cabecera con la duración: hay que actualizarla
  if (x) {
    const flags = out.readUInt32BE(x + 4);
    let p = x + 8;
    if (flags & 1) { out.writeUInt32BE(n, p); p += 4; }
    if (flags & 2) out.writeUInt32BE(fin - tramas[0].ini, p);
  }
  console.log(`  canción recortada: ${total.toFixed(1)} s -> ${t.toFixed(1)} s`);
  return out;
}

// Una o varias canciones (mp3 en canciones/). Cada una suena desde la sección indicada en "desde"
// (id de sección: portada, album, carta, razones, juego, memory, vales, yinkana, cierre) hasta la
// siguiente; la primera sin "desde" suena desde el principio. Se cruzan con un fundido.
//   "musica": { "volumen": 0.6, "pistas": [ { "archivo": "cancion.mp3", "titulo": "Mi canción", "desde": "carta" } ] }
// Una pista con "enJuego": true suena solo mientras se juega. "recortarFinal": 10 quita los últimos 10 s.
// (también vale la forma antigua: "musica": { "archivo": "...", "titulo": "..." })
let musica = null;
{
  const cfg = config.musica;
  const pedidas = !cfg ? [] : Array.isArray(cfg.pistas) ? cfg.pistas : cfg.archivo ? [cfg] : [];
  const tipos = { '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg', '.wav': 'audio/wav' };
  const idPorCancion = {}; // una misma canción puede sonar en dos momentos sin duplicar el archivo
  const pistas = [];
  for (const p of pedidas) {
    if (!p?.archivo) continue;
    try {
      if (!idPorCancion[p.archivo]) {
        let buf;
        try { buf = await readFile(join(DIR_CANCIONES, p.archivo)); } catch { buf = await readFile(join(DIR_CONTENIDO, p.archivo)); }
        if (p.recortarFinal > 0 && extname(p.archivo).toLowerCase() === '.mp3') buf = recortarMp3(buf, p.recortarFinal);
        const id = `m${idAleatorio()}`;
        await guardarMedia(`${id}.bin`, buf);
        idPorCancion[p.archivo] = id;
      }
      pistas.push({
        id: idPorCancion[p.archivo],
        titulo: p.titulo || '',
        desde: p.desde || '',
        enJuego: !!p.enJuego,
        tipo: tipos[extname(p.archivo).toLowerCase()] || 'audio/mpeg',
      });
    } catch (e) {
      console.warn(`  ! No encuentro la canción "${p.archivo}" en canciones/ ni en contenido/: ${e.message}`);
    }
  }
  if (pistas.length) musica = { volumen: cfg.volumen ?? 0.6, pistas };
}

// ---------- memory: qué fotos usar ----------
const memoryCfg = config.memory || {};
let idsMemory = [];
if (Array.isArray(memoryCfg.archivos) && memoryCfg.archivos.length) {
  idsMemory = memoryCfg.archivos
    .map((a) => {
      if (!idPorArchivo[a]) console.warn(`  ! memory: no encuentro la foto "${a}" en fotos/`);
      return idPorArchivo[a];
    })
    .filter(Boolean);
} else if (fotos.length) {
  // repartimos las parejas a lo largo de todas las fotos
  const n = Math.min(memoryCfg.parejas || 8, fotos.length);
  const paso = fotos.length / n;
  idsMemory = Array.from({ length: n }, (_, i) => fotos[Math.floor(i * paso)].id);
}

// foto de portada (opcional, por defecto la primera)
let idPortada = null;
if (config.portada && config.portada.foto && idPorArchivo[config.portada.foto]) idPortada = idPorArchivo[config.portada.foto];
else if (fotos.length) idPortada = fotos[0].id;

// ---------- payload cifrado ----------
const payload = {
  ...config,
  fotos,
  musica,
  memory: { ...memoryCfg, ids: idsMemory },
  portada: { ...(config.portada || {}), idFoto: idPortada },
};
delete payload.memory.archivos;
// "yinkana": { "oculta": true, ... } -> no se publica nada de ella y la sección no aparece
if (payload.yinkana?.oculta) delete payload.yinkana;

const { iv, ct } = cifrar(clave, Buffer.from(JSON.stringify(payload), 'utf8'));
const salida = {
  v: 1,
  iter: ITERACIONES,
  salt: salt.toString('base64'),
  iv: iv.toString('base64'),
  ct: ct.toString('base64'),
};
await mkdir(DIR_SALIDA, { recursive: true });
await writeFile(join(DIR_SALIDA, 'datos.json'), JSON.stringify(salida));

const kb = async (f) => ((await stat(f)).size / 1024).toFixed(0);
console.log('Listo. Contenido cifrado con la fecha del candado.');
console.log(`  datos.json  ${await kb(join(DIR_SALIDA, 'datos.json'))} KB`);
console.log(`  fotos       ${fotos.length}${fotos.length ? '' : '  (no hay fotos en fotos/, la página mostrará marcadores)'}`);
console.log(`  memory      ${idsMemory.length} parejas`);
console.log(`  música      ${musica ? musica.pistas.map((p) => p.titulo || 'sin título').join(' · ') : 'no'}`);
console.log(`  razones     ${(config.razones?.lista || []).length}   doradas ${(config.juego?.razones || []).length}   vales ${(config.vales?.lista || []).length}   ${config.yinkana?.oculta ? 'yinkana oculta' : `paradas yinkana ${(config.yinkana?.paradas || []).length}`}`);

// Aviso: textos que todavía son de ejemplo (para que no se cuelen en la versión final)
const pendientes = [];
const recorrer = (v, ruta) => {
  if (typeof v === 'string') { if (/\(ejemplo\)|\[EJEMPLO/i.test(v)) pendientes.push(ruta); }
  else if (Array.isArray(v)) v.forEach((x, i) => recorrer(x, `${ruta}[${i}]`));
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) recorrer(x, ruta ? `${ruta}.${k}` : k);
};
recorrer(config.yinkana?.oculta ? { ...config, yinkana: null } : config, '');
if (pendientes.length) {
  console.log(`\n  ⚠ Quedan ${pendientes.length} textos de ejemplo por reescribir:`);
  const resumen = {};
  for (const r of pendientes) { const k = r.replace(/\[\d+\]/g, '').replace(/\.[^.]+$/, '') || r; (resumen[k] ||= []).push(r); }
  for (const [k, v] of Object.entries(resumen)) console.log(`     ${k}  (${v.length})`);
} else {
  console.log('\n  ✓ No queda ningún texto de ejemplo.');
}

console.log(`\n  Enlace para probar en este ordenador:  http://localhost:5173/#${llave}`);
console.log(`  Cuando esté publicada, el enlace es la dirección de la web + #${llave}`);
