# Página de aniversario

Una página tipo álbum de recuerdos con un candado que solo se abre con vuestra fecha.
Todo lo personal (textos, fotos, música) va **cifrado** con esa fecha: aunque alguien
mire el código de la web, no puede leer nada.

## Cómo está organizado

| Carpeta / archivo | Qué es | ¿Se sube a GitHub? |
|---|---|---|
| `contenido/config.json` | Todos los textos y la fecha secreta | **NO** (está en `.gitignore`) |
| `fotos/` | Tus fotos originales | **NO** (está en `.gitignore`) |
| `canciones/` | Tus mp3 originales | **NO** (está en `.gitignore`) |
| `build.mjs` | Cifra el contenido y lo deja en `docs/` | Sí |
| `src/` | El código de la página (JavaScript con GSAP, roughjs, matter-js y fireworks-js) | Sí |
| `bundle.mjs` | Empaqueta `src/` en `docs/js/app.js` | Sí |
| `docs/` | La web lista para publicar (todo lo personal va cifrado) | Sí |
| `servidor.mjs` | Servidor local para probar | Sí |

> El repositorio de GitHub Pages gratuito es público. Por eso `contenido/`, `fotos/` y `canciones/`
> **nunca** deben subirse: ahí está todo sin cifrar.

## Probar en tu ordenador

```powershell
npm install        # solo la primera vez
npm run build      # empaqueta el código (src/) y cifra contenido/ y fotos/ dentro de docs/
npm run dev        # abre http://localhost:5173
```

Tienes que abrirla por `http://localhost` (no con doble clic en `index.html`):
el navegador necesita un origen seguro para descifrar.

## El enlace

Para abrir la página hacen falta dos cosas: **el enlace con la clave** (`https://…/#` seguido de 22
letras y números) y la fecha. La clave se crea sola en la primera compilación y se guarda en
`contenido/clave-enlace.txt`; `npm run build` te enseña el enlace. No la subas ni la borres: si
se pierde, se genera otra y el enlace que mandaste deja de funcionar.

## Qué editar

1. **La carta**: se escribe en `contenido/carta.txt` (texto normal, con instrucciones dentro).
   **El resto de textos** (razones, vales, yinkana...): `contenido/config.json`. Lo que
   pone `(ejemplo)` o `[EJEMPLO]` son marcadores que hay que reescribir.
2. **Fotos**: copia las fotos a `fotos/` (JPG o PNG; los HEIC del iPhone, conviértelos antes).
   Si el nombre empieza por la fecha, se usa como fecha y pie de foto:
   `2025-02-14 Nuestra primera cena.jpg`. Los nombres de cámara (`IMG_4028`) no se muestran
   como pie. También se pueden ajustar a mano en `config.json`:
   `"fotos": { "IMG_4706.jpg": { "pie": "Verano", "fecha": "2025-08-01", "girar": 90 }, "captura.png": { "excluir": true } }`
   (`girar` endereza una foto que sale tumbada: 90, 180 o 270; `excluir` la deja fuera).
   Para **quitar una foto** del álbum, muévela a una subcarpeta `fotos/_fuera/` (todo lo que
   empiece por `_` se ignora). Para el memory se reparten automáticamente; si prefieres elegirlas, pon sus nombres en
   `memory.archivos`. La foto de portada se elige con `portada.foto`.
3. **Música** (opcional): copia los mp3 a `canciones/` y en `config.json` pon
   `"musica": { "volumen": 0.6, "pistas": [ { "archivo": "cancion.mp3", "titulo": "Mi canción" }, { "archivo": "otra.mp3", "titulo": "Otra", "desde": "memory" } ] }`.
   Cada canción suena desde la sección indicada en `desde` (`album`, `carta`, `razones`, `juego`,
   `memory`, `vales`, `yinkana`, `cierre`) hasta la siguiente, con un fundido al cambiar; la primera
   sin `desde` suena desde el principio. Una misma canción puede aparecer en dos momentos.
   Si el navegador no deja arrancar sola, empieza con el primer toque; el botón ♪ la pausa.
   La carta puede llevar una `posdata`.
4. **El camino de las flores** (plataformas): bloque `juego` de `config.json`. En `razones`
   pon hasta 8 textos: los primeros 7 están escondidos por el nivel como papelitos dorados
   (cada uno que se encuentra cae dentro del tarro) y **el último lo entrega él al llegar
   al final**. Si pones menos, se usan solo esos. `pelo` es el color del pelo de ella
   (por ejemplo `"#4a2f22"`); `final` es el mensaje de la pantalla final. El nivel (plataformas,
   huecos, muelles, flores) está en `src/nivel.js`. Con ordenador se juega con las flechas
   (o A D) y la barra espaciadora; en móvil aparece un joystick y un botón.
La **yinkana** está escondida con `"oculta": true` dentro de `yinkana` en `config.json`;
   para que vuelva a salir, ponlo en `false`.
5. Después de cada cambio: `npm run build`. Al final avisa de los textos que siguen siendo de
   ejemplo (`(ejemplo)` / `[EJEMPLO`) para que no se cuele ninguno.
6. **Diseño**: los estilos están en `docs/css/` (`escena.css` es el aspecto del álbum: tela,
   papeles, frasco, mesa de parejas y cielo final). Los dibujos de los márgenes se colocan
   en `src/fondo.js` (lista `ADORNOS`). Si tocas algo de `src/`, `npm run build` lo reempaqueta.

## Publicar en GitHub Pages

1. Crea el repo y sube **solo** lo que no está en `.gitignore` (`git status` no debe
   mostrar `contenido/` ni `fotos/`).
2. En GitHub: Settings → Pages → *Deploy from a branch* → rama `main`, carpeta `/docs`.
3. Cada vez que cambies algo: `npm run build`, commit y push.

## Los juegos en el móvil de ella

El progreso (razones abiertas, vales canjeados, yinkana) se guarda en el propio
dispositivo. En el menú (☰) hay "Reiniciar juegos" para empezar de cero, por ejemplo
después de probar tú la yinkana y antes de dársela.
