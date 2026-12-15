// Vida extra para la portada: guirnalda, mariposas, pétalos, sello de correos,
// flor prensada sobre la foto, subrayado dorado y flecha de "desliza".
import { $, el, gsap, reducir } from './utiles.js';
import { CATALOGO } from './dibujos.js';
import { colgarGuirnalda, mariposas, petalos, trazar } from './vida.js';

export function inicio() {
  const portada = $('#portada');
  if (!portada) return;

  // guirnalda colgada arriba
  const guirnalda = el('div', { class: 'portada__guirnalda', 'aria-hidden': 'true' });
  portada.prepend(guirnalda);
  colgarGuirnalda(guirnalda, { tam: 560, seed: 7, banderines: 9, delay: 0.5 });

  // capa de bichitos y pétalos (por encima, sin estorbar)
  const vida = el('div', { class: 'portada__vida', 'aria-hidden': 'true' });
  portada.append(vida);
  mariposas(vida, 3, { seed: 21 });
  petalos(vida, 10, { seed: 8 });

  // sello de correos y flor prensada sobre la polaroid
  const foto = $('#portada-foto');
  if (foto) {
    foto.append(
      el('span', { class: 'portada__sello', 'aria-hidden': 'true' }, CATALOGO.sello({ tam: 104, seed: 5, color: '#d94f72', texto: 'SIEMPRE JUNTOS · SIEMPRE JUNTOS · ' })),
      el('span', { class: 'portada__prensada', 'aria-hidden': 'true' }, CATALOGO.flor({ tam: 62, tallo: false, seed: 12, petalos: 8 })),
    );
  }

  // subrayado dorado que se dibuja bajo el título
  const titulo = $('.portada__titulo', portada);
  if (titulo) {
    const trazo = el('span', { class: 'portada__trazo', 'aria-hidden': 'true' }, CATALOGO.onda({ tam: 190, color: '#f6c445', ciclos: 8, seed: 4 }));
    titulo.after(trazo);
    trazar(trazo.firstElementChild, { delay: 1.5, duracion: 1.3 });
  }

  // flecha dibujada para "desliza"
  const bajar = $('.portada__bajar span', portada);
  if (bajar) {
    bajar.replaceChildren(CATALOGO.flecha({ tam: 40, color: '#f7e3c4', seed: 3 }));
    bajar.classList.add('portada__flecha');
  }
}
