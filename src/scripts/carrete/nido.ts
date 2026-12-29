/** Dentro de Nido: la web en un portátil y luego en el teléfono; en vertical, todo en el teléfono. */
import type { Escena } from './apertura';
import { crearRecorrido, medirTelefono, mezcla, paso, poner } from './escena';

/** el portátil en puntos: base incluida */
const ANCHO = 1644;
const ALTO = 1028;
/* la foto de la tarjeta elegida y la grande de la galería, en puntos de la web */
const TARJETA = [20, 146, 332, 249] as const;
const GRANDE = [100, 129, 821.33, 488] as const;
/* el mapa: cuánto se ve Cuba entera respecto al encuadre final, y su esquina en puntos de este */
const PX_GRADO = 704 / 1.32;
const merc = (lat: number): number => (Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) * 180) / Math.PI;
const LEJOS = 1.32 / 11.4;
const LEJOS_X = (-85.2 + 82.82) * PX_GRADO;
const LEJOS_Y = (merc(23.6) - merc(27.8)) * PX_GRADO;

/** el puntero sobre la web de 1440 x 900: [scroll, x, y] o [scroll, lo que señala] */
type Parada = readonly [number, number, number] | readonly [number, string];
const RUTA: readonly Parada[] = [
  [0.75, 1010, 540],
  [0.92, 560, 775],
  [1.27, 560, 775],
  [1.37, 430, 604],
  [1.43, 430, 604],
  [1.52, 1105, 776],
  [1.74, 1105, 776],
  [1.98, 640, 470],
  [2.2, 700, 430],
  [2.4, 'campo'],
  [2.6, 'campo'],
  [2.67, 'sug-vedado'],
  [3.4, 'sug-vedado'],
  [3.48, 'campo'],
  [3.56, 'campo'],
  [3.62, 'sug-miramar'],
  [4.08, 'sug-miramar'],
  [4.22, 'filtros'],
  [4.32, 'filtros'],
  [4.46, 'tres'],
  [4.54, 'tres'],
  [4.64, 'respaldo'],
  [4.72, 'respaldo'],
  [4.82, 'cisterna'],
  [4.9, 'cisterna'],
  [5.0, 'aplicar'],
  [5.16, 'aplicar'],
  [5.46, 190, 300],
  [6, 190, 300],
];

/**
 * Cuándo pasa cada cosa al elegir barrios y filtrar, en pantallas de scroll: en la web y en el teléfono.
 * `chips`, cuando entra cada barrio; `marcas`, los tres filtros; `sobran`, cuando se aplican.
 */
const WEB = {
  chips: [2.73, 3.69],
  z1: [2.74, 3.04],
  d1: [2.94, 3.3],
  r1: [3.24, 3.36],
  z2: [3.7, 3.9],
  d2: [3.8, 4.04],
  r2: [4.0, 4.1],
  panel: [4.3, 4.42, 5.08, 5.18],
  marcas: [4.52, 4.7, 4.88],
  aplicar: 5.06,
  sobran: 5.1,
  elegido: [5.46, 5.52],
} as const;
type Tiempos = {
  chips: readonly number[];
  z1: readonly number[];
  d1: readonly number[];
  r1: readonly number[];
  z2: readonly number[];
  d2: readonly number[];
  r2: readonly number[];
  panel: readonly number[];
  marcas: readonly number[];
  aplicar: number;
  sobran: number;
  elegido: readonly number[];
};
const MOVIL: Tiempos = {
  chips: [2.86, 3.68],
  z1: [2.88, 3.18],
  d1: [3.08, 3.38],
  r1: [3.32, 3.42],
  z2: [3.7, 3.9],
  d2: [4.02, 4.2],
  r2: [4.16, 4.26],
  panel: [4.38, 4.54, 5.2, 5.34],
  marcas: [4.66, 4.82, 4.98],
  aplicar: 5.16,
  sobran: 5.24,
  elegido: [5.62, 5.68],
};
/** los toques: cuándo y sobre qué (su `data-toque`) */
const TOQUES_WEB = [
  ['campo', 2.42],
  ['sug-vedado', 2.67],
  ['sug-miramar', 3.63],
  ['filtros', 4.24],
  ['tres', 4.47],
  ['respaldo', 4.65],
  ['cisterna', 4.83],
  ['aplicar', 5.0],
  ['tarjeta', 5.54],
] as const;
const TOQUES_MOVIL = [
  ['campo', 2.4],
  ['sug-vedado', 2.77],
  ['sug-miramar', 3.6],
  ['fuera', 3.93],
  ['filtros', 4.31],
  ['tres', 4.61],
  ['respaldo', 4.77],
  ['cisterna', 4.93],
  ['aplicar', 5.1],
  ['globo', 5.54],
  ['mini', 5.9],
  ['volver', 6.6],
] as const;
/** el hueco que ocupa cada tarjeta de la web (o ninguno): La Habana, Vedado, los dos barrios y ya filtrados */
const HUECOS = [
  [0, 1, 2, 3, 4],
  [0, -1, -1, -1, 1],
  [0, 1, -1, 2, 3],
  [0, -1, -1, 1, -1],
] as const;
/** desde aquí la lista del teléfono ya sale filtrada: la tapa el mapa */
const FILTRADA = 5.65;
/** píxeles por grado del plano de La Habana */
const K0 = 704 / 1.32;

const lineal = (s: number, a: number, b: number): number => Math.max(0, Math.min(1, (s - a) / (b - a)));
const pulso = (s: number, a: number): number => paso(s, a, a + 0.04) * (1 - paso(s, a + 0.09, a + 0.14));

export function crearNido(dialogo: HTMLDialogElement): Escena {
  /* lo que se teclea en el buscador, en el idioma de la página */
  const BUSQUEDA = dialogo.dataset['busqueda']!;
  const todos = (s: string): HTMLElement[] => [...dialogo.querySelectorAll<HTMLElement>(s)];
  const $ = <T extends Element = HTMLElement>(s: string): T => dialogo.querySelector<T & Element>(s) as T;
  const nitida = $('.dentro-nitida');
  const luz = $('.dentro-luz');
  const portatil = $('.nd-portatil');
  const port = $('.port');
  const telefono = $('.nd-telefono');
  const movil = $('.movil');
  const web = {
    portada: $('[data-w="portada"]'),
    lista: $('[data-w="lista"]'),
    ficha: $('[data-w="ficha"]'),
  };
  const app = {
    portada: $('[data-m="portada"]'),
    lista: $('[data-m="lista"]'),
    mapa: $('[data-m="mapa"]'),
    ficha: $('[data-m="ficha"]'),
  };
  const rollo = $('.nm-rollo');
  const puntero = $<SVGSVGElement>('.nd-puntero');
  const marca = $('.nd-marca');
  const miniFicha = $('.nm-ficha-mini');
  /* cada aparato lleva su buscador y su mapa */
  const buscadores = [web.portada, app.portada].map((r) => ({
    texto: r.querySelector<HTMLElement>('[data-escrito]')!,
    hueco: r.querySelector<HTMLElement>('.nd-hueco')!,
    cursor: r.querySelector<HTMLElement>('.nd-cursor')!,
    lista: r.querySelector<HTMLElement>('.nd-sugerencias')!,
    sobre: r.querySelector<HTMLElement>('.nd-sobre')!,
    toque: r.querySelector<HTMLElement>('[data-toque="buscar"]')!,
    elige: r.querySelector<HTMLElement>('[data-toque="sugerencia"]')!,
  }));
  const datos = JSON.parse(dialogo.dataset['mapa']!) as { oeste: number; norte: number; porGrado: number; vedado: number[]; miramar: number[] };
  const lugar = (el: HTMLElement) => ({ el, x: parseFloat(el.style.left), y: parseFloat(el.style.top) });
  const planos = [web.lista, app.mapa].map((r, n) => ({
    movil: n === 1,
    plano: r.querySelector<HTMLElement>('.nd-plano')!,
    barrios: r.querySelector<HTMLElement>('.nd-barrios')!,
    contornos: r.querySelector<SVGGElement>('[data-plano]')!,
    lineas: (['vedado', 'miramar'] as const).map((b) => ({
      linea: r.querySelector<SVGPathElement>(`[data-linea="${b}"]`)!,
      relleno: r.querySelector<SVGPathElement>(`[data-relleno="${b}"]`)!,
    })),
    nombres: [...r.querySelectorAll<HTMLElement>('.nd-barrio')].map(lugar),
    atribuye: [...r.querySelectorAll<HTMLElement>('[data-atrib]')],
    lejos: r.querySelector<HTMLElement>('[data-capa="cuba"]')!,
    cerca: r.querySelector<HTMLElement>('[data-capa="habana"]')!,
    rotulos: [...r.querySelectorAll<HTMLElement>('.nd-lugar.cerca')].map(lugar),
    pines: [...r.querySelectorAll<HTMLElement>('[data-pin]')].map(lugar),
    elegido: r.querySelector<HTMLElement>('.nd-elegido')!,
  }));
  /* las dos cabeceras de la web y los bloques de carga */
  const cabNav = todos('.nd-web [data-cab="nav"]');
  const cabLista = $('.nd-web [data-cab="lista"]');
  const raya = $('.nd-raya');
  const contenidos = todos('.nd-contenido');
  const huecos = todos('.nd-esq');
  const huecoMapa = $('.nd-esq-mapa');
  const huecosFicha = todos('.nd-hueso');
  const grande = $('.nd-grande img');
  const vuela = $('.nd-vuela');
  const vuelaFoto = $('.nd-vuela img');
  const toqueMapa = $('[data-toque="mapa"]');
  /* barrios y filtros */
  const enWeb = $('.nd-web');
  const casas = todos('.nd-casa');
  const cuantas = [...$('.nd-cuantas').children] as HTMLElement[];
  const campo = $('.nd-web [data-punto="campo"]');
  const teclea = $('[data-teclea]');
  const tecleado = $('[data-tecleado]');
  const nombres = ['vedado', 'miramar'].map((b) => $(`[data-etiqueta="${b}"]`).firstChild!.textContent!.trim());
  const sugeridos = ['vedado', 'miramar'].map((b) => $(`[data-sug="${b}"]`));
  const botonFiltros = $('.nd-web [data-filtros]');
  const limpiar = $('[data-limpiar]');
  const panel = $('.nd-panel');
  const hoja = $('.nm-hoja');
  const velo4 = $('[data-velo]');
  const filtrarMovil = $('.nm-filtrar');
  const lista = app.lista;
  const cuantasMovil = [...$('.nm-cuantas').children] as HTMLElement[];
  const zonaEtiquetas = (r: HTMLElement) => ({
    antes: r.querySelector<HTMLElement>('[data-antes]')!,
    fichas: [...r.querySelectorAll<HTMLElement>('[data-etiqueta]')],
    pin: r.querySelector<HTMLElement>('.nd-donde-pin')!,
  });
  const cabCampo = zonaEtiquetas(campo);
  /* el buscador del mapa en el teléfono y su desplegable */
  const donde = app.mapa.querySelector<HTMLElement>('.nm-donde')!;
  const resumen = donde.querySelector<HTMLElement>('[data-resumen]')!;
  const resumenLista = lista.querySelector<HTMLElement>('[data-resumen]')!;
  const teclaMovil = donde.querySelector<HTMLElement>('[data-teclea]')!;
  const tecladoMovil = donde.querySelector<HTMLElement>('[data-tecleado]')!;
  const huecoMovil = donde.querySelector<HTMLElement>('[data-hueco]')!;
  const lugares = $('.nm-lugares');
  const chipsMovil = ['habana', 'vedado', 'miramar'].map((n) => lugares.querySelector<HTMLElement>(`[data-chip="${n}"]`)!);
  const sugMovil = ['vedado', 'miramar'].map((n) => lugares.querySelector<HTMLElement>(`[data-sug="${n}"]`)!);
  const habana = resumen.textContent!.trim();
  const dosBarrios = dialogo.dataset['dos']!;
  const marcas = (r: HTMLElement) => ['cualquiera', 'tres', 'respaldo', 'cisterna'].map((m) => r.querySelector<HTMLElement>(`[data-marca="${m}"]`)!);
  const marcasWeb = marcas(panel);
  const marcasMovil = marcas(hoja);
  const losToques = <T extends string>(raiz: HTMLElement, cuando: ReadonlyArray<readonly [T, number]>) =>
    cuando.map(([n, a]) => ({ el: raiz.querySelector<HTMLElement>(`[data-toque="${n}"]`)!, a }));
  const toques = losToques(enWeb, TOQUES_WEB);
  const toquesMovil = losToques(telefono, TOQUES_MOVIL);
  const senala = new Map<string, HTMLElement>([
    ['campo', campo],
    ['sug-vedado', sugeridos[0]!],
    ['sug-miramar', sugeridos[1]!],
    ['filtros', botonFiltros],
    ['tres', marcasWeb[1]!],
    ['respaldo', marcasWeb[2]!],
    ['cisterna', marcasWeb[3]!],
    ['aplicar', $('.nd-web [data-toque="aplicar"]')],
  ]);

  let vw = 1;
  let vh = 1;
  let estrecho = false;
  let escritas = -1;

  function escribir(s: number): void {
    const n = Math.round(lineal(s, 0.95, 1.3) * BUSQUEDA.length);
    const lista = paso(s, 1.02, 1.08) * (1 - paso(s, 1.42, 1.47));
    for (const b of buscadores) {
      if (n !== escritas) {
        b.texto.textContent = BUSQUEDA.slice(0, n);
        b.hueco.style.opacity = n ? '0' : '1';
      }
      b.cursor.style.opacity = s > 0.9 && s < 1.46 ? '1' : '0';
      poner(b.lista, n >= 3 ? lista : 0);
      b.sobre.style.opacity = paso(s, 1.36, 1.39).toFixed(3);
      b.elige.style.opacity = pulso(s, 1.34).toFixed(3);
      b.toque.style.opacity = pulso(s, 1.5).toFixed(3);
    }
    escritas = n;
  }

  /**
   * La cámara del acercamiento, sobre el plano de La Habana (pantalla = a · plano + b): primero a Vedado y
   * después se abre a Vedado y Miramar. Avanza en escala geométrica, con un punto fijo entre encuadres.
   */
  function camara(z1: number, z2: number, movil: boolean): [number, number, number] {
    const [fx, fy, w, h] = movil ? [275, 370, 402, 600] : [352, 397, 704, 794];
    const encuadre = (caja: number[], f: number): [number, number, number] => {
      const [o, sur, e, norte] = caja as [number, number, number, number];
      const a = Math.min((w * f) / (e - o), (h * 0.55) / (merc(norte) - merc(sur))) / K0;
      const x = ((o + e) / 2 + 82.82) * K0;
      const y = (merc(23.6) - (merc(norte) + merc(sur)) / 2) * K0;
      return [a, fx - a * x, fy - a * y];
    };
    const v = datos.vedado;
    const m = datos.miramar;
    const [a1, x1, y1] = encuadre(v, movil ? 0.8 : 0.64);
    if (!z2) {
      const a = a1 ** z1;
      const t = (a - 1) / (a1 - 1);
      return [a, x1 * t, y1 * t];
    }
    const [a2, x2, y2] = encuadre([Math.min(v[0]!, m[0]!), Math.min(v[1]!, m[1]!), Math.max(v[2]!, m[2]!), Math.max(v[3]!, m[3]!)], movil ? 0.86 : 0.8);
    const a = a1 * (a2 / a1) ** z2;
    const t = (a - a1) / (a2 - a1);
    return [a, x1 + (x2 - x1) * t, y1 + (y2 - y1) * t];
  }

  /** de Cuba entera a La Habana y, una vez allí, los rótulos y los precios; `d` es cuándo empieza */
  function mapa(s: number, d: number, quieto: boolean): void {
    const t = quieto ? 1 : paso(s, d, d + 0.32);
    // la cámara avanza en escala geométrica, con un punto fijo entre los dos encuadres
    const c = LEJOS ** (1 - t);
    const fx = (-LEJOS * LEJOS_X) / (1 - LEJOS);
    const fy = (-LEJOS * LEJOS_Y) / (1 - LEJOS);
    const lejos = `translate(${c * (LEJOS_X - fx) + fx}px, ${c * (LEJOS_Y - fy) + fy}px) scale(${c / LEJOS})`;
    for (const p of planos) {
      const T: Tiempos = p.movil ? MOVIL : WEB;
      const tramo = (r: readonly number[]): number => paso(s, r[0]!, r[1]!);
      const u1 = tramo(T.z1);
      const u2 = tramo(T.z2);
      // con movimiento reducido no hay viaje: se apaga, salta y vuelve a encenderse
      const z1 = quieto ? Math.round(u1) : u1;
      const z2 = quieto ? Math.round(u2) : u2;
      p.plano.style.opacity = quieto ? (Math.abs(2 * u1 - 1) * Math.abs(2 * u2 - 1)).toFixed(3) : '';
      const [a, bx, by] = camara(z1, z2, p.movil);
      const mueve = (l: { el: HTMLElement; x: number; y: number }, mas = ''): void => {
        l.el.style.transform = `translate(${a * l.x + bx - l.x}px, ${a * l.y + by - l.y}px)${mas}`;
      };
      p.lejos.style.transform = lejos;
      p.cerca.style.transform = z1 ? `translate(${bx}px, ${by}px) scale(${a})` : `translate(${fx * (1 - c)}px, ${fy * (1 - c)}px) scale(${c})`;
      p.cerca.style.opacity = (paso(t, 0.4, 0.8) * (1 - paso(z1, 0.66, 0.82))).toFixed(3);
      p.lejos.style.visibility = t === 1 ? 'hidden' : '';
      for (const r of p.lejos.querySelectorAll<HTMLElement>('.nd-lugar')) r.style.opacity = (1 - paso(t, 0.25, 0.6)).toFixed(3);
      for (const r of p.rotulos) {
        r.el.style.opacity = (paso(t, 0.62, 0.9) * (1 - paso(z1, 0.12, 0.4))).toFixed(3);
        mueve(r);
      }

      // el fondo nuevo, con su costa, entra mientras la cámara baja
      const [ox, oy] = [(datos.oeste + 82.82) * K0, (merc(23.6) - merc(datos.norte)) * K0];
      const k = (a * K0) / datos.porGrado;
      const nuevo = paso(z1, 0.36, 0.62);
      p.barrios.style.opacity = nuevo.toFixed(3);
      p.barrios.style.visibility = nuevo ? '' : 'hidden';
      p.barrios.style.transform = `translate(${a * ox + bx}px, ${a * oy + by}px) scale(${k})`;
      p.contornos.setAttribute('transform', `matrix(${k} 0 0 ${k} ${a * ox + bx} ${a * oy + by})`);
      p.lineas.forEach(({ linea, relleno }, i) => {
        const trazo = tramo(i ? T.d2 : T.d1);
        linea.style.opacity = quieto ? trazo.toFixed(3) : trazo ? '1' : '0';
        linea.style.strokeDashoffset = quieto ? '0' : (1 - trazo).toFixed(4);
        linea.style.strokeWidth = String((p.movil ? 3.4 : 4) / k);
        relleno.style.opacity = (0.08 * tramo(i ? T.r2 : T.r1)).toFixed(4);
      });
      for (const n of p.nombres) {
        n.el.style.opacity = paso(z1, 0.55, 0.85).toFixed(3);
        mueve(n);
      }
      p.atribuye.forEach((el, i) => (el.style.display = (i === 1) === nuevo > 0.5 ? 'inline' : 'none'));

      // los resultados cambian al momento: con un barrio salen los de fuera, y con el segundo entran los suyos
      const [c1, c2] = T.chips as [number, number];
      const v1 = paso(s, c1, c1 + 0.06);
      const v2 = paso(s, c2, c2 + 0.06);
      const sobra = paso(s, T.sobran, T.sobran + 0.1);
      p.pines.forEach((pin, i) => {
        const { barrio, cerca, pasa, corre } = pin.el.dataset;
        const [cx, cy] = corre!.split(',').map(Number) as [number, number];
        const e = cerca === undefined ? paso(s, d + 0.27 + i * 0.015, d + 0.35 + i * 0.015) : paso(z1, 0.55, 0.9);
        const zona = barrio === 'vedado' ? 1 : barrio === 'miramar' ? 1 - v1 * (1 - v2) : 1 - v1;
        const queda = zona * (pasa === undefined ? 1 - sobra : 1);
        pin.el.style.opacity = (e * queda).toFixed(3);
        mueve(pin, ` translate(${cx * (1 - z1)}px, ${cy * (1 - z1)}px) translate(-50%, -50%) scale(${quieto ? 1 : mezcla(0.6, 1, e)})`);
      });
      p.elegido.style.opacity = tramo(T.elegido).toFixed(3);
    }
  }

  /** el campo de la cabecera: lo de antes, o las etiquetas de los barrios elegidos */
  function etiquetas(cab: ReturnType<typeof zonaEtiquetas>, cuantas: number, teclea = false): void {
    cab.antes.style.display = cuantas || teclea ? 'none' : '';
    cab.fichas.forEach((f, i) => (f.style.display = i < cuantas ? 'flex' : 'none'));
    cab.pin.style.display = cuantas ? 'none' : '';
  }

  /** elegir los barrios y filtrar, en la web: el campo, las sugerencias, el panel y las tarjetas */
  function filtrarWeb(s: number, quieto: boolean): void {
    const chips = WEB.chips.filter((x) => s >= x).length;
    const escribe = (s >= 2.42 && s < WEB.chips[0]) || (s >= 3.44 && s < WEB.chips[1]);
    etiquetas(cabCampo, chips, escribe);
    teclea.style.display = escribe ? 'flex' : 'none';
    const letras = chips ? lineal(s, 3.46, 3.58) : lineal(s, 2.46, 2.6);
    const texto = nombres[chips ? 1 : 0]!;
    if (escribe) tecleado.textContent = texto.slice(0, Math.round(letras * texto.length));
    poner(sugeridos[0]!, paso(s, 2.55, 2.6) * (1 - paso(s, 2.73, 2.78)));
    poner(sugeridos[1]!, paso(s, 3.52, 3.56) * (1 - paso(s, 3.69, 3.74)));
    for (const { el, a } of toques) el.style.opacity = pulso(s, a).toFixed(3);

    const [a, b, c, d] = WEB.panel;
    const abre = paso(s, a, b) * (1 - paso(s, c, d));
    poner(panel, abre, quieto ? '' : `translateY(${(1 - abre) * -10}px)`);
    pintarMarcas(marcasWeb, s, WEB.marcas);
    botonFiltros.classList.toggle('activo', s >= WEB.aplicar);
    limpiar.style.visibility = s >= WEB.aplicar ? 'inherit' : '';

    /* el título y las tarjetas cambian al momento; las que entran se encienden */
    const cambios = [...WEB.chips, WEB.sobran];
    const estado = cambios.filter((x) => s >= x).length;
    const enciende = estado ? mezcla(0.35, 1, paso(s, cambios[estado - 1]!, cambios[estado - 1]! + 0.08)) : 1;
    cuantas.forEach((el, i) => (el.style.opacity = i === estado ? enciende.toFixed(3) : '0'));
    casas.forEach((el, i) => {
      const k = HUECOS[estado]![i]!;
      el.style.visibility = k < 0 ? 'hidden' : '';
      el.style.opacity = i ? enciende.toFixed(3) : '';
      el.style.transform = k < 0 ? '' : `translate(${348 * ((k % 2) - (i % 2))}px, ${422 * (Math.floor(k / 2) - Math.floor(i / 2))}px)`;
    });
  }

  function pintarMarcas([cualquiera, ...resto]: HTMLElement[], s: number, cuando: readonly number[]): void {
    cualquiera!.classList.toggle('marcado', s < cuando[0]!);
    resto.forEach((el, i) => el.classList.toggle('marcado', s >= cuando[i]!));
  }

  /** el buscador del teléfono: se toca, se escribe, se elige y, al tocar fuera, resume lo elegido */
  function buscarEnMovil(s: number): void {
    const n = MOVIL.chips.filter((x) => s >= x).length;
    const enfocado = s >= 2.45 && s < 3.99;
    donde.classList.toggle('enfocado', enfocado);
    resumen.style.display = enfocado ? 'none' : '';
    resumen.textContent = n > 1 ? dosBarrios : n ? nombres[0]! : habana;
    const letras = n === 0 ? lineal(s, 2.56, 2.72) : n === 1 ? lineal(s, 3.42, 3.55) : 0;
    const texto = nombres[n ? 1 : 0]!;
    const escrito = texto.slice(0, Math.round(letras * texto.length));
    tecladoMovil.textContent = escrito;
    teclaMovil.style.display = enfocado ? 'flex' : 'none';
    huecoMovil.style.display = enfocado && !escrito ? 'block' : 'none';
    poner(lugares, paso(s, 2.46, 2.53) * (1 - paso(s, 3.99, 4.04)));
    chipsMovil.forEach((el, i) => (el.style.display = (i === 0 ? n === 0 : n >= i) ? 'flex' : 'none'));
    sugMovil[0]!.style.display = s >= 2.66 && n === 0 ? 'flex' : 'none';
    sugMovil[1]!.style.display = s >= 3.49 && n === 1 ? 'flex' : 'none';
  }

  /** lo mismo en el teléfono: los barrios, la hoja de filtros y la lista ya filtrada */
  function filtrarEnMovil(s: number, quieto: boolean): void {
    buscarEnMovil(s);
    const [a, b, c, d] = MOVIL.panel as [number, number, number, number];
    const sube = paso(s, a, b) * (1 - paso(s, c, d));
    velo4.style.opacity = sube.toFixed(3);
    poner(hoja, quieto ? sube : sube > 0 ? 1 : 0, quieto ? '' : `translateY(${(1 - sube) * 105}%)`);
    pintarMarcas(marcasMovil, s, MOVIL.marcas);
    filtrarMovil.classList.toggle('activo', s >= MOVIL.aplicar);
    for (const { el, a } of toquesMovil) el.style.opacity = pulso(s, a).toFixed(3);

    const filtrada = s >= FILTRADA;
    lista.classList.toggle('filtrada', filtrada);
    resumenLista.textContent = filtrada ? dosBarrios : habana;
    lista.querySelector('[data-filtros]')!.classList.toggle('activo', filtrada);
    cuantasMovil[0]!.style.opacity = filtrada ? '0' : '1';
    cuantasMovil[1]!.style.opacity = filtrada ? '1' : '0';
  }

  /** la foto de la tarjeta crece hasta la galería: el marco cambia de forma y la foto no se deforma */
  function volar(t: number): void {
    const [x, y, w, h] = GRANDE.map((v, i) => mezcla(TARJETA[i]!, v, t)) as [number, number, number, number];
    const [, , W, H] = GRANDE;
    // la foto entera (4:3) mide W x W*0.75; `u` la lleva a cubrir el marco de cada momento
    const u = Math.max(w / W, h / (W * 0.75));
    vuela.style.transform = `translate(${x}px, ${y}px) scale(${w / W}, ${h / H})`;
    vuelaFoto.style.transform = `translate(-50%, -50%) scale(${(u * W) / w}, ${(u * H) / h})`;
  }

  /** el punto de una parada, en puntos de la web: fijo o medido sobre lo que señala */
  function punto(p: Parada): [number, number] {
    if (p.length === 3) return [p[1], p[2]];
    const base = enWeb.getBoundingClientRect();
    const r = senala.get(p[1])!.getBoundingClientRect();
    const k = base.width / 1440 || 1;
    return [(r.left - base.left + r.width / 2) / k, (r.top - base.top + r.height / 2) / k];
  }

  /** las sugerencias caen bajo el campo y el panel se alinea a la derecha del botón */
  function colocar(): void {
    const base = enWeb.getBoundingClientRect();
    const k = base.width / 1440 || 1;
    const c = campo.getBoundingClientRect();
    for (const el of sugeridos) {
      el.style.left = `${(c.left - base.left) / k}px`;
      el.style.top = `${(c.bottom - base.top) / k + 8}px`;
    }
    panel.style.left = `${(botonFiltros.getBoundingClientRect().right - base.left) / k - 420}px`;
  }

  function punteroEn(s: number): void {
    let i = 0;
    while (i < RUTA.length - 2 && s > RUTA[i + 1]![0]) i++;
    const a = RUTA[i]![0];
    const b = RUTA[i + 1]![0];
    const [ax, ay] = punto(RUTA[i]!);
    const [bx, by] = punto(RUTA[i + 1]!);
    const t = paso(s, a, b);
    puntero.style.transform = `translate(${mezcla(ax, bx, t)}px, ${mezcla(ay, by, t)}px)`;
    puntero.style.opacity = (paso(s, 0.75, 0.85) * (1 - paso(s, 5.66, 5.74))).toFixed(3);
  }

  function pintar(s: number, velo: number, quieto: boolean): void {
    const dy = (t: number, px: number): number => (quieto ? 0 : (1 - t) * px);
    // (a) la foto y su título; (b) la foto se va quedando en luz
    const lejos = paso(s, 0.2, 0.9);
    nitida.style.opacity = mezcla(1, 1 - lejos, velo).toFixed(3);
    luz.style.opacity = (lejos * velo).toFixed(3);

    escribir(s);

    const entra = paso(s, 0.3, 0.92);
    const asoma = (t: number): number => (quieto ? t : Math.min(1, t * 3));
    if (!estrecho) {
      // el portátil entra y, al llegar al teléfono, se aparta
      const sale = paso(s, 6.45, 6.83);
      const x = quieto ? 0 : -vw * 0.22 * sale;
      poner(portatil, asoma(entra) * (1 - sale) * velo, `translate(-50%, -50%) translate(${x}px, ${dy(entra, vh * 0.8)}px) scale(${quieto ? 1 : mezcla(1, 0.9, sale)})`);

      // como en la web: la cabecera se queda, salen los huecos de carga y las fotos se revelan encima
      const enLista = s >= 1.62 && s < 5.64;
      const enFicha = s >= 5.64;
      if (s > 2.2 && s < 5.7) colocar();
      poner(web.portada, s < 1.62 ? 1 : 0);
      poner(web.lista, enLista ? 1 : 0);
      poner(web.ficha, enFicha ? 1 : 0);
      for (const el of cabNav) el.style.visibility = enLista ? 'hidden' : '';
      cabLista.style.visibility = enLista ? '' : 'hidden';
      raya.style.opacity = s < 1.62 ? '0' : '1';
      huecos.forEach((el, i) => (el.style.opacity = (1 - paso(s, 1.67 + i * 0.025, 1.76 + i * 0.025)).toFixed(3)));
      contenidos.forEach((el, i) => (el.style.opacity = paso(s, 1.66 + i * 0.025, 1.74 + i * 0.025).toFixed(3)));
      huecoMapa.style.opacity = (1 - paso(s, 1.68, 1.78)).toFixed(3);

      filtrarWeb(s, quieto);
      const vuelo = paso(s, 5.64, 5.82);
      volar(quieto ? 1 : vuelo);
      const llego = vuelo === 1;
      vuela.style.visibility = llego ? 'hidden' : '';
      grande.style.opacity = llego ? '1' : '0';
      huecosFicha.forEach((el, i) => (el.style.opacity = (1 - paso(s, 5.76 + i * 0.02, 5.86 + i * 0.02)).toFixed(3)));
      punteroEn(s);
      mapa(s, 1.8, quieto);
      marca.style.opacity = paso(s, 5.44, 5.5).toFixed(3);

      const llega = paso(s, 6.53, 6.93);
      const poco = -Math.min(vw * 0.11, 200);
      // al final se aparta para el texto; con movimiento reducido se apaga donde está y se enciende a un lado
      const aparta = paso(s, 7.25, 7.65);
      const lado = -Math.min(vw * 0.2, 300);
      const tx = quieto ? (aparta < 0.5 ? poco : lado) : mezcla(poco, lado, aparta);
      poner(telefono, asoma(llega) * (quieto ? Math.abs(2 * aparta - 1) : 1) * velo, `translate(-50%, -50%) translate(${tx}px, ${dy(llega, vh * 0.78)}px)`);
      poner(app.portada, 0);
      poner(app.mapa, 0);
      poner(app.ficha, 0);
      poner(app.lista, 1);
    } else {
      poner(portatil, 0);
      const aparta = paso(s, 7.25, 7.65);
      let y = dy(entra, vh * 0.78) - vh * 0.055;
      let k = 1;
      let visible = asoma(entra) * velo;
      // el texto final, con su lista, se queda con el sitio
      visible *= 1 - paso(s, 7.25, 7.53);
      if (!quieto) {
        y -= aparta * vh * 0.05;
        k = mezcla(1, 0.8, aparta);
      }
      poner(telefono, visible, `translate(-50%, -50%) translate(0px, ${y}px) scale(${k})`);

      const empuja = paso(s, 1.58, 1.76);
      const sube = paso(s, 1.98, 2.18);
      const abre = paso(s, 5.98, 6.16);
      const vuelve = paso(s, 6.68, 6.86);
      const ficha = abre * (1 - vuelve);
      poner(app.portada, empuja < 1 ? 1 : 0, quieto ? '' : `translateX(${-30 * empuja}%)`);
      poner(app.lista, quieto ? empuja : empuja > 0 ? 1 : 0, quieto ? '' : `translateX(${100 * (1 - empuja)}%)`);
      poner(app.mapa, abre === 1 && vuelve === 0 ? 0 : quieto ? sube : sube > 0 ? 1 : 0, quieto ? '' : `translateY(${100 * (1 - sube)}%)`);
      poner(app.ficha, quieto ? ficha : ficha > 0 ? 1 : 0, quieto ? '' : `translateX(${100 * (1 - ficha)}%)`);
      mapa(s, 2.02, quieto);
      miniFicha.style.opacity = paso(s, 5.62, 5.7).toFixed(3);
      toqueMapa.style.opacity = pulso(s, 1.88).toFixed(3);
    }

    filtrarEnMovil(s, quieto);
    // (e) la lista se desliza con suavidad
    rollo.style.transform = `translateY(${-390 * paso(s, 6.83, 7.28)}px)`;
  }

  return crearRecorrido(dialogo, {
    medir(w, h, e) {
      vw = w;
      vh = h;
      estrecho = e;
      medirTelefono(movil, w, h, e);
      port.style.zoom = String(Math.min(w * 0.62, 880, (h * 0.66 * ANCHO) / ALTO) / ANCHO);
    },
    pintar,
    frases: [
      [0.9, 1.1, 1.5, 1.66],
      [1.76, 1.96, 2.3, 2.44],
      [2.44, 2.62, 4.02, 4.16],
      [4.2, 4.38, 5.36, 5.48],
      [5.74, 5.94, 6.38, 6.52],
      [6.8, 7.0, 7.22, 7.34],
    ],
    final: [7.38, 7.68],
  });
}
