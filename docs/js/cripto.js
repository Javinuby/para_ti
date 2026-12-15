// Descifrado en el navegador (WebCrypto): PBKDF2 -> AES-256-GCM.
// Es el mismo esquema que usa build.mjs para cifrar.

const codificador = new TextEncoder();

export const deB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

export async function derivarClave(texto, salt, iteraciones) {
  const base = await crypto.subtle.importKey('raw', codificador.encode(texto), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: iteraciones, hash: 'SHA-256' },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['decrypt'],
  );
}

export const descifrar = (clave, iv, datos) => crypto.subtle.decrypt({ name: 'AES-GCM', iv }, clave, datos);

// Devuelve una función media(nombreArchivo, tipoMime) -> Promise<blobURL>
// que descarga un archivo cifrado de /media, lo descifra y lo cachea.
export function crearMedia(clave) {
  const cache = new Map();
  return function media(nombre, tipo) {
    if (!cache.has(nombre)) {
      const promesa = (async () => {
        const r = await fetch(`media/${nombre}`);
        if (!r.ok) throw new Error(`media ${nombre}: ${r.status}`);
        const buf = new Uint8Array(await r.arrayBuffer());
        const plano = await descifrar(clave, buf.slice(0, 12), buf.slice(12));
        return URL.createObjectURL(new Blob([plano], { type: tipo }));
      })();
      promesa.catch(() => cache.delete(nombre));
      cache.set(nombre, promesa);
    }
    return cache.get(nombre);
  };
}
