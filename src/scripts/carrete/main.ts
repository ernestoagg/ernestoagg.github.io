/** La tira de 70 mm: entradas, bucle (solo mientras algo cambia) y rótulo. */
import { crearApertura, type Apertura } from './apertura';
import {
  asiento,
  comprimir,
  Deslizamiento,
  EMPUJON,
  Gesto,
  goma,
  Muelle,
  Rastro,
  Rueda,
  sinGoma,
  SOBRE_GOLPE,
  type Toque,
  V_ASIENTA,
  V_GOLPE,
  W_REBOTE,
  W_RUEDA,
  W_SIGUE,
} from './movimiento';
import { crearNido } from './nido';
import { crearNuxxo } from './nuxxo';
import { crearTimegen } from './timegen';
import { crearAcm } from './acm';
import { crearInfraestudio } from './infraestudio';
import { crearContacto, prepararCopiar } from './contacto';
import { crearIntro, pasa, recordar, VISTA } from './intro';
import { ALTO_MM, ANCHO_MM, cargar, crearPelicula, PASO_MM, type Encuadre } from './pelicula';

const raiz = document.documentElement;
const $ = <T extends Element>(s: string): T => document.querySelector<T>(s)!;
const reducido = matchMedia('(prefers-reduced-motion: reduce)');
/** Rigidez del muelle (rad/s): al mando y durante la entrada. */
const W_MANDO = 10;
const W_ENTRADA = 5;

/** dónde estaba la tira al pulsar el otro idioma */
const HEREDADO = 'carrete:fotograma';
/** píxeles de rueda que recorren la portada entera, y con el dedo o el ratón, parte del lado menor */
const RUEDA = 700;
const DEDO = 0.6;

async function arrancar(): Promise<void> {
  const visor = $<HTMLElement>('#visor');
  const canvas = $<HTMLCanvasElement>('#visor canvas');
  const botones = [...visor.querySelectorAll<HTMLButtonElement>('[data-fotograma]')];
  const rotulo = { caja: $<HTMLElement>('.rotulo'), nombre: $<HTMLElement>('.rotulo .nombre'), linea: $<HTMLElement>('.rotulo .linea') };
  const anuncio = $<HTMLElement>('[data-anuncio]');
  const fin = botones.length - 1;
  const enlace = $<HTMLAnchorElement>('[data-ver]');
  const cabecera = $<HTMLElement>('.cab');

  // la portada se ve sin esperar a la película
  const intro = crearIntro(visor, reducido, botones[0]!);
  const pedida = intro.activa ? recordar(visor, reducido) : undefined;

  const fotos = await cargar(botones.map((b) => b.dataset['textura']!));
  const creada = crearPelicula(canvas, fotos);
  if (!creada) throw new Error('sin WebGL2');
  const pelicula = creada;

  const muelle = new Muelle();
  const rueda = new Rueda();
  const rastro = new Rastro();
  const gesto = new Gesto();
  const deslizamiento = new Deslizamiento();
  let marco: Encuadre = { mm: 1, cy: 0, hueco: 0 };
  let w = 0;
  let h = 0;
  let cuadro = 0;
  let antes = 0;
  /** segundos desde que se enciende la lámpara; Infinity = caliente */
  let calentando = Infinity;
  /** fundido con movimiento reducido */
  let fundido: { t: number; a: number } | undefined;
  let brillo = 1;
  let escrito = -1;
  let anunciado = 0;
  let finRueda = 0;
  /** lo que hará `finRueda` al vencer */
  let asentarRueda = (): void => {};
  /** un gesto horizontal lleva la película */
  let deslizando = false;
  let pausa = 0;
  let arrastre: { id: number; x: number; y: number; desde: number; movido: boolean } | undefined;
  let tragarClic = false;
  /** la mano sobre la portada */
  let tiron: { id: number; x: number; y: number; desde: number; movido: boolean } | undefined;
  /** el resto del gesto que pasó la portada, inercia incluida: no es de la tira */
  let resto: { t: number; pico: number } | undefined;
  /** se pidió «Contacto» con la portada puesta */
  let trasIntro = false;

  /* los fotogramas que se abren; cada uno trae su escena */
  const escenas = { nuxxo: crearNuxxo, acm: crearAcm, nido: crearNido, infraestudio: crearInfraestudio, timegen: crearTimegen, contacto: crearContacto };
  const aperturas = new Map<number, Apertura>();
  botones.forEach((b, i) => {
    const id = b.dataset['abre'] as keyof typeof escenas | undefined;
    if (!id) return;
    const dialogo = $<HTMLDialogElement>(`dialog[data-dentro="${id}"]`);
    aperturas.set(
      i,
      crearApertura({
        id,
        indice: i,
        dialogo,
        escena: escenas[id](dialogo),
        reducido,
        tira: [visor, cabecera],
        origen: enlace,
        alCambiar: () => {
          // también avisa al terminar de precargar, con la tira aún al mando
          if (abierta()) cortarRueda();
          despertar();
        },
        alCerrar: () => despertar(),
        alContacto: () => aContacto(),
      }),
    );
  });
  /** la que está abierta o abriéndose */
  const abierta = (): Apertura | undefined => [...aperturas.values()].find((x) => x.activa);
  const centrado = (i: number): boolean => Math.abs(muelle.x - i) < 0.1 && destino() === i;

  /* «Contacto» desde la tira: primero viaja al último fotograma y, al llegar, se abre ya arriba */
  let porContacto = false;
  const enFinal = (): boolean => (history.state as { final?: boolean } | null)?.final !== false;

  function abrirContacto(): void {
    porContacto = false;
    const c = aperturas.get(fin)!;
    c.abrir(botones[fin]!, { final: true });
    c.alFinal();
  }

  /** pone la tira en el fotograma i de golpe */
  function saltar(i: number): void {
    olvidarRueda();
    porContacto = false;
    fundido = undefined;
    brillo = 1;
    muelle.x = muelle.meta = i;
    muelle.parar();
    pintar();
  }

  function aContacto(): void {
    if (intro.activa) {
      olvidarRueda();
      trasIntro = true;
      intro.completar(true);
      despertar();
      return;
    }
    const c = aperturas.get(fin)!;
    const actual = abierta();
    if (actual === c) c.alFinal();
    else if (actual) {
      // desde un proyecto: su entrada del historial pasa a ser la de contacto, sin añadir otra
      const propia = (history.state as { dentro?: string } | null)?.dentro === actual.id;
      history.replaceState(propia ? { dentro: c.id, final: true } : null, '', `#${c.id}`);
      actual.cortar();
      saltar(fin);
      c.mostrar('contenido');
      c.alFinal();
    } else {
      porContacto = true;
      ir(fin);
      if (centrado(fin)) abrirContacto();
    }
  }

  /** la dirección manda: Atrás, Adelante y un #id escrito a mano */
  function seguirDireccion(): void {
    const destinada = [...aperturas].find(([, x]) => location.hash === `#${x.id}`);
    const actual = abierta();
    porContacto = false;
    trasIntro = false;
    if (destinada) {
      intro.cortar();
      despertar();
    }
    if (!destinada) {
      actual?.ocultar();
      return;
    }
    const [i, x] = destinada;
    if (x === actual) {
      x.mostrar(true);
      return;
    }
    actual?.cortar();
    if (!centrado(i)) saltar(i);
    x.mostrar(!actual);
    if (i === fin && enFinal()) x.alFinal();
  }
  // en el turno siguiente: al ir a un #id el navegador mueve el foco después de avisar
  window.addEventListener('popstate', () => setTimeout(seguirDireccion));

  const paso = (): number => PASO_MM * marco.mm;
  const limitar = (i: number): number => Math.max(0, Math.min(fin, i));

  function medir(): void {
    w = visor.clientWidth;
    h = visor.clientHeight;
    marco = pelicula.medir(w, h);
    visor.style.setProperty('--foto-w', `${ANCHO_MM * marco.mm}px`);
    visor.style.setProperty('--foto-h', `${ALTO_MM * marco.mm}px`);
    visor.style.setProperty('--texto', `${marco.cy + 35 * marco.mm + marco.hueco}px`);
    pintar();
  }

  function pintar(): void {
    const t = Math.min(1, calentando / 0.9);
    const encendido = t * t * (3 - 2 * t);
    // entre fotogramas la lámpara cae un poco: función de la posición, sin parpadeo
    const lejos = Math.min(0.5, Math.abs(muelle.x - Math.round(muelle.x))) * 2;
    const lampara = (1 - 0.2 * lejos * lejos * (3 - 2 * lejos)) * encendido * brillo;
    // al correr, el brillo y las rayas se notan más; quieta, la copia queda limpia
    const mov = Math.min(1, Math.abs(muelle.v) / 1.4);
    const dentro = abierta();
    // desde cualquier escena se puede saltar a contacto: que su foto ya esté
    if (dentro) aperturas.get(fin)?.precargar();
    pelicula.pintar({ pos: muelle.x, lampara, calor: (1 - t) * (1 - t), mov, apertura: dentro?.acercamiento ?? intro.acercamiento });
    dentro?.encuadrar(marco, w, h, muelle.x);
    intro.encuadrar(marco, w, h);
    // el rótulo y la cabecera se apagan nada más empezar a entrar
    const fuera = 1 - Math.min(1, (dentro?.avance ?? 0) / 0.18);
    cabecera.style.opacity = fuera < 1 ? String(fuera) : '';

    botones.forEach((b, i) => {
      const x = w / 2 + (i - muelle.x) * paso() - (ANCHO_MM * marco.mm) / 2;
      b.style.transform = `translate(${x}px, ${marco.cy - (ALTO_MM * marco.mm) / 2}px)`;
    });

    const i = limitar(Math.round(muelle.x));
    if (i !== escrito) {
      escrito = i;
      rotulo.nombre.textContent = botones[i]!.dataset['nombre']!;
      rotulo.linea.textContent = botones[i]!.dataset['linea']!;
      botones.forEach((b, n) => (n === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')));
      const abre = aperturas.get(i);
      enlace.hidden = !abre;
      enlace.textContent = botones[i]!.dataset['textoVer'] ?? enlace.dataset['texto']!;
      if (abre) {
        enlace.href = `#${abre.id}`;
        abre.precargar();
      }
    }
    const d = Math.abs(muelle.x - i);
    const o = Math.max(0, Math.min(1, (0.44 - d) / 0.3));
    rotulo.caja.style.opacity = enlace.style.opacity = String(o * encendido * brillo * fuera * intro.rotulo);
  }

  function anunciar(): void {
    const i = limitar(Math.round(muelle.x));
    if (i === anunciado) return;
    anunciado = i;
    const { nombre, linea } = botones[i]!.dataset;
    anuncio.textContent = linea ? `${nombre}. ${linea}` : nombre!;
  }

  function bucle(ahora: number): void {
    cuadro = 0;
    const dt = Math.min(0.05, Math.max(0, (ahora - antes) / 1000));
    antes = ahora;
    let sigue = false;

    if (calentando < 0.9) {
      calentando += dt;
      sigue = true;
    }
    if (fundido) {
      fundido.t += dt;
      // 130 ms a negro, salto, 180 ms de vuelta
      if (fundido.t >= 0.13 && muelle.x !== fundido.a) {
        muelle.meta = fundido.a;
        muelle.parar();
      }
      brillo = fundido.t < 0.13 ? 1 - fundido.t / 0.13 : Math.min(1, (fundido.t - 0.13) / 0.18);
      if (fundido.t >= 0.31) fundido = undefined;
      else sigue = true;
    } else if (!arrastre?.movido && !muelle.quieto) {
      muelle.avanzar(dt);
      if (muelle.quieto) {
        muelle.parar();
        muelle.w = W_MANDO;
      } else sigue = true;
    }

    if (intro.avanzar(dt)) sigue = true;
    if (trasIntro && !intro.activa) {
      trasIntro = false;
      aContacto();
    }
    if (porContacto && centrado(fin)) abrirContacto();
    if (abierta()?.avanzar(dt)) sigue = true;

    pintar();
    if (sigue) pedir();
    else if (!arrastre && !finRueda) anunciar();
  }

  function pedir(): void {
    if (cuadro || document.hidden) return;
    cuadro = requestAnimationFrame(bucle);
  }

  function despertar(): void {
    if (!cuadro) antes = performance.now();
    pedir();
  }

  /** Lleva al fotograma i: con muelle o, con movimiento reducido, por fundido. */
  function ir(i: number, v?: number, rigidez = W_MANDO): void {
    olvidarRueda();
    const a = limitar(i);
    if (a !== fin) porContacto = false;
    muelle.w = rigidez;
    if (reducido.matches) {
      if (a === (fundido?.a ?? muelle.x)) return;
      fundido = { t: fundido ? Math.max(0, 0.13 * (1 - brillo)) : 0, a };
      muelle.meta = a;
    } else muelle.soltar(a, v);
    despertar();
  }

  const destino = (): number => Math.round(fundido?.a ?? muelle.meta);

  /* rueda y trackpad */
  function armar(ms: number, asentar: () => void): void {
    clearTimeout(finRueda);
    asentarRueda = asentar;
    finRueda = window.setTimeout(() => {
      finRueda = 0;
      asentar();
      despertar();
    }, ms);
  }

  /** otra entrada toma el mando: nada pendiente, y el resto del gesto horizontal no cuenta */
  function olvidarRueda(): void {
    clearTimeout(finRueda);
    finRueda = 0;
    if (!deslizando) return;
    deslizando = false;
    gesto.dejar();
  }

  /** asienta ya lo que estuviera a medias (se abre un proyecto, se va el foco) */
  function cortarRueda(): void {
    if (!finRueda) return;
    const asentar = asentarRueda;
    olvidarRueda();
    asentar();
    despertar();
  }

  const extremo = (s: number): number => (s > 0 ? fin : 0);

  /** la tira ya no da más de sí: un respingo y vuelta */
  function empujon(s: number): void {
    // mientras dura uno no entra otro
    if (reducido.matches || Math.abs(muelle.x - extremo(s)) > 0.02 || Math.abs(muelle.v) > 0.15) return;
    muelle.golpear(extremo(s), s * EMPUJON);
    despertar();
  }

  /** deja la película en un fotograma, con la velocidad que lleve */
  function asentar(): void {
    const { x, v } = muelle;
    const borde = limitar(x);
    // estirada más allá de un extremo: vuelve sin irse más lejos
    if (x !== borde) return ir(borde, Math.max(-1, Math.min(1, v)), W_REBOTE);
    const i = deslizamiento.destino(x, v, fin);
    ir(i, v, asiento(i - x, v));
  }

  /** el gesto ya está resuelto: lo que quede de su inercia no cuenta */
  function tragar(): void {
    olvidarRueda();
    gesto.dejar();
  }

  /** la mano mueve un objetivo y la película lo sigue */
  function deslizar({ dx, t }: Toque): void {
    if (!deslizando) {
      deslizando = true;
      porContacto = false;
      // si ya iba de camino, el objetivo empieza por delante y no la frena
      const delante = muelle.x + (2 * muelle.v) / W_SIGUE;
      const desde = Math.max(Math.min(muelle.x, muelle.meta), Math.min(Math.max(muelle.x, muelle.meta), delante));
      deslizamiento.empezar(sinGoma(desde, fin), destino(), t);
    }
    deslizamiento.mover(dx / paso(), t, fin);
    // respaldo: los eventos se cortan sin llegar a frenar
    armar(130, () => {
      deslizando = false;
      asentar();
    });
    const { meta, sentido: s, rapidez } = deslizamiento;
    const borde = extremo(s);
    const fuera = (meta - borde) * s > 0;
    const golpe = fuera && rapidez >= V_GOLPE;
    if (golpe && (muelle.v * s >= V_GOLPE || (muelle.x - borde) * s >= SOBRE_GOLPE)) {
      tragar();
      muelle.golpear(borde, muelle.v);
    } else if (!golpe && deslizamiento.inercia(t) && (fuera || rapidez < V_ASIENTA)) {
      tragar();
      asentar();
      // con impulso se va entera contra el extremo; con la mano, goma
    } else muelle.seguir(golpe ? meta : goma(meta, fin), W_SIGUE);
    despertar();
  }

  /** un fotograma por gesto: rueda de ratón, trackpad vertical y movimiento reducido */
  function rodar(delta: number, t: number): void {
    const meta = rueda.mover(delta, t, finRueda ? muelle.meta : muelle.x, paso(), fin);
    armar(140, () => ir(rueda.asentar(meta, fin), undefined, W_RUEDA));
    if (reducido.matches) return;
    const s = Math.sign(delta);
    if (rueda.nuevo && rueda.desde === extremo(s)) empujon(s);
    if (meta !== muelle.meta) muelle.seguir(meta, W_RUEDA);
    despertar();
  }

  visor.addEventListener(
    'wheel',
    (e) => {
      if (e.ctrlKey) return; // zoom del navegador
      // también en horizontal: que no sea Atrás o Adelante
      e.preventDefault();
      if (arrastre || tiron || abierta()) return;
      const unidad = e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? h : 1;
      const rd = e as WheelEvent & { wheelDeltaX?: number; wheelDeltaY?: number };
      let muesca = false;
      const leer = (delta: number, bruto = 0): number => {
        if (!bruto || bruto % 120 !== 0) return delta;
        // el trackpad da siempre -3 × delta; una muesca de ratón, no
        if (bruto !== -3 * delta) muesca = true;
        // en macOS una muesca puede traer solo 4 px
        return Math.abs(delta) < 40 ? Math.sign(delta) * 100 : delta;
      };
      const dx = leer(e.deltaX * unidad, rd.wheelDeltaX);
      const dy = leer(e.deltaY * unidad, rd.wheelDeltaY);
      const toca = { dx, dy, t: e.timeStamp, muesca: muesca && !deslizando };
      if (resto) {
        const f = Math.max(Math.abs(dx), Math.abs(dy));
        // mientras no afloje sigue siendo el mismo empujón; luego ya lo distingue `Gesto`
        if (!muesca && e.timeStamp - resto.t < 160 && f > resto.pico * 0.6) {
          resto = { t: e.timeStamp, pico: Math.max(resto.pico, f) };
          gesto.leer(toca);
          gesto.dejar();
          return;
        }
        resto = undefined;
      }
      if (intro.activa) {
        for (const toque of gesto.leer(toca)) {
          const d = gesto.eje === 'x' ? toque.dx : toque.dy;
          if (!d) continue;
          if (reducido.matches || (toque.muesca && d > 0)) {
            olvidarRueda();
            intro.completar();
          } else if (toque.muesca) {
            olvidarRueda();
            intro.retroceder();
          } else if (intro.empujar(d / RUEDA, toque.t)) olvidarRueda();
          else {
            const t = toque.t;
            armar(120, () => {
              if (intro.soltar(t)) gesto.dejar();
            });
            despertar();
            continue;
          }
          if (intro.meta === 1) {
            resto = { t: toque.t, pico: Math.max(Math.abs(dx), Math.abs(dy)) };
            gesto.dejar();
          }
          despertar();
          break;
        }
        return;
      }
      for (const toque of gesto.leer(toca)) {
        const horizontal = gesto.eje === 'x';
        if (horizontal && !toque.muesca && !reducido.matches) deslizar(toque);
        else {
          const delta = horizontal ? toque.dx : toque.dy;
          if (delta) rodar(delta, toque.t);
        }
      }
    },
    { passive: false },
  );
  window.addEventListener('blur', cortarRueda);

  /* arrastre con ratón y dedo */
  visor.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    tragarClic = false;
    porContacto = false;
    olvidarRueda();
    if (intro.activa) {
      trasIntro = false;
      tiron = { id: e.pointerId, x: e.clientX, y: e.clientY, desde: intro.meta, movido: false };
      return;
    }
    arrastre = { id: e.pointerId, x: e.clientX, y: e.clientY, desde: sinGoma(muelle.x, fin), movido: false };
    rastro.vaciar();
    rastro.anotar(muelle.x, e.timeStamp);
    // tocar la película la detiene donde está
    if (!muelle.quieto && !fundido) {
      muelle.meta = muelle.x;
      muelle.parar();
    }
  });

  /** con el dedo, hacia arriba o hacia la izquierda; con ratón, a la izquierda */
  function tirar(e: PointerEvent): void {
    if (!tiron || e.pointerId !== tiron.id) return;
    const dx = e.clientX - tiron.x;
    const dy = e.clientY - tiron.y;
    if (!tiron.movido) {
      if (Math.hypot(dx, dy) < 6) return;
      tiron.movido = true;
      visor.setPointerCapture(e.pointerId);
      visor.classList.add('arrastrando');
    }
    if (reducido.matches) intro.completar();
    else {
      const d = e.pointerType !== 'mouse' && Math.abs(dy) > Math.abs(dx) ? -dy : -dx;
      const q = Math.max(0, Math.min(1, tiron.desde + d / (DEDO * Math.min(w, h))));
      intro.empujar(q - intro.meta, e.timeStamp);
    }
    despertar();
  }

  visor.addEventListener('pointermove', (e) => {
    tirar(e);
    if (!arrastre || e.pointerId !== arrastre.id) return;
    const dx = e.clientX - arrastre.x;
    if (!arrastre.movido) {
      if (Math.hypot(dx, e.clientY - arrastre.y) < 6) return;
      arrastre.movido = true;
      arrastre.x = e.clientX;
      visor.setPointerCapture(e.pointerId);
      visor.classList.add('arrastrando');
      return;
    }
    // en los extremos la película se resiste
    const x = goma(arrastre.desde - dx / paso(), fin);
    rastro.anotar(x, e.timeStamp);
    if (reducido.matches) return;
    muelle.x = muelle.meta = x;
    muelle.v = rastro.velocidad(e.timeStamp);
    despertar();
    // si el dedo se queda quieto, la copia vuelve a verse limpia
    clearTimeout(pausa);
    pausa = window.setTimeout(() => {
      if (!arrastre) return;
      muelle.v = 0;
      despertar();
    }, 90);
  });

  function soltar(e: PointerEvent): void {
    if (tiron && e.pointerId === tiron.id) {
      const { movido } = tiron;
      tiron = undefined;
      tragarClic = movido;
      visor.classList.remove('arrastrando');
      // un toque o un clic la pasan entera
      if (movido) intro.soltar(e.timeStamp);
      else if (e.type === 'pointerup') intro.completar();
      despertar();
      return;
    }
    if (!arrastre || e.pointerId !== arrastre.id) return;
    const { movido, desde, x } = arrastre;
    arrastre = undefined;
    visor.classList.remove('arrastrando');
    if (!movido) {
      ir(Math.round(muelle.x));
      return;
    }
    tragarClic = true;
    if (reducido.matches) {
      const d = e.clientX - x;
      if (Math.abs(d) > 30) ir(Math.round(desde) - Math.sign(d));
      return;
    }
    lanzar(e.type === 'pointercancel' ? 0 : comprimir(rastro.velocidad(e.timeStamp)));
  }

  /** el dedo suelta la película a `v` */
  function lanzar(v: number): void {
    const { x } = muelle;
    const borde = limitar(x);
    if (x !== borde) return ir(borde, Math.max(-1, Math.min(1, v)), W_REBOTE);
    // casi parada, al más cercano; lanzada, nunca hacia atrás
    const quieta = Math.abs(v) < 0.4;
    const va = Math.round(x + (quieta ? 0 : v * 0.18));
    const i = quieta ? va : v > 0 ? Math.max(va, Math.ceil(x - 0.001)) : Math.min(va, Math.floor(x + 0.001));
    const s = Math.sign(v);
    if (Math.abs(v) >= V_GOLPE && (x + v * 0.18 - extremo(s)) * s > 0) {
      porContacto = false;
      muelle.golpear(extremo(s), v);
      despertar();
    } else ir(i, v, asiento(limitar(i) - x, v));
  }
  window.addEventListener('pointerup', soltar);
  window.addEventListener('pointercancel', soltar);

  // con ratón y dedo ya la pasó `soltar`; esto es para el teclado
  $<HTMLButtonElement>('.intro-pista').addEventListener('click', (e) => {
    if (tragarClic && e.detail) return;
    intro.completar();
    despertar();
  });

  botones.forEach((b, i) => {
    b.addEventListener('click', (e) => {
      if (tragarClic && e.detail) return;
      // el fotograma 0, ya centrado, vuelve a la portada
      if (i === 0 && centrado(0)) {
        olvidarRueda();
        intro.volver();
        despertar();
        return;
      }
      const abre = aperturas.get(i);
      if (abre && centrado(i)) abre.abrir(b, { final: false });
      else ir(i);
    });
    b.addEventListener('focus', () => {
      if (b.matches(':focus-visible')) ir(i);
    });
  });
  // el navegador no debe desplazar el visor para enseñar un botón enfocado
  visor.addEventListener('scroll', () => visor.scrollTo(0, 0));

  window.addEventListener('keydown', (e) => {
    if (intro.activa) {
      if (abierta() || !pasa(e, reducido.matches)) return;
      e.preventDefault();
      olvidarRueda();
      intro.completar();
      despertar();
      return;
    }
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || abierta()) return;
    // Intro sin nada enfocado abre lo que está bajo la lámpara
    if (e.key === 'Enter' && document.activeElement === document.body) {
      const abre = aperturas.get(destino());
      if (abre && centrado(destino())) abre.abrir(enlace, { final: false });
      return;
    }
    const i =
      e.key === 'ArrowRight' || e.key === 'ArrowDown'
        ? destino() + 1
        : e.key === 'ArrowLeft' || e.key === 'ArrowUp'
          ? destino() - 1
          : e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? fin
              : undefined;
    if (i === undefined) return;
    e.preventDefault();
    // ya en el extremo: un respingo por pulsación, que mantener la tecla no acumula
    if (i < 0 || i > fin || ((e.key === 'Home' || e.key === 'End') && i === destino())) {
      if (!e.repeat) empujon(i <= 0 ? -1 : 1);
    } else ir(i);
    // si el foco está en la tira, acompaña a la película
    if (document.activeElement?.hasAttribute('data-fotograma')) botones[limitar(i)]!.focus({ preventScroll: true });
  });

  enlace.addEventListener('click', (e) => {
    e.preventDefault();
    aperturas.get(limitar(Math.round(muelle.x)))?.abrir(enlace, { final: false });
  });

  $<HTMLAnchorElement>('.cab [data-contacto]').addEventListener('click', (e) => {
    e.preventDefault();
    aContacto();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      cortarRueda();
      cancelAnimationFrame(cuadro);
      cuadro = 0;
    } else {
      despertar();
    }
  });
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    cancelAnimationFrame(cuadro);
    cuadro = 0;
    abierta()?.cortar();
    intro.cortar();
    raiz.classList.remove('js'); // mientras tanto, las fotos en fila
  });
  canvas.addEventListener('webglcontextrestored', () => {
    if (!pelicula.montar()) return;
    raiz.classList.add('js');
    medir();
    despertar();
  });
  new ResizeObserver(() => {
    if (visor.clientWidth) medir();
  }).observe(visor);
  matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`).addEventListener('change', medir);

  /* al cambiar de idioma se sigue donde se estaba: el #id de la dirección y el fotograma de la tira */
  const idioma = $<HTMLAnchorElement>('.cab [data-idioma]');
  idioma.addEventListener('click', () => {
    idioma.hash = location.hash;
    try {
      // en la portada, el otro idioma empieza también por ella
      if (intro.activa && intro.meta < 1) sessionStorage.removeItem(VISTA);
      else sessionStorage.setItem(HEREDADO, String(destino()));
    } catch {
      // sin almacenamiento se llega al título, como siempre
    }
  });
  let heredado: string | null = null;
  try {
    heredado = sessionStorage.getItem(HEREDADO);
    sessionStorage.removeItem(HEREDADO);
  } catch {
    // ídem
  }

  /* entrada: la portada o, ya vista, negro, la lámpara se calienta y la película llega al título.
     Con #nuxxo en la dirección se entra directamente, sin animación. */
  const directa = [...aperturas].find(([, x]) => location.hash === `#${x.id}`);
  if (directa) muelle.x = muelle.meta = directa[0];
  else if (heredado) muelle.x = muelle.meta = limitar(Number(heredado));
  else if (!intro.activa && !reducido.matches) {
    calentando = 0;
    muelle.x = -1.7;
    muelle.w = W_ENTRADA;
  }
  if (directa || heredado) intro.cortar();
  medir();
  if (pedida?.()) intro.completar();
  if (directa) {
    directa[1].mostrar(false);
    if (directa[0] === fin && enFinal()) directa[1].alFinal();
    pintar();
  }
  despertar();
}

// sirve también en la versión quieta, sin WebGL
prepararCopiar();

arrancar().catch((error: unknown) => {
  raiz.classList.remove('js');
  console.warn('Carrete sin película:', error);
});
