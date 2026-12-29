/** Dentro de ACM: de los enlaces sueltos a la tasación aprobada, en el portátil (en vertical, en el teléfono). */
import type { Escena } from './apertura';
import { crearDecodificador, type Tramo } from './espera';
import { crearRecorrido, medirTelefono, mezcla, paso, poner } from './escena';

/** el portátil en puntos: base incluida */
const ANCHO = 1644;
const ALTO = 1028;
/** lo que baja la página de comparables hasta el semáforo, en puntos de la web y del teléfono */
const BAJA_WEB = 384;
const BAJA_MOVIL = 1241;
/* dónde está el semáforo en cada pantalla ya bajada: [x, y, ancho, alto] */
const SEMAFORO_WEB = [315, 588, 1200, 256] as const;
const SEMAFORO_MOVIL = [16, 536, 369, 339] as const;
/* lo que sale de la pantalla en la revisión, igual: [x, y, ancho, alto] */
const OBSERVACION_WEB = [441, 475.8, 830, 226] as const;
const AVISO_WEB = [316, 133, 1080, 95.5] as const;
const OBSERVACION_MOVIL = [33, 127.8, 336, 409.3] as const;
/** las pantallas y los toques se cuentan en unidades de la escena; una unidad son `K` pantallas de scroll */
const K = 0.83;

export function crearAcm(dialogo: HTMLDialogElement): Escena {
  const $ = (s: string): HTMLElement => dialogo.querySelector<HTMLElement>(s)!;
  const todos = (s: string): HTMLElement[] => [...dialogo.querySelectorAll<HTMLElement>(s)];
  const nitida = $('.dentro-nitida');
  const luz = $('.dentro-luz');
  const portatil = $('.ac-portatil');
  const port = $('.port');
  const telefono = $('.ac-telefono');
  const movil = $('.movil');
  const semaforo = $('.ac-semaforo');
  const apaga = $('.ac-apaga');
  const velos = todos('[data-velo]');
  const zonas = todos('[data-zona]');
  const titulo = $('.ac-zonas .titulo');

  /** la web del portátil y la del teléfono cuentan lo mismo con las mismas piezas */
  const aparato = (raiz: HTMLElement, v: 'w' | 'm') => {
    const q = (s: string): HTMLElement[] => [...raiz.querySelectorAll<HTMLElement>(s)];
    const pag = (n: string): HTMLElement => raiz.querySelector<HTMLElement>(`[data-${v}="${n}"]`)!;
    const importar = pag('importar');
    return {
      paginas: [importar, pag('propiedades'), pag('comparables'), pag('conclusion')],
      /* las capturas «leyendo» y «terminado», y en el teléfono también sus barras de abajo */
      leidos: q('[data-leido]'),
      filas: q('[data-fila]'),
      rollo: raiz.querySelector<HTMLElement>('.ac-rollo')!,
      hueco: raiz.querySelector<HTMLElement>('.ac-hueco')!,
      barra: raiz.querySelector<HTMLElement>('.ac-barra'),
      acerca: pag('conclusion').querySelector<HTMLElement>('.ac-acerca')!,
    };
  };
  const web = aparato(portatil, 'w');
  const app = aparato(telefono, 'm');

  /** las pantallas del recorrido, en orden: cada una cubre a la anterior */
  const recorrido = (raiz: HTMLElement) => {
    const capas = [...raiz.querySelectorAll<HTMLElement>('.ac-p')].map((el) => ({
      el,
      en: Number(el.dataset.en),
      modo: el.dataset.modo as 'corte' | 'x' | 'y' | undefined,
      /* entre dos estados el cambio es casi instantáneo: un fundido dejaría ver dos textos a la vez */
      dur: Number(el.dataset.dur ?? 0.02),
      d: Number(el.dataset.d ?? 0),
      fijas: [...el.querySelectorAll<HTMLElement>(':scope > img')],
      /* sus capturas aún sin pedir */
      faltan: [...el.querySelectorAll<HTMLImageElement>('img[data-src]')],
      ventana: el.querySelector<HTMLElement>('.ac-v'),
      pasan: [...el.querySelectorAll<HTMLElement>('.ac-v img')],
    }));
    return {
      capas,
      cortes: capas.filter((c) => c.modo === 'corte').map((c) => c.en),
      corte: raiz.querySelector<HTMLElement>('[data-corte]')!,
      toques: [...raiz.querySelectorAll<HTMLElement>('[data-a]')].map((el) => ({ el, a: Number(el.dataset.a) })),
    };
  };
  const revWeb = recorrido(portatil);
  const revApp = recorrido(telefono);
  const agregar = [portatil, telefono].map((r) => r.querySelector<HTMLElement>('[data-toque="agregar"]')!);
  const vuela = (n: string): HTMLElement => $(`[data-vuela="${n}"]`);
  const [obsWeb, avisoWeb, obsMovil] = ['web-observacion', 'web-aviso', 'movil-observacion'].map(vuela) as [HTMLElement, HTMLElement, HTMLElement];
  const lineas = (raiz: HTMLElement) =>
    [...raiz.querySelectorAll<HTMLElement>('[data-linea]')].map((el) => ({ el, c: el.dataset.linea!.split(' ').map(Number) as [number, number, number, number] }));
  const lineasWeb = lineas(obsWeb);
  const lineasMovil = lineas(obsMovil);

  /* cada aparato tiene su línea de tiempo: páginas, recorrido y lo que sale de la pantalla (espera.ts) */
  const decodificador = crearDecodificador(() => escena.repintar());
  const imgsDe = (...els: Element[]): HTMLImageElement[] => els.flatMap((el) => (el instanceof HTMLImageElement ? [el] : [...el.querySelectorAll('img')]));
  const linea = (a: typeof web, r: typeof revWeb, vuelan: Tramo[]) => {
    const [importar, propiedades, comparables, conclusion] = a.paginas as [HTMLElement, HTMLElement, HTMLElement, HTMLElement];
    const primera = r.capas[0]!;
    const paginas: Tramo[] = [
      { de: 0, hasta: 2.26, imgs: imgsDe(importar) },
      { de: 2.16, hasta: 3.18, imgs: imgsDe(propiedades) },
      { de: 3.08, hasta: 5.48, imgs: imgsDe(comparables) },
      { de: 5.38, hasta: primera.en + primera.dur, imgs: imgsDe(conclusion) },
    ];
    const capas: Tramo[] = r.capas.map((c, i) => {
      const otra = r.capas[i + 1];
      return { de: c.en, hasta: otra ? otra.en + otra.dur : Infinity, imgs: imgsDe(c.el) };
    });
    return decodificador.linea(
      [...paginas, ...capas, ...vuelan],
      [
        [2.16, 2.26],
        [2.3, 2.95],
        [3.08, 3.18],
        [5.38, 5.48],
        [3.92, 4.25],
        [5.02, 5.22],
        ...r.capas.map((c) => [c.en, c.en + c.dur] as const),
        ...r.cortes.map((c) => [c - 0.14, c + 0.18] as const),
        ...vuelan.filter((t) => t.de > 6).flatMap((t) => [[t.de, t.de + 0.18], [t.hasta - 0.14, t.hasta]] as const),
      ],
    );
  };
  const lineaWeb = linea(web, revWeb, [
    { de: 3.92, hasta: 5.22, imgs: imgsDe(semaforo) },
    { de: 8.72, hasta: 9.52, imgs: imgsDe(obsWeb) },
    { de: 11.42, hasta: 11.98, imgs: imgsDe(avisoWeb) },
  ]);
  const lineaMovil = linea(app, revApp, [
    { de: 3.92, hasta: 5.22, imgs: imgsDe(titulo, ...zonas) },
    { de: 8.86, hasta: 9.52, imgs: imgsDe(obsMovil) },
  ]);

  let vw = 1;
  let vh = 1;
  let estrecho = false;
  let altoMovil = 1;
  let anchoPort = 1;
  let anchoSem = 1;

  const pulso = (u: number, a: number): number => paso(u, a, a + 0.06) * (1 - paso(u, a + 0.12, a + 0.17));

  function pantallas(a: typeof web, u: number, fuera: number, quieto: boolean, enMovil: boolean): void {
    // cada página se funde sobre la anterior, tras el toque que la trae
    const cambios = [paso(u, 2.16, 2.26), paso(u, 3.08, 3.18), paso(u, 5.38, 5.48)];
    a.paginas.forEach((p, i) => {
      const entra = i === 0 ? 1 : cambios[i - 1]!;
      const tapada = i < cambios.length && cambios[i] === 1;
      poner(p, tapada ? 0 : entra);
    });

    // los enlaces, la pulsación y la lectura
    const leyendo = paso(u, 1.45, 1.47);
    const terminado = paso(u, 1.81, 1.83);
    a.leidos.forEach((el, i) => (el.style.opacity = (i % 2 ? terminado : leyendo).toFixed(3)));

    // las propiedades llegan de una en una
    const cada = 0.55 / a.filas.length;
    a.filas.forEach((f, i) => {
      const t = paso(u, 2.3 + i * cada, 2.4 + i * cada);
      f.style.opacity = t.toFixed(3);
      f.style.transform = quieto ? '' : `translateY(${(1 - t) * 8}px)`;
    });

    // la comparación baja hasta el semáforo
    const t = paso(u, 3.28, 3.82);
    const px = enMovil ? BAJA_MOVIL : BAJA_WEB;
    const y = quieto ? (t < 0.5 ? 0 : px) : t * px;
    a.rollo.style.transform = `translateY(${-y}px)`;
    a.rollo.style.opacity = quieto ? Math.abs(2 * t - 1).toFixed(3) : '';
    if (a.barra) a.barra.style.opacity = paso(y, 50, 90).toFixed(3);
    a.hueco.style.opacity = Math.min(1, fuera * 5).toFixed(3);

    // un acercamiento suave a la cifra, que se deshace antes de enviarla
    const cerca = quieto ? 0 : paso(u, 5.5, 5.8) * (1 - paso(u, 5.96, 6.12));
    a.acerca.style.transform = `scale(${mezcla(1, enMovil ? 1.07 : 1.2, cerca)})`;
  }

  /* las capturas del recorrido se piden poco antes de que hagan falta, y solo las del aparato que se ve */
  const pedir = (imgs: HTMLImageElement[]): void => {
    for (const img of imgs.splice(0)) img.src = img.dataset.src!;
  };
  const sueltas = (el: HTMLElement): HTMLImageElement[] => [...el.querySelectorAll<HTMLImageElement>('img[data-src]')];
  const obsSinPedir = { web: sueltas(obsWeb), movil: sueltas(obsMovil) };
  const ANTES = 3.5;

  /** lo que viene después: cada pantalla con su toque, y el cambio de persona por negro */
  function revision(r: typeof revWeb, u: number, quieto: boolean): void {
    const t = r.capas.map((c) => (c.modo === 'corte' ? (u >= c.en ? 1 : 0) : paso(u, c.en, c.en + c.dur)));
    r.capas.forEach((c, i) => {
      if (c.faltan.length && u > c.en - ANTES) pedir(c.faltan);
      const e = t[i]!;
      const eje = c.modo === 'x' || c.modo === 'y' ? c.modo : null;
      const desliza = eje !== null && !quieto;
      /* lo que se desliza, con movimiento reducido cambia de golpe a la mitad */
      poner(c.el, t[i + 1] === 1 || e === 0 ? 0 : desliza ? 1 : eje ? Math.round(e) : e);
      if (!eje) return;
      /* lo que no se desliza, igual */
      c.fijas.forEach((f) => (f.style.opacity = desliza ? String(Math.round(e)) : ''));
      c.ventana!.style.visibility = desliza ? '' : 'hidden';
      c.pasan.forEach((img, j) => {
        const px = (j - e) * c.d;
        img.style.transform = eje === 'x' ? `translateX(${px}px)` : `translateY(${px}px)`;
      });
    });
    r.corte.style.opacity = Math.max(0, ...r.cortes.map((c) => paso(u, c - 0.14, c - 0.02) * (1 - paso(u, c + 0.04, c + 0.18)))).toFixed(3);
    r.toques.forEach(({ el, a }) => (el.style.opacity = pulso(u, a).toFixed(3)));
  }

  /** el texto de la observación se escribe línea a línea */
  function escribir(ls: typeof lineasWeb, u: number, de: number, a: number, quieto: boolean): void {
    const cada = (a - de) / ls.length;
    ls.forEach(({ el, c: [arriba, derecha, abajo, izquierda] }, i) => {
      const t = quieto ? (u >= de ? 1 : 0) : Math.max(0, Math.min(1, (u - de - i * cada) / cada));
      el.style.clipPath = `inset(${arriba}% ${derecha + (1 - t) * (100 - izquierda - derecha)}% ${abajo}% ${izquierda}%)`;
    });
  }

  /**
   * Algo que sale de la pantalla para leerse: `sitio` es dónde está, en px desde el centro (x, y, ancho);
   * llega a `ancho` en el centro, a la altura `alto`. Con movimiento reducido solo aparece.
   */
  function volar(el: HTMLElement, t: number, sitio: readonly [number, number, number], ancho: number, alto: number, velo: number, quieto: boolean): void {
    const viaje = quieto ? 1 : paso(t, 0.2, 1);
    el.style.width = `${ancho}px`;
    const [x, y, w] = sitio;
    poner(el, Math.min(1, t * 5) * velo, `translate(-50%, -50%) translate(${(1 - viaje) * x}px, ${mezcla(y, alto, viaje)}px) scale(${mezcla(w / ancho, 1, viaje)})`);
  }

  function pintar(s: number, velo: number, quieto: boolean): void {
    const u = s / K;
    const dy = (t: number, px: number): number => (quieto ? 0 : (1 - t) * px);
    const asoma = (t: number): number => (quieto ? t : Math.min(1, t * 3));

    // la casa y su título; luego se queda en penumbra, y más al final, tras el texto
    const lejos = paso(u, 0.2, 0.9);
    const aparta = paso(u, 16.4, 16.8);
    nitida.style.opacity = mezcla(1, 1 - lejos, velo).toFixed(3);
    luz.style.opacity = (lejos * velo * (estrecho ? 1 : 1 - 0.66 * aparta)).toFixed(3);

    const entra = paso(u, 0.35, 0.95);
    /* lo de dentro no pasa de lo que está decodificado */
    const listo = (estrecho ? lineaMovil : lineaWeb)(u);
    const v = listo ?? 0;
    // el semáforo sale de la pantalla y vuelve
    const sale = paso(v, 3.92, 4.25);
    const vuelve = paso(v, 5.02, 5.22);
    const fuera = sale * (1 - vuelve);
    const obs = (estrecho ? paso(v, 8.86, 9.02) : paso(v, 8.72, 8.9)) * (1 - paso(v, 9.38, 9.52));
    if (u > 8.7 - ANTES) pedir(obsSinPedir[estrecho ? 'movil' : 'web']);
    const tarjeta = estrecho ? 0 : paso(v, 11.42, 11.6) * (1 - paso(v, 11.84, 11.98));
    apaga.style.opacity = (0.74 * Math.max(fuera, obs, tarjeta) * velo).toFixed(3);
    agregar.forEach((el) => (el.style.opacity = pulso(v, 1.25).toFixed(3)));

    if (estrecho) {
      poner(portatil, 0);
      let y = dy(entra, vh * 0.75) - vh * 0.055;
      let k = 1;
      let visible = asoma(entra);
      if (!quieto) {
        y -= aparta * vh * 0.05;
        k = mezcla(1, 0.8, aparta);
      }
      // el texto final, con su lista, se queda con el sitio
      visible *= 1 - paso(u, 16.4, 16.6);
      if (listo === null) visible = 0;
      poner(telefono, visible * velo, `translate(-50%, -50%) translate(0px, ${y}px) scale(${k})`);
      pantallas(app, v, fuera, quieto, true);
      revision(revApp, v, quieto);
      // las capturas se piden según el scroll, no según lo que ya se enseña
      for (const c of revApp.capas) if (c.faltan.length && u > c.en - ANTES) pedir(c.faltan);
      poner(obsWeb, 0);
      poner(avisoWeb, 0);
      {
        // de donde está en el teléfono al centro
        const z = altoMovil / 902;
        const [ox, oy, ow, oh] = OBSERVACION_MOVIL;
        const sitio = [(ox + ow / 2 - 201) * z, -vh * 0.055 - altoMovil / 2 + (14 + 50 + oy + oh / 2) * z, ow * z] as const;
        escribir(lineasMovil, v, 9.04, 9.34, quieto);
        volar(obsMovil, obs, sitio, Math.min(vw * 0.92, 440, (vh * 0.62 * ow) / oh), -vh * 0.07, velo, quieto);
      }

      // del sitio que tiene en la pantalla (centrado en el teléfono) a su lugar arriba; luego, zona por zona
      const z = altoMovil / 902;
      const [, cy, , ch] = SEMAFORO_MOVIL;
      const deY = vh * 0.445 - altoMovil / 2 + (14 + cy + ch / 2) * z - (vh * 0.19 + 200);
      const viaje = quieto ? 1 : fuera;
      const pasa = [paso(v, 4.42, 4.52), paso(v, 4.72, 4.82)];
      const cual = [1 - pasa[0]!, pasa[0]! * (1 - pasa[1]!), pasa[1]!];
      const donde = `translate(0px, ${(1 - viaje) * deY}px) scale(${mezcla(0.45, 1, viaje)})`;
      const ve = Math.min(1, fuera * 4) * velo;
      zonas.forEach((el, i) => poner(el, ve * cual[i]!, donde));
      poner(titulo, ve * (quieto ? 1 : paso(fuera, 0.6, 1)));
      poner(semaforo, 0);
    } else {
      poner(telefono, 0);
      zonas.forEach((el) => poner(el, 0));
      poner(titulo, 0);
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
      poner(portatil, visible * velo, `translate(-50%, -50%) translate(${x}px, ${dy(entra, vh * 0.8)}px) scale(${k})`);
      pantallas(web, v, fuera, quieto, false);
      revision(revWeb, v, quieto);
      for (const c of revWeb.capas) if (c.faltan.length && u > c.en - ANTES) pedir(c.faltan);
      poner(obsMovil, 0);
      escribir(lineasWeb, v, 8.94, 9.3, quieto);
      for (const [el, t, caja, tope] of [[obsWeb, obs, OBSERVACION_WEB, 1040], [avisoWeb, tarjeta, AVISO_WEB, 1180]] as const) {
        const zw = anchoPort / ANCHO;
        const [bx, by, bw, bh] = caja;
        const sitio = [-anchoPort / 2 + (102 + bx + bw / 2) * zw, vh * 0.46 - (ALTO * zw) / 2 + (35 + by + bh / 2) * zw - vh / 2, bw * zw] as const;
        volar(el, t, sitio, Math.min(vw * 0.86, tope), -vh * 0.06, velo, quieto);
      }

      // del sitio exacto que ocupa en la pantalla a casi todo el ancho
      const z = anchoPort / ANCHO;
      const [cx, cy, cw, ch] = SEMAFORO_WEB;
      const deX = -anchoPort / 2 + (102 + cx + cw / 2) * z;
      const deY = vh * 0.46 - (ALTO * z) / 2 + (35 + cy + ch / 2) * z - vh / 2;
      // primero se funde en su sitio, y ya opaco empieza a viajar
      const viaje = quieto ? 1 : paso(fuera, 0.2, 1);
      // en la pantalla la tarjeta es más estrecha que entera: lo que sobra aparece al salir
      semaforo.style.clipPath = viaje < 1 ? `inset(-20% ${(1 - viaje) * 9.8}% -20% -20%)` : '';
      const escala = mezcla((cw * z) / anchoSem, 1, viaje);
      poner(semaforo, Math.min(1, fuera * 5) * velo, `translate(-50%, -50%) translate(${(1 - viaje) * deX}px, ${mezcla(deY, -vh * 0.05, viaje)}px) scale(${escala})`);
      // primero se apagan las tres zonas; luego se encienden en orden
      const velado = paso(v, 4.12, 4.26);
      velos.forEach((el, i) => (el.style.opacity = (0.8 * velado * (1 - paso(v, 4.36 + i * 0.17, 4.46 + i * 0.17))).toFixed(3)));
    }
  }

  const t = (...a: [number, number, number, number]) => a.map((v) => v * K) as [number, number, number, number];
  const escena = crearRecorrido(dialogo, {
    medir(w, h, e) {
      vw = w;
      vh = h;
      estrecho = e;
      altoMovil = medirTelefono(movil, w, h, e);
      anchoPort = Math.min(w * 0.66, 960, (h * 0.68 * ANCHO) / ALTO);
      port.style.zoom = String(anchoPort / ANCHO);
      anchoSem = Math.min(w * 0.95, 1320);
      semaforo.style.width = `${anchoSem}px`;
    },
    pintar,
    frases: [
      t(0.95, 1.1, 1.5, 1.64),
      t(1.72, 1.86, 2.86, 3.0),
      t(3.14, 3.28, 3.82, 3.94),
      t(4.1, 4.24, 4.96, 5.1),
      t(5.42, 5.56, 5.98, 6.1),
      t(6.2, 6.34, 6.9, 7.02),
      t(7.2, 7.36, 10.66, 10.8),
      t(11.0, 11.16, 14.2, 14.34),
      t(14.65, 14.8, 16.25, 16.4),
    ],
    final: [16.5 * K, 16.85 * K],
  });
  return escena;
}
