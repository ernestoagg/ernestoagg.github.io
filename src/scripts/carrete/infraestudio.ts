/** Dentro de Infraestudio: la web, el orden y el editor hasta publicar, en el portátil (en vertical, en el teléfono). */
import type { Escena } from './apertura';
import { crearDecodificador } from './espera';
import { crearRecorrido, medirTelefono, mezcla, paso, poner } from './escena';

/** el portátil en puntos: base incluida */
const ANCHO = 1644;
const ALTO = 1028;
/** las pantallas y los toques se cuentan en unidades de la escena; una unidad son `K` pantallas de scroll */
const K = 0.83;
/** con cuánta antelación se piden las capturas */
const ANTES = 3.5;

/* los acercamientos del portátil: [entra, ya está, empieza a irse, fuera, escala, origen x, origen y] */
const CERCA = [
  /* la rejilla de la web, antes y después de reordenar */
  [1.15, 1.4, 1.85, 2.03, 1.5, 720, 210],
  [4.35, 4.58, 4.98, 5.15, 1.5, 720, 210],
  /* la lista del orden, mientras se edita; se deshace al guardar, para que el aviso se vea entero */
  [2.16, 2.38, 3.68, 3.84, 1.22, 1386, 211],
  /* el desplegable Distribución */
  [5.98, 6.18, 6.72, 6.9, 1.35, 964, 740],
] as const;

export function crearInfraestudio(dialogo: HTMLDialogElement): Escena {
  const $ = (s: string): HTMLElement => dialogo.querySelector<HTMLElement>(s)!;
  const nitida = $('.dentro-nitida');
  const luz = $('.dentro-luz');
  const portatil = $('.in-portatil');
  const port = $('.port');
  const telefono = $('.in-telefono');
  const movil = $('.movil');
  const numeros = (s: string): number[] => s.split(' ').map(Number);

  const decodificador = crearDecodificador(() => escena.repintar());

  /** las pantallas de un aparato, en orden: cada una cubre a la anterior */
  const recorrido = (raiz: HTMLElement) => {
    const capas = [...raiz.querySelectorAll<HTMLElement>('.in-p')].map((el) => {
      const larga = el.querySelector<HTMLElement>('[data-rollo]');
      const orden = el.querySelector<HTMLElement>('[data-orden]');
      return {
        el,
        en: Number(el.dataset['en']),
        modo: el.dataset['modo'] as 'corte' | 'y' | undefined,
        dur: Number(el.dataset['dur'] ?? 0.02),
        d: Number(el.dataset['d'] ?? 0),
        imgs: [...el.querySelectorAll('img')],
        faltan: [...el.querySelectorAll<HTMLImageElement>('img[data-src]')],
        fijas: [...el.querySelectorAll<HTMLElement>(':scope > img')],
        ventana: el.querySelector<HTMLElement>('.in-v'),
        pasan: [...el.querySelectorAll<HTMLElement>('.in-v img')],
        rollo: larga && { el: larga, v: numeros(larga.dataset['rollo']!) as [number, number, number] },
        orden: orden && {
          el: orden,
          v: numeros(orden.dataset['orden']!) as [number, number, number],
          filas: [...orden.querySelectorAll<HTMLElement>('[data-fila]')].map((f) => ({ el: f, y: Number(f.dataset['fila']) })),
        },
      };
    });
    const cortes = capas.filter((c) => c.modo === 'corte').map((c) => c.en);
    const linea = decodificador.linea(
      capas.map((c, i) => {
        const otra = capas[i + 1];
        return { de: c.en, hasta: otra ? otra.en + otra.dur : Infinity, imgs: c.imgs };
      }),
      [
        ...capas.map((c) => [c.en, c.en + c.dur] as const),
        ...cortes.map((c) => [c - 0.14, c + 0.18] as const),
        ...capas.flatMap((c) => (c.orden ? [[c.orden.v[0], c.orden.v[1]] as const] : [])),
        ...capas.flatMap((c) => (c.rollo ? [[c.rollo.v[0], c.rollo.v[1]] as const] : [])),
      ],
    );
    return {
      capas,
      cortes,
      linea,
      vista: raiz.querySelector<HTMLElement>('.in-vista')!,
      corte: raiz.querySelector<HTMLElement>('[data-corte]')!,
      toques: [...raiz.querySelectorAll<HTMLElement>('[data-a]')].map((el) => ({ el, a: Number(el.dataset['a']) })),
    };
  };
  const web = recorrido(portatil);
  const app = recorrido(telefono);

  let vw = 1;
  let vh = 1;
  let estrecho = false;
  let anchoPort = 1;

  const pulso = (u: number, a: number): number => paso(u, a, a + 0.06) * (1 - paso(u, a + 0.12, a + 0.17));

  function pantallas(r: typeof web, u: number, quieto: boolean): void {
    const t = r.capas.map((c, i) => (i === 0 ? 1 : c.modo === 'corte' ? (u >= c.en ? 1 : 0) : paso(u, c.en, c.en + c.dur)));
    r.capas.forEach((c, i) => {
      const e = t[i]!;
      const desliza = c.modo === 'y' && !quieto;
      /* lo que se desliza, con movimiento reducido cambia de golpe a la mitad */
      poner(c.el, t[i + 1] === 1 || e === 0 ? 0 : desliza ? 1 : c.modo === 'y' ? Math.round(e) : e);
      if (c.ventana) {
        c.fijas.forEach((f) => (f.style.opacity = desliza ? String(Math.round(e)) : ''));
        c.ventana.style.visibility = desliza ? '' : 'hidden';
        c.pasan.forEach((img, j) => (img.style.transform = `translateY(${(j - e) * c.d}px)`));
      }
      if (c.rollo) {
        const [de, a, px] = c.rollo.v;
        const s = paso(u, de, a);
        c.rollo.el.style.transform = `translateY(${-(quieto ? Math.round(s) : s) * px}px)`;
      }
      if (c.orden) {
        const [de, a, lado] = c.orden.v;
        const s = paso(u, de, a);
        /* con movimiento reducido no hay viaje: al final del tramo ya está la captura siguiente */
        c.orden.el.style.visibility = quieto || s === 0 ? 'hidden' : '';
        const primera = c.orden.filas[0]!.y;
        const n = c.orden.filas.length - 1;
        const puesto = (c.orden.filas[1]!.y - primera) * s;
        c.orden.filas.forEach((f, j) => {
          /* la que sube pasa por un lado, si hay sitio, para no tapar a las que bajan */
          f.el.style.transform = j === n ? `translate(${Math.min(1, 3 * Math.sin(Math.PI * s)) * lado}px, ${(primera - f.y) * s}px)` : `translateY(${puesto}px)`;
          f.el.style.zIndex = j === n ? '1' : '';
        });
      }
    });
    r.corte.style.opacity = Math.max(0, ...r.cortes.map((c) => paso(u, c - 0.14, c - 0.02) * (1 - paso(u, c + 0.04, c + 0.18)))).toFixed(3);
    r.toques.forEach(({ el, a }) => (el.style.opacity = pulso(u, a).toFixed(3)));
  }

  /** un acercamiento cada vez; con movimiento reducido, ninguno */
  function acercar(u: number, quieto: boolean): void {
    let transform = '';
    let origen = '';
    for (const [a, b, c, d, escala, x, y] of quieto ? [] : CERCA) {
      const e = paso(u, a, b) * (1 - paso(u, c, d));
      if (!e) continue;
      transform = `scale(${mezcla(1, escala, e)})`;
      origen = `${x}px ${y}px`;
    }
    web.vista.style.transformOrigin = origen;
    web.vista.style.transform = transform;
  }

  /* las capturas se piden según el scroll, y solo las del aparato que se ve */
  const pedir = (r: typeof web, u: number): void => {
    for (const c of r.capas)
      if (c.faltan.length && u > c.en - ANTES) for (const img of c.faltan.splice(0)) if (!img.getAttribute('src')) img.src = img.dataset['src']!;
  };

  function pintar(s: number, velo: number, quieto: boolean): void {
    const u = s / K;
    const asoma = (t: number): number => (quieto ? t : Math.min(1, t * 3));

    // el patio y su título; luego se queda en penumbra, y más al final, tras el texto
    const lejos = paso(u, 0.2, 0.9);
    const aparta = paso(u, 10.08, 10.45);
    nitida.style.opacity = mezcla(1, 1 - lejos, velo).toFixed(3);
    luz.style.opacity = (lejos * velo * (estrecho ? 1 : 1 - 0.66 * aparta)).toFixed(3);

    const entra = paso(u, 0.35, 0.95);
    const r = estrecho ? app : web;
    /* lo de dentro no pasa de lo que está decodificado */
    const listo = r.linea(u);
    const v = listo ?? 0;

    if (estrecho) {
      poner(portatil, 0);
      let y = (quieto ? 0 : (1 - entra) * vh * 0.75) - vh * 0.055;
      let k = 1;
      // el texto final, con su lista, se queda con el sitio
      let visible = asoma(entra) * (1 - paso(u, 10.2, 10.36));
      if (!quieto) {
        y -= aparta * vh * 0.05;
        k = mezcla(1, 0.8, aparta);
      }
      if (listo === null) visible = 0;
      poner(telefono, visible * velo, `translate(-50%, -50%) translate(0px, ${y}px) scale(${k})`);
    } else {
      poner(telefono, 0);
      const pequeno = Math.min(anchoPort * 0.55, vw * 0.38) / anchoPort;
      let x = quieto ? 0 : -vw * 0.27 * aparta;
      let k = quieto ? 1 : mezcla(1, pequeno, aparta);
      let visible = asoma(entra);
      if (quieto) {
        const final = aparta >= 0.5;
        x = final ? -vw * 0.27 : 0;
        k = final ? pequeno : 1;
        visible *= Math.abs(2 * aparta - 1);
      }
      if (listo === null) visible = 0;
      poner(portatil, visible * velo, `translate(-50%, -50%) translate(${x}px, ${quieto ? 0 : (1 - entra) * vh * 0.8}px) scale(${k})`);
      acercar(v, quieto);
    }
    pedir(r, u);
    pantallas(r, v, quieto);
  }

  const t = (...a: [number, number, number, number]) => a.map((v) => v * K) as [number, number, number, number];
  const escena = crearRecorrido(dialogo, {
    medir(w, h, e) {
      vw = w;
      vh = h;
      estrecho = e;
      medirTelefono(movil, w, h, e);
      anchoPort = Math.min(w * 0.66, 960, (h * 0.68 * ANCHO) / ALTO);
      port.style.zoom = String(anchoPort / ANCHO);
    },
    pintar,
    frases: [
      t(0.95, 1.1, 1.94, 2.08),
      t(2.25, 2.4, 3.96, 4.1),
      t(4.32, 4.46, 5.6, 5.72),
      t(5.94, 6.08, 6.92, 7.05),
      t(7.15, 7.3, 8.02, 8.15),
      t(8.25, 8.4, 8.92, 9.04),
      t(9.18, 9.32, 9.98, 10.1),
    ],
    final: [10.3 * K, 10.65 * K],
  });
  return escena;
}
