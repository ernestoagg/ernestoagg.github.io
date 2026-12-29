/**
 * La portada: la foto del fotograma 0 a pantalla completa; al deslizar, la cámara se aleja hasta la tira.
 * `p` va de 0 (la foto) a 1 (la tira). Las entradas y el bucle son de main.ts.
 */
import { colocarFoto } from './apertura';
import { Muelle, Rastro } from './movimiento';
import { acercar, type Encuadre } from './pelicula';

/** ya se pasó en esta pestaña (lo lee el script de la cabecera) */
export const VISTA = 'carrete:intro';
/** con esto recorrido, o con esta prisa (recorridos por segundo), se completa sola */
const INTENCION = 0.22;
const PRISA = 0.9;
/** segundos de un recorrido entero sin gesto, y del fundido con movimiento reducido */
const DURA = 1.1;
const FUNDIDO = 0.28;
/** rigidez del muelle: siguiendo a la mano, al soltar y con prisa */
const W_MANO = 16;
const W_SOLO = 8;
const W_PRISA = 16;

const entre = (v: number): number => Math.max(0, Math.min(1, v));

/** la orilla de arriba (perforaciones con su halo y números de borde), en mm sobre el eje de la película */
const ORILLA_ALTA = 34.2;
const ORILLA_BAJA = 27.7;
/** px de aire entre esa orilla y la cabecera con los que esta ya se ve entera */
const AIRE = 24;

/** Teclas que la pasan; con movimiento reducido, cualquiera. */
export function pasa(e: KeyboardEvent, reducido: boolean): boolean {
  if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.key === 'Tab') return false;
  // Intro y Espacio sobre un enlace o un botón son suyos
  if ((e.key === 'Enter' || e.key === ' ') && e.target instanceof Element && e.target.closest('a, button')) return false;
  return reducido || [' ', 'Enter', 'Escape', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'PageDown', 'End'].includes(e.key);
}

export function crearIntro(visor: HTMLElement, reducido: MediaQueryList, vuelta: HTMLElement) {
  const raiz = document.documentElement;
  const $ = (s: string): HTMLElement => visor.querySelector<HTMLElement>(s)!;
  const capa = $('.intro');
  const foto = $('.intro-foto');
  const img = foto.querySelector('img')!;
  const velo = $('.intro-velo');
  const titulo = $('.intro-titulo');
  const pista = $('.intro-pista');
  const tira = [$('ul'), $('.pie')];
  const enlaces = document.querySelector<HTMLElement>('.cab nav')!;

  const muelle = new Muelle();
  const rastro = new Rastro();
  /** recorrido por reloj, cuando no hay gesto del que heredar */
  let reloj: { t: number; dura: number; de: number } | undefined;
  let activa = raiz.classList.contains('con-intro');
  for (const t of tira) t.inert = activa;

  const p = (): number => entre(muelle.x);
  /** sin más esperas: la lámpara ya caliente y el texto puesto */
  const lista = (): void => capa.classList.add('ya');

  img.decode().then(
    () => {
      capa.classList.add('encendida');
      if (reducido.matches) lista();
    },
    lista,
  );
  img.addEventListener('animationend', lista);

  function guardar(): void {
    try {
      sessionStorage.setItem(VISTA, '1');
    } catch {
      // sin almacenamiento saldrá otra vez
    }
  }

  function terminar(): void {
    if (!activa) return;
    const conFoco = document.activeElement === pista;
    activa = false;
    reloj = undefined;
    muelle.x = muelle.meta = 1;
    muelle.v = 0;
    lista();
    for (const t of tira) t.inert = false;
    raiz.classList.remove('con-intro', 'intro-lejos');
    if (conFoco) vuelta.focus({ preventScroll: true });
    guardar();
  }

  /** hacia un extremo por su cuenta */
  function ir(a: 0 | 1, rapido = false): void {
    if (!activa) return;
    lista();
    // ya va de camino: que siga
    if (reloj && muelle.meta === a && !rapido) return;
    const parada = !reloj && Math.abs(muelle.v) < 0.05 && Math.abs(muelle.x - (1 - a)) < 0.02;
    if (reducido.matches || (parada && !rapido)) {
      reloj = { t: 0, dura: reducido.matches ? FUNDIDO : DURA, de: p() };
      muelle.meta = a;
      muelle.v = 0;
    } else {
      reloj = undefined;
      muelle.w = rapido ? W_PRISA : W_SOLO;
      muelle.soltar(a);
    }
  }

  return {
    get activa() {
      return activa;
    },
    /** adónde va */
    get meta() {
      return muelle.meta;
    },
    /** lo que le toca al lienzo, como al entrar en un fotograma */
    get acercamiento() {
      return activa && !reducido.matches ? 1 - p() : 0;
    },
    /** el rótulo de la tira aparece al final del recorrido */
    get rotulo() {
      return !activa ? 1 : reducido.matches ? p() : entre((p() - 0.8) / 0.2);
    },

    /** La mano avanza o retrocede `d` recorridos; `true` si con eso ya se pasa. */
    empujar(d: number, t: number): boolean {
      if (!activa) return false;
      lista();
      if (reloj) {
        reloj = undefined;
        muelle.meta = muelle.x;
      }
      muelle.w = W_MANO;
      muelle.meta = entre(muelle.meta + d);
      rastro.anotar(muelle.meta, t);
      if (muelle.meta < 1) return false;
      muelle.w = W_SOLO;
      return true;
    },
    /** La mano suelta o se para: nunca se queda a medias. `true` si se completa. */
    soltar(t: number): boolean {
      const v = rastro.velocidad(t);
      rastro.vaciar();
      const sigue = v > PRISA || (v > -PRISA && muelle.meta >= INTENCION);
      ir(sigue ? 1 : 0);
      return sigue;
    },
    completar(rapido = false): void {
      ir(1, rapido);
    },
    /** la mano va hacia atrás con una muesca */
    retroceder(): void {
      ir(0);
    },
    /** otra vez desde la tira */
    volver(): void {
      if (activa) return;
      const conFoco = document.activeElement === vuelta;
      activa = true;
      muelle.x = muelle.meta = 1;
      raiz.classList.add('con-intro', 'intro-lejos');
      if (conFoco) pista.focus({ preventScroll: true });
      for (const t of tira) t.inert = true;
      ir(0);
    },
    avanzar(dt: number): boolean {
      if (!activa) return false;
      const antes = muelle.x;
      if (reloj) {
        reloj.t += dt / reloj.dura;
        const k = entre(reloj.t);
        muelle.x = reloj.de + (muelle.meta - reloj.de) * k * k * k * (k * (k * 6 - 15) + 10);
        // por si el muelle toma el relevo a medias
        muelle.v = k === 1 || !dt ? 0 : (muelle.x - antes) / dt;
        if (k === 1) reloj = undefined;
      } else if (!muelle.quieto) muelle.avanzar(dt);
      if (!reloj && muelle.meta === 1 && muelle.x > 0.998) {
        terminar();
        return true;
      }
      if (!reloj && muelle.quieto) muelle.parar();
      return !!reloj || muelle.x !== antes || !muelle.quieto;
    },
    encuadrar(marco: Encuadre, w: number, h: number): void {
      if (!activa) return;
      const quieta = reducido.matches;
      const e = quieta ? 1 : 1 - p();
      colocarFoto(foto, marco, w, h, e, 0);
      foto.style.opacity = String(entre((e - 0.3) / 0.5));
      capa.style.opacity = quieta ? String(1 - p()) : '';
      const texto = quieta ? 1 : 1 - entre(p() / 0.2);
      velo.style.opacity = titulo.style.opacity = pista.style.opacity = String(texto);
      pista.style.pointerEvents = texto > 0.5 ? '' : 'none';
      raiz.classList.toggle('intro-lejos', p() > 0.8);
      // la cabecera se apaga mientras la orilla de la película le pasa por detrás
      const camara = acercar(marco, w, h, e);
      const caja = enlaces.getBoundingClientRect();
      const hueco = Math.max(camara.cy - ORILLA_ALTA * camara.mm - (caja.bottom - 6), caja.top + 6 - (camara.cy - ORILLA_BAJA * camara.mm));
      const k = entre(hueco / AIRE);
      enlaces.style.setProperty('--cab', String(k * k * (3 - 2 * k)));
    },
    /** a la tira, sin recorrido */
    cortar: terminar,
  };
}

/** Mientras se monta la película, el gesto se recuerda. Devuelve quien deja de escuchar y dice si lo hubo. */
export function recordar(visor: HTMLElement, reducido: MediaQueryList): () => boolean {
  let pedido = false;
  const fin = new AbortController();
  const signal = fin.signal;
  const pedir = (): void => void (pedido = true);
  visor.addEventListener(
    'wheel',
    (e) => {
      if (e.ctrlKey) return;
      e.preventDefault();
      pedir();
    },
    { passive: false, signal },
  );
  visor.addEventListener('pointerup', pedir, { signal });
  window.addEventListener(
    'keydown',
    (e) => {
      if (!pasa(e, reducido.matches)) return;
      e.preventDefault();
      pedir();
    },
    { signal },
  );
  return () => {
    fin.abort();
    return pedido;
  };
}
