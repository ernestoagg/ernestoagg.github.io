/** Lo común a las escenas: todo depende de la posición del scroll, suavizada con el muelle. */
import type { Escena } from './apertura';
import { Muelle } from './movimiento';

/** tamaño del teléfono en puntos, marco incluido */
const ANCHO = 430;
const ALTO = 902;

export const paso = (s: number, a: number, b: number): number => {
  const t = Math.max(0, Math.min(1, (s - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export const mezcla = (a: number, b: number, t: number): number => a + (b - a) * t;

export const poner = (el: HTMLElement, o: number, transform = ''): void => {
  el.style.opacity = o.toFixed(3);
  el.style.visibility = o < 0.002 ? 'hidden' : '';
  el.style.transform = transform;
};

/** escala el teléfono a la pantalla y devuelve su alto en px */
export function medirTelefono(movil: HTMLElement, vw: number, vh: number, estrecho: boolean): number {
  const alto = estrecho ? Math.min(vh * 0.62, (vw * 0.82 * ALTO) / ANCHO) : Math.min(vh * 0.7, 640);
  movil.style.zoom = String(alto / ALTO);
  return alto;
}

interface Partes {
  medir(vw: number, vh: number, estrecho: boolean): void;
  /** `s` en pantallas de scroll */
  pintar(s: number, velo: number, quieto: boolean): void;
  frases: ReadonlyArray<readonly [number, number, number, number]>;
  final: readonly [number, number];
}

export function crearRecorrido(dialogo: HTMLDialogElement, p: Partes): Escena & { repintar(): void } {
  const $ = (s: string): HTMLElement => dialogo.querySelector<HTMLElement>(s)!;
  const reducido = matchMedia('(prefers-reduced-motion: reduce)');
  const cab = $('.dentro-cab');
  const titulo = $('.dentro-titulo');
  const pista = $('.dentro-pista');
  const final = $('.dentro-final');
  const frases = [...dialogo.querySelectorAll<HTMLElement>('.dentro-frase')];

  const muelle = new Muelle();
  muelle.w = 11;
  let velo = 0;
  let cuadro = 0;
  let antes = 0;
  let vw = 1;
  let vh = 1;

  function medir(): void {
    if (!dialogo.open) return;
    vw = dialogo.clientWidth;
    // al cambiar de tamaño se conserva la escena, no los píxeles de scroll
    if (vh !== dialogo.clientHeight) {
      vh = dialogo.clientHeight;
      dialogo.scrollTop = muelle.meta * vh;
    }
    const estrecho = vw < 700 && vh > vw;
    dialogo.classList.toggle('estrecho', estrecho);
    p.medir(vw, vh, estrecho);
    pintar();
  }

  function pintar(): void {
    const s = muelle.x;
    const quieto = reducido.matches;
    cab.style.opacity = velo.toFixed(3);
    // sin `visibility`: recibe el foco al entrar, cuando todavía no se ve
    titulo.style.opacity = ((1 - paso(s, 0.15, 0.55)) * velo).toFixed(3);
    pista.style.opacity = ((1 - paso(s, 0, 0.09)) * velo).toFixed(3);

    p.pintar(s, velo, quieto);

    // una frase a la vez
    frases.forEach((f, i) => {
      const [a, b, c, d] = p.frases[i]!;
      const e = paso(s, a, b);
      const sale = paso(s, c, d);
      poner(f, e * (1 - sale) * velo, quieto ? '' : `translateY(${(1 - e) * 18 - sale * 18}px)`);
    });
    const fin = paso(s, ...p.final);
    poner(final, fin * velo, quieto ? '' : `translateY(${(1 - fin) * 18}px)`);
    final.style.visibility = ''; // sus enlaces siguen al alcance del teclado
    final.style.pointerEvents = fin > 0.6 ? '' : 'none';
  }

  function bucle(ahora: number): void {
    cuadro = 0;
    const dt = Math.min(0.05, Math.max(0, (ahora - antes) / 1000));
    antes = ahora;
    muelle.avanzar(dt);
    const sigue = !muelle.quieto;
    if (!sigue) muelle.parar();
    pintar();
    if (sigue) cuadro = requestAnimationFrame(bucle);
  }

  dialogo.addEventListener(
    'scroll',
    () => {
      muelle.meta = dialogo.scrollTop / Math.max(1, vh);
      if (cuadro) return;
      antes = performance.now();
      cuadro = requestAnimationFrame(bucle);
    },
    { passive: true },
  );
  // al llegar con el teclado a los enlaces del final, hasta el final
  final.addEventListener('focusin', () => dialogo.scrollTo({ top: dialogo.scrollHeight }));
  new ResizeObserver(medir).observe(dialogo);

  return {
    /* algo que se esperaba ya está (espera.ts) */
    repintar() {
      if (dialogo.open && !cuadro) pintar();
    },
    reiniciar() {
      cancelAnimationFrame(cuadro);
      cuadro = 0;
      dialogo.scrollTop = 0;
      muelle.x = muelle.meta = muelle.v = 0;
      medir();
    },
    alFinal() {
      cancelAnimationFrame(cuadro);
      cuadro = 0;
      dialogo.scrollTop = dialogo.scrollHeight;
      muelle.x = muelle.meta = dialogo.scrollTop / Math.max(1, vh);
      muelle.v = 0;
      pintar();
    },
    velo(v) {
      velo = v;
      pintar();
    },
  };
}
