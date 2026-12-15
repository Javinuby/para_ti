// Empaqueta el código de src/ (con GSAP, roughjs, matter-js, etc.) en docs/js/app.js.
//   npm run bundle          -> versión minimizada (la que se publica)
//   npm run bundle -- --dev -> sin minimizar y con mapas, para depurar
import { build } from 'esbuild';

const dev = process.argv.includes('--dev');
await build({
  entryPoints: ['src/app.js'],
  outfile: 'docs/js/app.js',
  bundle: true,
  format: 'esm',
  target: 'es2020',
  minify: !dev,
  sourcemap: dev ? 'inline' : false,
  legalComments: 'none',
  define: { __DEV__: String(dev) },
  logLevel: 'info',
});
