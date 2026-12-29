/**
 * Entrar en un fotograma y volver: el acercamiento (0..1), la foto en alta que releva
 * al lienzo, el diálogo, la dirección (#id) y el foco. Lo de dentro lo pone cada escena.
 */
import { acercar, ALTO_MM, ANCHO_MM, PASO_MM, type Encuadre } from './pelicula';

export interface Escena {
  /** se va a entrar: desde el principio */
  reiniciar(): void;
  /** cuánto se ve lo de dentro, 0..1; con 0 solo queda la foto limpia */
  velo(v: number): void;
  /** sin recorrer nada: ya en el final */
  alFinal(): void;
}

export interface Apertura {
  readonly id: string;
  readonly activa: boolean;
  /** reloj lineal 0..1 */
  readonly avance: number;
  /** lo que mueve la cámara, ya con su curva */
  readonly acercamiento: number;
  precargar(): void;
  abrir(desde: HTMLElement, estado?: Record<string, unknown>): void;
  /** `false`, puesta de golpe; 'contenido', la foto de golpe y lo de dentro aparece */
  mostrar(modo: boolean | 'contenido'): void;
  /** salta al final y lleva el foco a lo que hay que usar allí */
  alFinal(): void;
  avanzar(dt: number): boolean;
  encuadrar(marco: Encuadre, w: number, h: number, pos: number): void;
  cortar(): void;
  ocultar(): void;
}

interface Opciones {
  id: string;
  indice: number;
  dialogo: HTMLDialogElement;
  escena: Escena;
  reducido: MediaQueryList;
  tira: HTMLElement[];
  origen: HTMLElement;
  alCambiar: () => void;
  alCerrar: () => void;
  /** se ha pulsado «Contacto» dentro */
  alContacto: () => void;
}

/** segundos del acercamiento, y lo que tarda en darse la vuelta si se interrumpe */
const DURA = 1.12;
const GIRO = 0.16;
const tramo = (x: number, a: number, b: number): number => Math.max(0, Math.min(1, (x - a) / (b - a)));

/** La foto en alta que releva al lienzo, puesta como su fotograma en el acercamiento `e`; `desvio`, en fotogramas desde la lámpara. */
export function colocarFoto(foto: HTMLElement, marco: Encuadre, w: number, h: number, e: number, desvio: number): void {
  const fin = Math.max(w / ANCHO_MM, h / ALTO_MM);
  const camara = acercar(marco, w, h, e);
  const x = desvio * PASO_MM * camara.mm;
  foto.style.width = `${ANCHO_MM * fin}px`;
  foto.style.height = `${ALTO_MM * fin}px`;
  foto.style.transform = e === 1 ? 'translate(-50%, -50%)' : `translate(-50%, -50%) translate(${x}px, ${camara.cy - h / 2}px) scale(${camara.mm / fin})`;
}

export function crearApertura(o: Opciones): Apertura {
  const { dialogo, escena, reducido } = o;
  const foto = dialogo.querySelector<HTMLElement>('.dentro-foto')!;
  const img = foto.querySelector('img')!;
  let a = 0;
  let va = 0;
  let v = 0;
  let meta = 0;
  let activa = false;
  let volviendo = false;
  let pedida = false;
  let cargada = false;
  let desde: HTMLElement = o.origen;

  const hash = `#${o.id}`;
  /** arranca y frena suave, y sigue siendo reversible en cualquier punto */
  const curva = (): number => a * a * a * (a * (a * 6 - 15) + 10) * 0.5 + a * a * (3 - 2 * a) * 0.5;

  function estado(): void {
    dialogo.classList.toggle('dentro-listo', meta === 1 && a === 1);
    dialogo.classList.toggle('dentro-tapa', a === 1);
    dialogo.style.opacity = reducido.matches && a < 1 ? String(a) : '';
  }

  function precargar(): void {
    if (pedida) return;
    pedida = true;
    for (const i of dialogo.querySelectorAll('img')) i.loading = 'eager';
    img.decode().then(
      () => {
        cargada = true;
        o.alCambiar();
      },
      () => (pedida = false),
    );
  }

  function mostrar(modo: boolean | 'contenido'): void {
    meta = 1;
    volviendo = false;
    if (!activa) {
      activa = true;
      precargar();
      escena.velo(0);
      for (const t of o.tira) t.inert = true;
      dialogo.showModal();
      escena.reiniciar();
      dialogo.querySelector<HTMLElement>('[autofocus]')?.focus({ preventScroll: true });
    }
    if (modo !== true) {
      a = 1;
      v = modo === 'contenido' ? 0 : 1;
      va = 0;
      escena.velo(v);
    }
    estado();
    o.alCambiar();
  }

  function ocultar(): void {
    if (!activa) return;
    meta = 0;
    volviendo = false;
    estado();
    o.alCambiar();
  }

  function terminar(): void {
    activa = false;
    for (const t of o.tira) t.inert = false;
    if (dialogo.open) dialogo.close();
    foto.style.opacity = '0';
    desde.focus({ preventScroll: true });
    o.alCerrar();
  }

  function pedirCierre(): void {
    if (!activa || volviendo) return;
    if ((history.state as { dentro?: string } | null)?.dentro === o.id) {
      volviendo = true;
      history.back();
    } else {
      history.replaceState(null, '', location.pathname + location.search);
      ocultar();
    }
  }

  for (const x of dialogo.querySelectorAll('[data-volver]')) x.addEventListener('click', pedirCierre);
  for (const x of dialogo.querySelectorAll('[data-contacto]'))
    x.addEventListener('click', (e) => {
      e.preventDefault();
      o.alContacto();
    });
  dialogo.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    e.preventDefault();
    pedirCierre();
  });
  // el gesto de volver del sistema llega como "cancel"
  dialogo.addEventListener('cancel', (e) => {
    e.preventDefault();
    pedirCierre();
  });
  dialogo.addEventListener('close', () => {
    if (activa && !dialogo.open) dialogo.showModal();
  });

  return {
    id: o.id,
    get activa() {
      return activa;
    },
    get avance() {
      return reducido.matches ? 0 : a;
    },
    get acercamiento() {
      return reducido.matches ? 0 : curva();
    },
    precargar,
    mostrar,
    ocultar,
    abrir(origen, estado) {
      desde = origen;
      if (location.hash !== hash) history.pushState({ ...estado, dentro: o.id }, '', hash);
      mostrar(true);
    },
    alFinal() {
      escena.alFinal();
      dialogo.querySelector<HTMLElement>('[data-foco-final]')?.focus({ preventScroll: true });
    },
    avanzar(dt) {
      if (!activa) return false;
      let sigue = false;
      // primero se llega y luego aparece lo de dentro; al salir, al revés
      if (meta === 0 && v > 0) {
        v = Math.max(0, v - dt / 0.26);
        escena.velo(v);
        sigue = true;
      } else if (a !== meta) {
        const dura = reducido.matches ? 0.28 : DURA;
        const quiere = (meta ? 1 : -1) / dura;
        const cambio = dt / GIRO / dura;
        va += Math.max(-cambio, Math.min(cambio, quiere - va));
        a = Math.max(0, Math.min(1, a + va * dt));
        if (a === meta) va = 0;
        sigue = true;
      } else if (meta === 1 && v < 1) {
        v = Math.min(1, v + dt / 0.45);
        escena.velo(v);
        sigue = true;
      }
      estado();
      if (meta === 0 && a === 0 && v === 0) {
        va = 0;
        terminar();
        return true; // un cuadro más: la tira, como estaba
      }
      return sigue;
    },
    encuadrar(marco, w, h, pos) {
      const quieta = reducido.matches;
      const e = quieta ? 1 : curva();
      colocarFoto(foto, marco, w, h, e, quieta ? 0 : o.indice - pos);
      foto.style.opacity = String(cargada ? (quieta ? 1 : tramo(e, 0.3, 0.8)) : 0);
    },
    cortar() {
      if (!activa) return;
      meta = a = v = va = 0;
      terminar();
    },
  };
}
