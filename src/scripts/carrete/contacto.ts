/** Dentro de «Experiencia y contacto»: se sube la escalera hacia las puertas. */
import type { Escena } from './apertura';
import { crearRecorrido, mezcla, paso } from './escena';

/** dónde quedan las puertas al llegar arriba, en alto de pantalla */
const ARRIBA = 0.31;
const ARRIBA_ESTRECHO = 0.36;

/**
 * «Copiar correo». Cada botón va junto a su aviso y su correo, dentro del mismo bloque.
 * Si el portapapeles falla, el correo queda seleccionado.
 */
export function prepararCopiar(): void {
  for (const boton of document.querySelectorAll<HTMLButtonElement>('[data-copiar]')) {
    const bloque = boton.closest<HTMLElement>('.co-final, .co-etapa')!;
    const correo = bloque.querySelector<HTMLElement>('[data-correo]')!;
    const aviso = bloque.querySelector<HTMLElement>('[data-aviso]')!;
    const textos = boton.dataset;
    let vuelta = 0;
    const decir = (texto: string, anuncio: string): void => {
      boton.textContent = texto;
      aviso.textContent = anuncio;
      clearTimeout(vuelta);
      vuelta = window.setTimeout(() => {
        boton.textContent = textos['copiarTexto']!;
        aviso.textContent = '';
      }, 4000);
    };
    boton.hidden = false;
    boton.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(correo.textContent!.trim());
        decir(textos['copiado']!, textos['copiado']!);
      } catch {
        getSelection()?.selectAllChildren(correo);
        decir(textos['seleccionado']!, textos['noCopiado']!);
      }
    });
  }
}

export function crearContacto(dialogo: HTMLDialogElement): Escena {
  const $ = (s: string): HTMLElement => dialogo.querySelector<HTMLElement>(s)!;
  const nitida = $('.dentro-nitida');
  const luz = $('.co-luz');
  const sombra = $('.co-sombra');

  let vh = 1;
  let estrecho = false;
  let visto = 0;

  return crearRecorrido(dialogo, {
    medir(_w, h, e) {
      vh = h;
      estrecho = e;
    },
    pintar(s, velo, quieto) {
      // al entrar y al salir la foto tiene que calzar con el fotograma: el avance crece con lo de dentro
      const v = velo * velo * (3 - 2 * velo);
      visto = paso(s, 5.65, 6.2);
      const t = Math.max(0, Math.min(1, s / 6.15));
      // constante a media subida, suave al arrancar y al llegar
      const avance = quieto ? 0 : mezcla(t, t * t * (3 - 2 * t), 0.5) * v;
      // en vertical, algo menos: las puertas llenarían la pantalla de blanco
      const escala = mezcla(1, estrecho ? 1.3 : 1.65, avance);
      const sube = (0.5 - (estrecho ? ARRIBA_ESTRECHO : ARRIBA)) * vh * avance;
      nitida.style.transform = quieto ? '' : `translateY(${-sube}px) scale(${escala})`;
      // arriba la foto se apaga un poco para que el correo se lea
      nitida.style.opacity = (1 - (quieto ? 0.62 : estrecho ? 0.22 : 0.18) * visto * v).toFixed(3);
      // al acercarse, las paredes se recogen en penumbra: la luz queda en las puertas, sin llegar al blanco
      sombra.style.opacity = (paso(s, 0.5, 4.4) * v).toFixed(3);
      luz.style.opacity = (paso(s, 0.4, 5.75) * v * (1 - 0.6 * visto)).toFixed(3);
    },
    frases: [
      [0.45, 0.7, 1.5, 1.7],
      [1.8, 2.05, 2.85, 3.05],
      [3.15, 3.4, 4.2, 4.4],
      [4.5, 4.75, 5.55, 5.75],
    ],
    final: [5.85, 6.25],
  });
}
