// Servidor estático mínimo para probar la página en local (sin dependencias).
//   npm run dev        ->  http://localhost:5173
// Hace falta servirla por http(s): abriendo index.html con doble clic NO funciona
// (el navegador bloquea fetch y el cifrado fuera de un origen "seguro").
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = resolve(fileURLToPath(new URL('./docs', import.meta.url)));
const PUERTO = Number(process.env.PORT) || 5173;

const TIPOS = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2',
  '.bin': 'application/octet-stream',
};

http
  .createServer(async (req, res) => {
    try {
      let ruta = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      if (ruta.endsWith('/')) ruta += 'index.html';
      const archivo = normalize(join(RAIZ, ruta));
      if (!archivo.startsWith(RAIZ)) throw Object.assign(new Error('fuera'), { code: 'ENOENT' });
      const info = await stat(archivo);
      if (!info.isFile()) throw Object.assign(new Error('no es archivo'), { code: 'ENOENT' });
      const datos = await readFile(archivo);
      res.writeHead(200, {
        'Content-Type': TIPOS[extname(archivo)] || 'application/octet-stream',
        'Cache-Control': 'no-store',
      });
      res.end(datos);
    } catch {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('No encontrado');
    }
  })
  .listen(PUERTO, async () => {
    let llave = '';
    try { llave = '#' + (await readFile(new URL('./contenido/clave-enlace.txt', import.meta.url), 'utf8')).trim(); } catch { /* aún sin compilar */ }
    console.log(`Ábrela en http://localhost:${PUERTO}/${llave}`);
  });
