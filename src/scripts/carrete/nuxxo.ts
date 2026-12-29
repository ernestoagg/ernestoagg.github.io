/** Dentro de Nuxxo: la app en el teléfono, luego la web en un portátil con el teléfono delante (en vertical, el portátil solo). */
import type { Escena } from './apertura';
import { crearDecodificador } from './espera';
import { crearRecorrido, medirTelefono, mezcla, paso, poner } from './escena';

/** el portátil en puntos: base incluida */
const ANCHO = 1644;
const ALTO = 1028;
/** lo que baja cada página de la web, en puntos */
const BAJA_WEB = 420;
/** el teléfono delante del portátil, respecto a su tamaño a solas */
const DELANTE = 0.66;
/*
 * El guion de la app (Nuxxo.astro) va en unidades de la escena. La entrada se recorre como siempre; de ahí en
 * adelante, una unidad son `K` pantallas de scroll.
 */
const ENTRADA = 1.4;
const K = 0.55;
/** unidad del guion → pantallas de scroll, y al revés */
const S = (u: number): number => (u < ENTRADA ? u : ENTRADA + (u - ENTRADA) * K);
const U = (s: number): number => (s < ENTRADA ? s : ENTRADA + (s - ENTRADA) / K);

export function crearNuxxo(dialogo: HTMLDialogElement): Escena {
  const fin = Number(dialogo.dataset['fin']);
  /* donde empieza la web se cuenta desde que acaba la app */
  const D = S(fin) - 4.05;
  dialogo.style.setProperty('--total', (D + 6).toFixed(3));
  const $ = (s: string): HTMLElement => dialogo.querySelector<HTMLElement>(s)!;
  const todos = (s: string, en: ParentNode = dialogo): HTMLElement[] => [...en.querySelectorAll<HTMLElement>(s)];
  const nitida = $('.dentro-nitida');
  const luz = $('.dentro-luz');
  const fondo = $('.dentro-luz img');
  const portatil = $('.nx-portatil');
  const port = $('.port');
  const telefono = $('.nx-telefono');
  const movil = $('.movil');
  const toqueWeb = $('[data-toque="web"]');
  const webExplora = $('[data-w="explora"]');
  const webFicha = $('[data-w="ficha"]');
  const rolloExplora = $('[data-w="explora"] .nx-rollo');
  const rolloFicha = $('[data-w="ficha"] .nx-rollo');

  const capas = todos('.nx-p').map((el) => ({
    el,
    n: el.dataset['n']!,
    en: Number(el.dataset['en']),
    dur: Number(el.dataset['dur']),
    tr: el.dataset['tr']!,
    /* en las hojas inferiores, por dónde empiezan */
    hoja: el.dataset['hoja'] ? Number(el.dataset['hoja']) : 0,
    sube: el.querySelector<HTMLElement>('.nx-sube'),
    velo: el.querySelector<HTMLElement>('.nx-velo'),
    sombra: el.querySelector<HTMLElement>('.nx-sombra')!,
    rollo: el.dataset['rollo'] ? (JSON.parse(el.dataset['rollo']) as [number, number, number][]) : null,
    larga: el.querySelector<HTMLElement>('.nx-larga'),
    titulo: el.querySelector<HTMLElement>('[data-titulo]'),
  }));
  const cortes = capas.filter((c) => c.tr === 'corte').map((c) => c.en);
  const enDe = (n: string): number => capas.find((c) => c.n === n)!.en;
  const corte = $('.nx-corte');
  const cejilla = $('.nx-cejilla');
  const toques = todos('.nx-toque[data-a]').map((el) => ({ el, a: Number(el.dataset['a']) }));

  /* la firma y la hoja de Stripe, contadas desde que entran */
  const firma = enDe('r11');
  const tapa = $('[data-tapa]');
  const trazos = todos('[data-trazo]').map((el) => {
    const [a, b] = el.dataset['trazo']!.split(' ').map(Number) as [number, number];
    return { el, a: firma + a, b: firma + b };
  });
  const pago = enDe('stripe');
  const campos = todos('[data-campo]').map((el) => ({
    texto: el.dataset['campo']!,
    de: pago + Number(el.dataset['de']),
    a: pago + Number(el.dataset['a']),
    hueco: el.querySelector<HTMLElement>('[data-hueco]')!,
    escrito: el.querySelector<HTMLElement>('[data-texto]')!,
    cursor: el.querySelector<HTMLElement>('.st-cursor')!,
  }));
  const marca = $('.st-visa');
  const boton = $('.st-boton');
  const estados = todos('[data-estado]', boton);
  const gira = $('.st-gira');
  const dedoPago = $('[data-en-hoja]');
  toques.push({ el: dedoPago, a: pago + Number(dedoPago.dataset['enHoja']) });

  const analitica = capas.find((c) => c.n === 'analitica')!;
  const cuerpo = $('.nx-cuerpo');
  const alta = $('.nx-alta');
  const corta = $('.nx-corta');
  const barras = todos('.nx-barra-mes');

  /* cada pantalla se ve desde que entra hasta que la siguiente acaba de entrar */
  const decodificador = crearDecodificador(() => escena.repintar());
  const estado = $('.nx-estado') as HTMLImageElement;
  const linea = decodificador.linea(
    capas.map((c, i) => ({
      de: c.en,
      hasta: i + 1 < capas.length ? capas[i + 1]!.en + capas[i + 1]!.dur : Infinity,
      imgs: [...c.el.querySelectorAll('img'), estado],
    })),
    [...capas.map((c) => [c.en, c.en + c.dur] as const), ...cortes.map((c) => [c - 0.16, c + 0.16] as const)],
  );
  const imgsWeb = [...portatil.querySelectorAll<HTMLImageElement>('.nx-web img')];

  let vw = 1;
  let vh = 1;
  let estrecho = false;
  let altoMovil = 1;
  let anchoPort = 1;

  const pulso = (u: number, a: number): number => paso(u, a, a + 0.06) * (1 - paso(u, a + 0.12, a + 0.17));

  /** un desplazamiento de 0 a `px`; con movimiento reducido se apaga, salta y vuelve a encenderse */
  function rodar(el: HTMLElement, t: number, px: number, quieto: boolean): number {
    const y = quieto ? (t < 0.5 ? 0 : px) : t * px;
    el.style.transform = `translateY(${-y}px)`;
    el.style.opacity = quieto ? Math.abs(2 * t - 1).toFixed(3) : '';
    return y;
  }

  /** una hoja inferior, abierta `a` de 0 a 1: sube solo ella sobre lo anterior, que se oscurece como en la app */
  function abrirHoja(c: (typeof capas)[number], a: number, quieto: boolean): void {
    const moviendo = a < 1 && !quieto;
    c.el.classList.toggle('abriendo', moviendo);
    if (!c.sube || !c.velo) return;
    /* la de Stripe tiene debajo su propia pantalla y su velo se queda */
    const propia = c.n === 'stripe';
    c.velo.style.opacity = propia ? (0.62 * (quieto ? 1 : a)).toFixed(3) : moviendo ? (0.71 * a).toFixed(3) : '0';
    c.sube.style.transform = moviendo ? `translateY(${(1 - a) * (874 - c.hoja)}px)` : '';
    c.sube.style.clipPath = moviendo && !propia ? `inset(${c.hoja}px 0 0 0 round 28px 28px 0 0)` : '';
    const base = c.el.querySelector<HTMLElement>('.nx-base');
    if (base) c.el.classList.remove('abriendo');
  }

  /** la pila de pantallas en el momento `u`: como mucho se ven la que entra y la de antes */
  function pantallas(u: number, quieto: boolean): void {
    let i = 0;
    while (i + 1 < capas.length && u >= capas[i + 1]!.en) i++;
    const c = capas[i]!;
    const antes = capas[i - 1];
    const t = i === 0 || !c.dur ? 1 : paso(u, c.en, c.en + c.dur);
    for (const x of capas) {
      if (x !== c && !(x === antes && t < 1)) {
        poner(x.el, 0);
        x.el.style.zIndex = '';
        x.sombra.style.opacity = '0';
      }
    }
    const ver = (x: (typeof capas)[number], o: number, transform = '', z = '', sombra = 0): void => {
      poner(x.el, o, transform);
      x.el.style.zIndex = z;
      x.sombra.style.opacity = sombra.toFixed(3);
    };
    cejilla.classList.toggle('negro', c.el.classList.contains('negro'));
    if (t === 1 || !antes) {
      ver(c, 1);
      abrirHoja(c, 1, quieto);
      return;
    }
    /* con movimiento reducido todo son fundidos */
    if (c.tr === 'ya' || quieto) {
      ver(antes, 1);
      ver(c, t, '', '2');
      abrirHoja(c, 1, quieto);
      abrirHoja(antes, 1, quieto);
      return;
    }
    abrirHoja(antes, 1, quieto);
    abrirHoja(c, 1, quieto);
    if (c.tr === 'empuja') {
      ver(antes, 1, `translateX(${-30 * t}%)`, '', 0.45 * t);
      ver(c, 1, `translateX(${100 * (1 - t)}%)`, '2');
    } else if (c.tr === 'vuelve') {
      ver(c, 1, `translateX(${-30 * (1 - t)}%)`, '', 0.45 * (1 - t));
      ver(antes, 1, `translateX(${100 * t}%)`, '2');
    } else if (c.tr === 'sube') {
      ver(antes, 1, '', '', 0.55 * t);
      ver(c, 1, `translateY(${100 * (1 - t)}%)`, '2');
    } else if (c.tr === 'baja') {
      ver(c, 1, '', '', 0.45 * (1 - t));
      ver(antes, 1, `translateY(${100 * t}%)`, '2');
    } else if (c.tr === 'hoja') {
      ver(antes, 1);
      ver(c, 1, '', '2');
      abrirHoja(c, t, quieto);
    } else {
      /* la hoja de antes se va por abajo */
      ver(c, 1);
      ver(antes, 1, '', '2');
      abrirHoja(antes, 1 - t, quieto);
    }
  }

  function app(u: number, quieto: boolean): void {
    pantallas(u, quieto);
    corte.style.opacity = Math.max(0, ...cortes.map((c) => paso(u, c - 0.16, c - 0.02) * (1 - paso(u, c + 0.02, c + 0.16)))).toFixed(3);
    for (const { el, a } of toques) el.style.opacity = pulso(u, a).toFixed(3);

    // lo que baja: la ficha, la reserva y el detalle de la renta
    for (const c of capas) {
      if (!c.rollo || !c.larga) continue;
      let y = 0;
      let apaga = 1;
      for (const [a, b, px] of c.rollo) {
        const t = paso(u, c.en + a, c.en + b);
        y += quieto ? (t < 0.5 ? 0 : px) : t * px;
        /* el salto se tapa solo a mitad de camino: si no, la pantalla pasaría mucho rato en blanco */
        if (quieto) apaga = Math.min(apaga, Math.abs(t - 0.5) * 8);
      }
      c.larga.style.transform = `translateY(${-y}px)`;
      c.larga.style.opacity = quieto ? apaga.toFixed(3) : '';
      if (c.titulo) c.titulo.style.opacity = paso(y, 330, 380).toFixed(3);
    }

    // la firma se dibuja con el scroll
    tapa.style.opacity = u > trazos[0]!.a ? '1' : '0';
    for (const { el, a, b } of trazos) {
      const t = quieto ? (u >= b ? 1 : 0) : paso(u, a, b);
      el.style.strokeDasharray = '1 1';
      el.style.strokeDashoffset = String(1 - t);
      el.style.opacity = u > a && t > 0 ? '1' : '0';
    }

    // la tarjeta se escribe, se paga y se confirma
    for (const c of campos) {
      const n = Math.round(c.texto.length * Math.max(0, Math.min(1, (u - c.de) / (c.a - c.de))));
      c.escrito.textContent = c.texto.slice(0, n);
      c.hueco.style.display = n ? 'none' : '';
      c.cursor.style.opacity = u >= c.de - 0.03 && u < c.a + 0.03 ? '1' : '0';
    }
    marca.style.opacity = u >= campos[0]!.a ? '1' : '0';
    const cual = u < pago + 0.98 ? 0 : u < pago + 1.16 ? 1 : 2;
    estados.forEach((e, i) => (e.style.opacity = i === cual ? '1' : '0'));
    boton.style.background = cual === 2 ? '#24a148' : '';
    gira.style.transform = quieto ? '' : `rotate(${(u - pago) * 900}deg)`;

    // la analítica: la cabecera se recoge, el cuerpo sube 149 puntos y las barras crecen
    const baja = paso(u, analitica.en + 0.35, analitica.en + 0.65);
    const y = 149 * (quieto ? Math.round(baja) : baja);
    cuerpo.style.transform = `translateY(${-y}px)`;
    cuerpo.style.opacity = quieto ? Math.abs(2 * baja - 1).toFixed(3) : '';
    alta.style.clipPath = `inset(0 0 ${y}px 0)`;
    alta.style.opacity = (1 - paso(baja, 0.5, 1)).toFixed(3);
    corta.style.opacity = paso(baja, 0.5, 1).toFixed(3);
    const crecen = paso(u, analitica.en + 0.6, analitica.en + 1.0);
    barras.forEach((b, i) => (b.style.transform = `scaleY(${quieto ? 0 : 1 - paso(crecen, i * 0.08, 0.6 + i * 0.08)})`));
  }

  function pintar(s: number, velo: number, quieto: boolean): void {
    const dy = (t: number, px: number): number => (quieto ? 0 : (1 - t) * px);
    const asoma = (t: number): number => (quieto ? t : Math.min(1, t * 3));
    /* lo de la web va detrás de la renta: se cuenta desde donde ella lo deja */
    const w = s - D;
    /* la app no pasa de lo que tiene decodificado, ni se enseña un aparato sin nada que mostrar */
    const u = linea(U(s));
    const conApp = u === null ? 0 : 1;
    const conWeb = w > 2 && !decodificador.listas(imgsWeb) ? 0 : 1;

    // (a) la foto y su título; (b) la foto se va quedando en luz
    const lejos = paso(s, 0.2, 0.95);
    // en apaisado el fondo se aparta despacio: el piloto derecho no queda tras las frases
    const corre = estrecho ? 0 : -vw * mezcla(0.2 * (quieto ? 1 : paso(s, 0.55, 1.35)), 0.27, quieto ? 0 : paso(w, 5.4, 5.9));
    // se mueve la foto, no la capa: así cubre siempre lo mismo al cruzarse con la nítida
    fondo.style.transform = `translateX(${corre}px)`;
    nitida.style.opacity = mezcla(1, 1 - lejos, velo).toFixed(3);
    luz.style.opacity = (lejos * velo).toFixed(3);

    // el teléfono entra; el portátil llega, se queda un rato y se va
    const entra = paso(s, 0.45, 1.2);
    if (estrecho) {
      // en vertical no caben los dos: se empujan de lado, así la pantalla nunca queda vacía; al final vuelve el teléfono, algo más pequeño
      const ida = paso(w, 4.08, 4.5);
      const vuelve = paso(w, 5.4, 5.82);
      const final = vuelve > 0;
      const lado = quieto ? 0 : vw;
      let y = -vh * (final ? 0.105 : 0.055);
      if (!quieto && !final) y += dy(entra, vh * 0.78);
      const x = final ? -(1 - vuelve) * lado : -ida * lado;
      // al final no vuelve: el texto, con su lista, se queda con el sitio
      const visible = final ? 0 : asoma(entra) * (quieto ? 1 - ida : ida < 1 ? 1 : 0);
      poner(telefono, visible * velo * conApp, `translate(-50%, -50%) translate(${x}px, ${y}px) scale(${final ? 0.8 : 1})`);

      const portatilVe = quieto ? ida * (1 - vuelve) : ida > 0 && vuelve < 1 ? 1 : 0;
      poner(portatil, portatilVe * velo * conWeb, `translate(-50%, -50%) translate(${(1 - ida + vuelve) * lado}px, 0px)`);
    } else {
      const llega = paso(w, 4.05, 4.5);
      const sale = paso(w, 5.42, 5.75);
      const izquierda = -Math.min(vw * 0.04, 60);
      poner(
        portatil,
        asoma(llega) * (1 - sale) * velo * conWeb,
        `translate(-50%, -50%) translate(${izquierda - (quieto ? 0 : vw * 0.22 * sale)}px, ${dy(llega, vh * 0.8)}px) scale(${quieto ? 1 : mezcla(1, 0.9, sale)})`,
      );

      // a solas, a la izquierda del texto; delante del portátil, en su esquina inferior derecha; al final, más a la izquierda
      const solo = -Math.min(vw * 0.11, 200);
      const esquinaX = izquierda + anchoPort / 2 - 10;
      const abajo = vh * 0.46 + (anchoPort * ALTO) / ANCHO / 2;
      const esquinaY = abajo + 36 - (altoMovil * DELANTE) / 2 - vh / 2;
      const vuelve = paso(w, 5.45, 5.85);
      const fin = -Math.min(vw * 0.2, 300);
      let x = mezcla(mezcla(solo, esquinaX, llega), fin, vuelve);
      let y = mezcla(mezcla(dy(entra, vh * 0.78), esquinaY, llega), 0, vuelve);
      let k = mezcla(mezcla(1, DELANTE, llega), 1, vuelve);
      let visible = asoma(entra);
      if (quieto) {
        // sin viajes: se apaga donde está y se enciende donde le toca
        const corner = llega >= 0.5 && vuelve < 0.5;
        x = corner ? esquinaX : vuelve >= 0.5 ? fin : solo;
        y = corner ? esquinaY : 0;
        k = corner ? DELANTE : 1;
        visible *= Math.abs(2 * llega - 1) * Math.abs(2 * vuelve - 1);
      }
      poner(telefono, visible * velo * conApp, `translate(-50%, -50%) translate(${x}px, ${y}px) scale(${k})`);
    }

    app(u ?? 0, quieto);

    // la web: la lista baja y vuelve, se abre el mismo auto y la ficha baja un poco
    rodar(rolloExplora, paso(w, 4.5, 4.72) * (1 - paso(w, 4.76, 4.94)), BAJA_WEB, quieto);
    toqueWeb.style.opacity = pulso(w, 4.91).toFixed(3);
    const abre = paso(w, 5.04, 5.12);
    webExplora.style.visibility = abre === 1 ? 'hidden' : '';
    poner(webFicha, abre);
    rodar(rolloFicha, paso(w, 5.16, 5.4), BAJA_WEB, quieto);
  }

  /* cuándo entra el texto final; en vertical, cuando el portátil ya se ha ido */
  const final: [number, number] = [5.65 + D, 5.95 + D];
  const escena = crearRecorrido(dialogo, {
    medir(w, h, e) {
      vw = w;
      vh = h;
      estrecho = e;
      final[0] = (e ? 5.8 : 5.65) + D;
      final[1] = (e ? 6 : 5.95) + D;
      altoMovil = medirTelefono(movil, w, h, e);
      anchoPort = e ? w * 0.96 : Math.min(w * 0.62, 880, (h * 0.66 * ANCHO) / ALTO);
      port.style.zoom = String(anchoPort / ANCHO);
    },
    pintar,
    // cada frase, desde que aparece su pantalla hasta que llega la de la siguiente
    frases: [
      ...(
        [
          [0.95, 'ficha', 0],
          ['ficha', 'r02', 0],
          ['r02', 'r09', 0],
          ['r09', 'stripe', 0],
          ['stripe', 'r15', 0],
          ['r15', 'e03', 0],
          ['e03', 'e09', 0],
          ['e09', 'a01', -0.1],
          ['a01', 'a07', 0],
          ['a07', 'analitica', 1.2],
        ] as const
      ).map(([de, hasta, mas]) => {
        const a = typeof de === 'number' ? de : enDe(de) + 0.06;
        const b = enDe(hasta) + mas;
        return [S(a), S(a + 0.18), S(b - 0.14), S(b + 0.02)] as const;
      }),
      [4.42 + D, 4.58 + D, 5.3 + D, 5.46 + D],
    ],
    final,
  });
  return escena;
}
