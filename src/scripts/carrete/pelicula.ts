/** El lienzo WebGL2: un rectángulo, las copias en una textura de capas y las marcas de borde. */
import { FRAGMENTO, VERTICE } from './shaders';

export const PASO_MM = 71.1;
export const ANCHO_MM = 70.41;
export const ALTO_MM = 52.63;
const TW = 1024;
const TH = Math.round((TW * ALTO_MM) / ANCHO_MM);
const FILAS = 16;

export interface Encuadre {
  /** px CSS por mm */
  mm: number;
  /** eje de la película, px CSS desde arriba */
  cy: number;
  /** aire entre la tira y el rótulo, px CSS */
  hueco: number;
}

export function encuadre(w: number, h: number): Encuadre {
  const movil = w < 700 && h > w;
  const mm = movil ? (w * 0.72) / ANCHO_MM : Math.min(h * 0.27, 270) / ALTO_MM;
  // tira y rótulo centrados juntos en lo que deja libre la cabecera
  const hueco = Math.min(34, h * 0.045);
  const rotulo = 58;
  const cabecera = 52;
  return { mm, hueco, cy: (h + cabecera - hueco - rotulo) / 2 };
}

/** El acercamiento a un fotograma: la escala crece en proporción constante hasta que la foto cubre la pantalla. */
export function acercar(marco: Encuadre, w: number, h: number, e: number): { mm: number; cy: number } {
  const fin = Math.max(w / ANCHO_MM, h / ALTO_MM);
  const mm = marco.mm * (fin / marco.mm) ** e;
  // el centro se mueve al ritmo de la escala: un solo punto de la pantalla queda fijo
  const k = Math.abs(fin - marco.mm) < 1e-6 ? e : (mm - marco.mm) / (fin - marco.mm);
  return { mm, cy: marco.cy + (h / 2 - marco.cy) * k };
}

function lienzo(w: number, h: number): CanvasRenderingContext2D {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c.getContext('2d')!;
}

/** Numeración de borde, sin marcas comerciales: una fila por fotograma. */
function marcas(): HTMLCanvasElement {
  const W = 1024;
  const H = 48;
  const g = lienzo(W, H * FILAS);
  g.fillStyle = '#000';
  g.fillRect(0, 0, W, H * FILAS);
  g.fillStyle = '#fff';
  g.textBaseline = 'middle';
  g.font = `500 27px "Archivo Variable", system-ui, sans-serif`;
  g.letterSpacing = '3px';
  for (let i = 0; i < FILAS; i++) {
    const y = i * H + H / 2 + 1;
    // un canto lleva el número de fotograma; el otro, la numeración de borde
    if (i < FILAS / 2) g.fillText(`${4127 + i}`, 150, y);
    else g.fillText(`38 6214 ${4119 + i}+08`, 520, y);
  }
  return g.canvas;
}

export async function cargar(urls: string[]): Promise<HTMLCanvasElement[]> {
  await document.fonts.load('500 27px "Archivo Variable"', '0123456789+');
  return Promise.all(
    urls.map(async (url) => {
      const img = new Image();
      img.src = url;
      await img.decode();
      const g = lienzo(TW, TH);
      g.imageSmoothingQuality = 'high';
      // recorte tipo "cover": cualquier proporción entra en la ventanilla
      const k = Math.max(TW / img.naturalWidth, TH / img.naturalHeight);
      const w = img.naturalWidth * k;
      const h = img.naturalHeight * k;
      g.drawImage(img, (TW - w) / 2, (TH - h) / 2, w, h);
      return g.canvas;
    }),
  );
}

export interface Cuadro {
  pos: number;
  lampara: number;
  calor: number;
  mov: number;
  apertura: number;
}

export function crearPelicula(canvas: HTMLCanvasElement, fotos: HTMLCanvasElement[]) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const tiraMarcas = marcas();
  let uniforme: Record<string, WebGLUniformLocation | null> = {};
  let marco: Encuadre = { mm: 1, cy: 0, hueco: 0 };
  let dpr = 1;
  let ancho = 0;
  let alto = 0;

  function sombreador(tipo: number, fuente: string): WebGLShader {
    const s = gl!.createShader(tipo)!;
    gl!.shaderSource(s, fuente);
    gl!.compileShader(s);
    return s;
  }

  /** Se llama al arrancar y al recuperar el contexto. */
  function montar(): boolean {
    const programa = gl!.createProgram();
    const v = sombreador(gl!.VERTEX_SHADER, VERTICE);
    const f = sombreador(gl!.FRAGMENT_SHADER, FRAGMENTO);
    gl!.attachShader(programa, v);
    gl!.attachShader(programa, f);
    gl!.linkProgram(programa);
    if (!gl!.getProgramParameter(programa, gl!.LINK_STATUS)) {
      if (!gl!.isContextLost()) console.warn(gl!.getShaderInfoLog(f) || gl!.getProgramInfoLog(programa));
      return false;
    }
    gl!.useProgram(programa);
    uniforme = Object.fromEntries(
      ['uLienzo', 'uEscala', 'uCentro', 'uFin', 'uPos', 'uLampara', 'uCalor', 'uMov', 'uApertura', 'uFotos', 'uMarcas'].map((n) => [n, gl!.getUniformLocation(programa, n)]),
    );

    const capas = gl!.createTexture();
    gl!.activeTexture(gl!.TEXTURE0);
    gl!.bindTexture(gl!.TEXTURE_2D_ARRAY, capas);
    gl!.texStorage3D(gl!.TEXTURE_2D_ARRAY, Math.floor(Math.log2(TW)) + 1, gl!.RGBA8, TW, TH, fotos.length);
    fotos.forEach((c, i) => gl!.texSubImage3D(gl!.TEXTURE_2D_ARRAY, 0, 0, 0, i, TW, TH, 1, gl!.RGBA, gl!.UNSIGNED_BYTE, c));
    gl!.generateMipmap(gl!.TEXTURE_2D_ARRAY);
    gl!.texParameteri(gl!.TEXTURE_2D_ARRAY, gl!.TEXTURE_MIN_FILTER, gl!.LINEAR_MIPMAP_LINEAR);
    gl!.texParameteri(gl!.TEXTURE_2D_ARRAY, gl!.TEXTURE_WRAP_S, gl!.CLAMP_TO_EDGE);
    gl!.texParameteri(gl!.TEXTURE_2D_ARRAY, gl!.TEXTURE_WRAP_T, gl!.CLAMP_TO_EDGE);

    const borde = gl!.createTexture();
    gl!.activeTexture(gl!.TEXTURE1);
    gl!.bindTexture(gl!.TEXTURE_2D, borde);
    gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA, gl!.RGBA, gl!.UNSIGNED_BYTE, tiraMarcas);
    gl!.generateMipmap(gl!.TEXTURE_2D);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_S, gl!.CLAMP_TO_EDGE);
    gl!.uniform1i(uniforme['uFotos']!, 0);
    gl!.uniform1i(uniforme['uMarcas']!, 1);
    gl!.uniform1f(uniforme['uFin']!, fotos.length - 1);
    return true;
  }

  function medir(w: number, h: number): Encuadre {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    marco = encuadre(w, h);
    ancho = w;
    alto = h;
    return marco;
  }

  function pintar({ pos, lampara, calor, mov, apertura }: Cuadro): void {
    if (gl!.isContextLost()) return;
    const W = canvas.width;
    const H = canvas.height;
    const camara = acercar(marco, ancho, alto, apertura);
    const escala = camara.mm * dpr;
    const cy = camara.cy * dpr;
    gl!.viewport(0, 0, W, H);
    gl!.disable(gl!.SCISSOR_TEST);
    gl!.clearColor(0, 0, 0, 1);
    gl!.clear(gl!.COLOR_BUFFER_BIT);
    // solo se sombrea la banda de la película y su fuga de luz
    const medio = 77 * escala;
    gl!.enable(gl!.SCISSOR_TEST);
    gl!.scissor(0, Math.max(0, Math.floor(H - cy - medio)), W, Math.ceil(medio * 2));
    gl!.uniform2f(uniforme['uLienzo']!, W, H);
    gl!.uniform1f(uniforme['uEscala']!, escala);
    gl!.uniform1f(uniforme['uCentro']!, cy);
    gl!.uniform1f(uniforme['uPos']!, pos);
    gl!.uniform1f(uniforme['uLampara']!, lampara);
    gl!.uniform1f(uniforme['uCalor']!, calor);
    gl!.uniform1f(uniforme['uMov']!, mov);
    gl!.uniform1f(uniforme['uApertura']!, apertura);
    gl!.drawArrays(gl!.TRIANGLES, 0, 3);
  }

  return montar() ? { montar, medir, pintar } : null;
}
