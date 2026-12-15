// Vida para la pantalla del candado: guirnalda, flores que crecen, mariposas y pétalos.
import { $, el, gsap, reducir, confeti } from './utiles.js';
import { CATALOGO } from './dibujos.js';
import { colgarGuirnalda, mariposas, petalos } from './vida.js';

export function decorarCandado() {
  const candado = $('#candado');
  const papel = $('#candado-papel');
  const icono = $('#candado-icono');
  if (!candado || !papel) return null;

  const capa = el('div', { class: 'candado__vida', 'aria-hidden': 'true' });
  candado.prepend(capa);

  const arriba = el('div', { class: 'candado__guirnalda' });
  capa.append(arriba);
  colgarGuirnalda(arriba, { tam: 560, seed: 4, banderines: 9 });

  // flores que crecen desde abajo
  const flores = [
    { x: '-9%', w: 128, r: -10, seed: 3, petalos: 9 },
    { x: '70%', w: 150, r: 11, seed: 8, petalos: 10 },
    { x: '30%', w: 86, r: -5, seed: 21, petalos: 8 },
    { x: '52%', w: 100, r: 6, seed: 14, petalos: 9 },
  ];
  flores.forEach((f, i) => {
    const n = el('div', { class: 'candado__flor' }, CATALOGO.flor({ tam: f.w, seed: f.seed, petalos: f.petalos }));
    n.style.left = f.x;
    n.style.setProperty('--r', `${f.r}deg`);
    capa.append(n);
    if (!reducir) gsap.from(n.firstElementChild, { scale: 0.1, transformOrigin: '50% 100%', duration: 1.5, delay: 0.5 + i * 0.18, ease: 'back.out(1.6)' });
  });

  mariposas(capa, 2, { seed: 11 });
  petalos(capa, 8, { seed: 5 });

  // sello y flor prensada sobre el papel
  papel.append(
    el('span', { class: 'candado__sello', 'aria-hidden': 'true', texto: 'solo para ti' }),
    el('span', { class: 'candado__prensada', 'aria-hidden': 'true' }, CATALOGO.flor({ tam: 70, tallo: false, seed: 6, petalos: 8 })),
    el('span', { class: 'candado__corazon', 'aria-hidden': 'true' }, CATALOGO.corazon({ tam: 30, seed: 9 })),
  );

  let balanceo = null;
  if (!reducir) {
    gsap.from(papel, { y: -170, rotation: -9, opacity: 0, duration: 1.25, delay: 0.15, ease: 'back.out(1.25)', clearProps: 'transform,opacity' });
    balanceo = gsap.to(icono, { rotation: 4, transformOrigin: '50% 0', yoyo: true, repeat: -1, duration: 2.3, ease: 'sine.inOut', delay: 1.2 });
  }

  return {
    exito() {
      balanceo?.kill();
      gsap.to(icono, { rotation: 0, duration: 0.3 });
      const r = icono.getBoundingClientRect();
      confeti({ x: r.left + r.width / 2, y: r.top + r.height / 2, cantidad: 130 });
    },
    fallo() {
      if (reducir) return;
      balanceo?.pause();
      gsap.fromTo(icono, { rotation: -16 }, { rotation: 0, duration: 0.9, ease: 'elastic.out(1.5,.28)', onComplete: () => balanceo?.resume() });
    },
  };
}
