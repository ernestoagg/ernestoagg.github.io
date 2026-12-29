/** Dentro de TimeGen e Inure: un solo teléfono que ficha, cuenta la jornada y pasa de una app a la otra. */
import type { Escena } from './apertura';
import { crearRecorrido, medirTelefono, mezcla, paso, poner } from './escena';

/** la jornada, en minutos desde medianoche, y el descanso de mediodía */
const ENTRADA = 8 * 60;
const SALIDA = 16 * 60 + 30;
const PAUSA = [12 * 60, 12 * 60 + 30] as const;
/** los toques: cuándo y sobre qué */
const TOQUES = [
  [0.85, '[data-punto="proyecto"]'],
  [1.9, '[data-punto="comenzar"]'],
  [3.2, '[data-punto="fin"]'],
  [3.45, '[data-punto="campana"]'],
  [4.66, '[data-app="inure"]'],
  [5.35, '[data-pestana="Operations"]'],
] as const;

const lineal = (s: number, a: number, b: number): number => Math.max(0, Math.min(1, (s - a) / (b - a)));
const pulso = (s: number, a: number): number => paso(s, a, a + 0.04) * (1 - paso(s, a + 0.09, a + 0.14));
const dos = (n: number): string => String(n).padStart(2, '0');

export function crearTimegen(dialogo: HTMLDialogElement): Escena {
  const $ = <T extends Element = HTMLElement>(s: string): T => dialogo.querySelector<T & Element>(s) as T;
  const nitida = $('.dentro-nitida');
  const luz = $('.dentro-luz');
  const dia = $('.tg-dia');
  const telefono = $('.tg-telefono');
  const movil = $('.movil');
  const pantalla = $('.pantalla');
  const casa = $('.ap-casa');
  const apps = [$('[data-app="timegen"]'), $('[data-app="inure"]')] as const;
  const vistas = {
    tablero: $('[data-vista="tablero"]'),
    actividades: $('[data-vista="actividades"]'),
    dashboard: $('[data-vista="dashboard"]'),
    operations: $('[data-vista="operations"]'),
  };
  const antes = $('[data-antes]');
  const fichado = $('[data-fichado]');
  const reloj = $('[data-reloj]');
  const segundos = $('[data-seg]');
  const horas = $('[data-horas]');
  const descanso = $('[data-descanso]');
  const velo4 = $('.tg-velo');
  const hoja = $('.tg-hoja');
  const yo = $('.tg-yo');
  const encendido = $('.tg-comenzar i');
  const toque = $('.tg-toque');
  const pestanas = ['Dashboard', 'Operations'].map((n) => $(`[data-pestana="${n}"]`));

  /* el camino del punto azul: longitud recorrida en cada vértice */
  const camino = JSON.parse(dialogo.dataset['camino']!) as [number, number][];
  const largo = [0];
  for (let i = 1; i < camino.length; i++) largo.push(largo[i - 1]! + Math.hypot(camino[i]![0] - camino[i - 1]![0], camino[i]![1] - camino[i - 1]![1]));
  function andar(t: number): void {
    const d = t * largo[largo.length - 1]!;
    let i = 1;
    while (i < camino.length - 1 && largo[i]! < d) i++;
    const u = lineal(d, largo[i - 1]!, largo[i]!);
    yo.style.transform = `translate(${mezcla(camino[i - 1]![0], camino[i]![0], u)}px, ${mezcla(camino[i - 1]![1], camino[i]![1], u)}px)`;
  }

  let vw = 1;
  let vh = 1;
  let estrecho = false;

  /** el gesto de iOS para cambiar de app: desde la barra de inicio hacia arriba y después hacia el lado */
  function arrastrar(s: number, quieto: boolean): boolean {
    const o = paso(s, 4.12, 4.15) * (1 - paso(s, 4.55, 4.59));
    if (o === 0) return false;
    const base = pantalla.getBoundingClientRect();
    const r = casa.getBoundingClientRect();
    const k = base.width / 402 || 1;
    const desde = (r.top + r.height / 2 - base.top) / k;
    const sube = quieto ? 0 : paso(s, 4.15, 4.35);
    const lado = quieto ? 0 : paso(s, 4.36, 4.55);
    toque.style.opacity = o.toFixed(3);
    toque.style.transform = `translate(${201 - 150 * lado}px, ${mezcla(desde, 610, sube)}px)`;
    return true;
  }

  /** el toque, medido sobre lo que señala y devuelto a puntos de la pantalla */
  function tocar(s: number, quieto: boolean): void {
    if (arrastrar(s, quieto)) return;
    const actual = TOQUES.find(([a]) => s >= a && s < a + 0.14);
    const o = actual ? pulso(s, actual[0]) : 0;
    toque.style.opacity = o.toFixed(3);
    if (!actual || o === 0) return;
    const base = pantalla.getBoundingClientRect();
    const r = $(actual[1]).getBoundingClientRect();
    const k = base.width / 402 || 1;
    toque.style.transform = `translate(${(r.left + r.width / 2 - base.left) / k}px, ${(r.top + r.height / 2 - base.top) / k}px)`;
  }

  function jornada(s: number): void {
    const t = lineal(s, 2.28, 3.05);
    const ahora = Math.round(mezcla(ENTRADA, SALIDA, t));
    const pausa = Math.max(0, Math.min(ahora, PAUSA[1]) - PAUSA[0]);
    reloj.textContent = `${dos(Math.floor(ahora / 60))}:${dos(ahora % 60)}`;
    segundos.textContent = dos(Math.floor(t * 977) % 60);
    horas.textContent = ((ahora - ENTRADA - pausa) / 60).toFixed(1);
    descanso.textContent = (pausa / 60).toFixed(1);
    // la luz del fondo acompaña: amanece, mediodía azul y vuelta al atardecer
    dia.style.opacity = Math.sin(Math.PI * t).toFixed(3);
  }

  /** como al cambiar de app en iOS: se encoge con el dedo, corre hacia un lado y la elegida crece al tocarla */
  function cambiar(s: number, quieto: boolean): { encoge: number; corre: number } {
    const [a, b] = apps;
    let encoge = paso(s, 4.15, 4.35) * (1 - paso(s, 4.74, 4.92));
    let corre = paso(s, 4.36, 4.55);
    if (quieto) {
      // sin viaje: la otra app aparece al tocarla
      corre = lineal(s, 4.74, 4.92);
      encoge = 0;
      a.style.opacity = (1 - corre).toFixed(3);
      b.style.opacity = corre.toFixed(3);
      a.style.transform = b.style.transform = '';
      a.style.borderRadius = b.style.borderRadius = '';
    } else {
      const k = 1 - 0.2 * encoge;
      a.style.opacity = b.style.opacity = '1';
      a.style.transform = `translateX(${-corre * 392}px) scale(${k})`;
      b.style.transform = `translateX(${(1 - corre) * 392}px) scale(${k})`;
      a.style.borderRadius = b.style.borderRadius = `${encoge * 48}px`;
    }
    a.style.visibility = corre >= 1 && encoge <= 0 ? 'hidden' : '';
    b.style.visibility = corre <= 0 ? 'hidden' : '';
    return { encoge, corre };
  }

  function pintar(s: number, velo: number, quieto: boolean): void {
    // (a) la foto y su título; (b) la foto se va quedando en luz
    const lejos = paso(s, 0.15, 0.7);
    nitida.style.opacity = mezcla(1, 1 - lejos, velo).toFixed(3);
    luz.style.opacity = (lejos * velo).toFixed(3);

    const entra = paso(s, 0.25, 0.68);
    const asoma = quieto ? entra : Math.min(1, entra * 3);
    const baja = quieto ? 0 : (1 - entra) * vh * 0.8;
    // en vertical, el teléfono deja sitio al texto final
    const sale = estrecho ? 1 - paso(s, 5.72, 5.92) : 1;
    const x = estrecho ? 0 : -Math.min(vw * 0.2, 300);
    const y = estrecho ? -vh * 0.09 : vh * 0.015;
    poner(telefono, asoma * sale * velo, `translate(-50%, -50%) translate(${x}px, ${y + baja}px)`);

    const sube = paso(s, 0.92, 1.14) * (1 - paso(s, 1.98, 2.18));
    velo4.style.opacity = (sube * 0.5).toFixed(3);
    hoja.style.visibility = sube < 0.002 ? 'hidden' : 'visible';
    hoja.style.opacity = quieto ? sube.toFixed(3) : '1';
    hoja.style.transform = quieto ? '' : `translateY(${(1 - sube) * 102}%)`;
    andar(paso(s, 1.18, 1.7));
    encendido.style.opacity = paso(s, 1.66, 1.76).toFixed(3);

    // se ficha al comenzar y se deja de estarlo al finalizar la hoja
    const dentro = s >= 1.96 && s < 3.26;
    antes.hidden = dentro;
    fichado.hidden = !dentro;
    jornada(s);

    const historia = paso(s, 3.51, 3.63);
    vistas.actividades.style.opacity = historia.toFixed(3);
    vistas.actividades.style.visibility = historia < 0.002 ? 'hidden' : '';
    const cambio = cambiar(s, quieto);
    const menu = paso(s, 5.41, 5.53);
    vistas.operations.style.opacity = menu.toFixed(3);
    vistas.operations.style.visibility = menu < 0.002 ? 'hidden' : '';
    vistas.dashboard.style.visibility = menu >= 1 ? 'hidden' : '';
    pestanas.forEach((p, i) => p.classList.toggle('activa', (s >= 5.41 ? 1 : 0) === i));

    // la barra de estado y la de inicio, según lo que haya debajo
    const entre = cambio.encoge > 0.15;
    pantalla.style.color = entre ? '#fff' : '';
    casa.style.background = entre || cambio.corre < 0.5 ? '' : '#17171c';
    tocar(s, quieto);
  }

  return crearRecorrido(dialogo, {
    medir(w, h, e) {
      vw = w;
      vh = h;
      estrecho = e;
      medirTelefono(movil, w, h, e);
    },
    pintar,
    frases: [
      [0.55, 0.75, 1.78, 1.93],
      [2.16, 2.34, 3.3, 3.43],
      [3.56, 3.72, 4.2, 4.32],
      [4.8, 4.98, 5.62, 5.74],
    ],
    final: [5.8, 6.05],
  });
}
