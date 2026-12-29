/**
 * Ninguna captura se enseña sin estar decodificada: si la que toca aún no lo está, la pantalla se queda como
 * estaba y se repinta al llegar. Así un scroll brusco o una red lenta no dejan pantallas vacías ni a medias.
 */

/** unas capturas que se ven entre `de` y `hasta`, en el reloj de la escena */
export interface Tramo {
  de: number;
  hasta: number;
  imgs: HTMLImageElement[];
}

/** cuántas pantallas se decodifican por delante, en el sentido del scroll, y cuántas por detrás */
const DELANTE = 6;
const DETRAS = 2;

export function crearDecodificador(repintar: () => void) {
  const hechas = new WeakSet<HTMLImageElement>();
  const enCurso = new WeakSet<HTMLImageElement>();
  let fallos = 0;

  /** `urge`: se está esperando para pintar; lo demás se pide por adelantado y sin estorbar */
  function pedir(img: HTMLImageElement, urge: boolean): void {
    if (enCurso.has(img)) return;
    if (!img.getAttribute('src')) img.fetchPriority = urge ? 'high' : 'low';
    const src = img.dataset['src'];
    if (src && !img.getAttribute('src')) img.src = src;
    // una que falló se vuelve a pedir
    else if (img.complete && !img.naturalWidth) img.src = img.getAttribute('src')!;
    img.loading = 'eager';
    enCurso.add(img);
    const lista = (): void => {
      enCurso.delete(img);
      if (hechas.has(img)) return;
      hechas.add(img);
      // si el navegador la suelta de memoria, que la vuelva a decodificar antes de pintar
      img.decoding = 'sync';
      repintar();
    };
    img.decode().then(lista, () => {
      if (img.complete && img.naturalWidth) return lista();
      enCurso.delete(img);
      fallos++;
      setTimeout(repintar, 1500);
    });
  }

  /** ¿están todas? Las que falten, de paso, se piden */
  function listas(imgs: HTMLImageElement[]): boolean {
    let todas = true;
    for (const img of imgs) {
      if (hechas.has(img)) continue;
      todas = false;
      pedir(img, true);
    }
    return todas;
  }

  /**
   * La línea de tiempo de un aparato. Devuelve el momento que se puede enseñar: `u`, o el último que se enseñó
   * si sus capturas aún no están; `null` mientras no haya habido ninguno. `mueven` son los ratos en que algo
   * cambia: al quedarse esperando no se deja la pantalla a mitad de uno.
   */
  function linea(tramos: Tramo[], mueven: (readonly [number, number])[]) {
    const orden = [...tramos].sort((a, b) => a.de - b.de);
    let ultimo: number | null = null;
    let antes = 0;
    let adelante = true;
    let clave = '';

    const lista = (u: number): boolean => orden.every((t) => u < t.de || u >= t.hasta || t.imgs.every((i) => hechas.has(i)));

    return (u: number): number | null => {
      if (u !== antes) adelante = u > antes;
      antes = u;
      // se decodifica lo que se ve y, por adelantado, lo que viene
      let i = 0;
      while (i + 1 < orden.length && orden[i + 1]!.de <= u) i++;
      const desde = Math.max(0, i - (adelante ? DETRAS : DELANTE));
      const hasta = Math.min(orden.length, i + 1 + (adelante ? DELANTE : DETRAS));
      const nueva = `${desde} ${hasta} ${fallos}`;
      // lo que se ve, lo primero
      const enVista = orden.filter((t) => u >= t.de && u < t.hasta);
      for (const t of enVista) listas(t.imgs);
      // lo de delante no se pide hasta tener lo que se ve: así no le quita red
      if (nueva !== clave && lista(u)) {
        clave = nueva;
        // lo que ya estaba se decodifica otra vez: puede haberse soltado de memoria
        for (const t of orden.slice(desde, hasta))
          for (const img of t.imgs) {
            if (!hechas.has(img)) pedir(img, false);
            else void img.decode().catch(() => {});
          }
      }

      if (lista(u)) {
        ultimo = u;
        return u;
      }
      // si aún no se ha enseñado nada, vale el principio en cuanto esté
      if (ultimo === null) {
        if (!lista(0)) return null;
        ultimo = 0;
      }
      const u0 = ultimo;
      const rato = mueven.find(([a, b]) => u0 > a && u0 < b);
      if (rato) ultimo = [rato[1], rato[0]].find(lista) ?? u0;
      return ultimo;
    };
  }

  return { linea, listas };
}
