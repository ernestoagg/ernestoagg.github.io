/** The WebGL2 canvas: one triangle, the copies in an array texture and the edge markings. */
import { layoutFor, zoomInto, type Layout } from './camera';
import { FRAGMENT, VERTEX } from './shaders';
import { edgeMarkings, TEXTURE_H, TEXTURE_W } from './textures';

export interface FilmState {
  /** frame under the lamp */
  position: number;
  /** lamp intensity */
  lamp: number;
  /** 1 = filament still cold */
  warmth: number;
  /** 0 still, 1 running */
  motion: number;
  /** zoom into the frame, 0..1 */
  zoom: number;
}

export interface Film {
  /** Builds the GPU objects; also after the context is restored. */
  mount(): boolean;
  measure(w: number, h: number): Layout;
  draw(state: FilmState): void;
}

const UNIFORMS = [
  'uCanvas',
  'uScale',
  'uCentre',
  'uLast',
  'uPos',
  'uLamp',
  'uWarmth',
  'uMotion',
  'uZoom',
  'uPhotos',
  'uMarks',
] as const;
type Uniforms = Record<(typeof UNIFORMS)[number], WebGLUniformLocation | null>;
/** half height, in mm, of the band that gets shaded: the film and its light leak */
const BAND_MM = 77;

function compile(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return shader;
}

/** Compiles and links; `null` if the GPU refuses. */
function buildProgram(gl: WebGL2RenderingContext): WebGLProgram | null {
  const program = gl.createProgram();
  const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
  const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
  if (!vertex || !fragment) return null;
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  if (gl.getProgramParameter(program, gl.LINK_STATUS)) return program;
  if (!gl.isContextLost()) console.warn(gl.getShaderInfoLog(fragment) || gl.getProgramInfoLog(program));
  return null;
}

function uploadPhotos(gl: WebGL2RenderingContext, photos: HTMLCanvasElement[]): void {
  const target = gl.TEXTURE_2D_ARRAY;
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(target, gl.createTexture());
  gl.texStorage3D(
    target,
    Math.floor(Math.log2(TEXTURE_W)) + 1,
    gl.RGBA8,
    TEXTURE_W,
    TEXTURE_H,
    photos.length,
  );
  photos.forEach((photo, i) =>
    gl.texSubImage3D(target, 0, 0, 0, i, TEXTURE_W, TEXTURE_H, 1, gl.RGBA, gl.UNSIGNED_BYTE, photo),
  );
  gl.generateMipmap(target);
  gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(target, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(target, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
}

function uploadMarkings(gl: WebGL2RenderingContext, markings: HTMLCanvasElement): void {
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, markings);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
}

export function createFilm(canvas: HTMLCanvasElement, photos: HTMLCanvasElement[]): Film | null {
  const context = canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
    depth: false,
    powerPreference: 'high-performance',
  });
  if (!context) return null;
  const gl: WebGL2RenderingContext = context;
  const markings = edgeMarkings();
  let uniforms: Uniforms | undefined;
  let layout: Layout = { mm: 1, cy: 0, gap: 0 };
  let dpr = 1;
  let width = 0;
  let height = 0;

  function mount(): boolean {
    const program = buildProgram(gl);
    if (!program) return false;
    gl.useProgram(program);
    uniforms = Object.fromEntries(UNIFORMS.map((n) => [n, gl.getUniformLocation(program, n)])) as Uniforms;
    uploadPhotos(gl, photos);
    uploadMarkings(gl, markings);
    gl.uniform1i(uniforms.uPhotos, 0);
    gl.uniform1i(uniforms.uMarks, 1);
    gl.uniform1f(uniforms.uLast, photos.length - 1);
    return true;
  }

  function measure(w: number, h: number): Layout {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    layout = layoutFor(w, h);
    width = w;
    height = h;
    return layout;
  }

  function draw({ position, lamp, warmth, motion, zoom }: FilmState): void {
    if (!uniforms || gl.isContextLost()) return;
    const W = canvas.width;
    const H = canvas.height;
    const camera = zoomInto(layout, width, height, zoom);
    const scale = camera.mm * dpr;
    const cy = camera.cy * dpr;
    gl.viewport(0, 0, W, H);
    gl.disable(gl.SCISSOR_TEST);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    // only the band of the film and its light leak is shaded
    const half = BAND_MM * scale;
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(0, Math.max(0, Math.floor(H - cy - half)), W, Math.ceil(half * 2));
    gl.uniform2f(uniforms.uCanvas, W, H);
    gl.uniform1f(uniforms.uScale, scale);
    gl.uniform1f(uniforms.uCentre, cy);
    gl.uniform1f(uniforms.uPos, position);
    gl.uniform1f(uniforms.uLamp, lamp);
    gl.uniform1f(uniforms.uWarmth, warmth);
    gl.uniform1f(uniforms.uMotion, motion);
    gl.uniform1f(uniforms.uZoom, zoom);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  return mount() ? { mount, measure, draw } : null;
}
