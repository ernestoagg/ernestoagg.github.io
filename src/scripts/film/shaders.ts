/** Everything in millimetres of film. Colour = transmission (lamp behind) + reflection. */

export const VERTEX = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

export const FRAGMENT = `#version 300 es
precision highp float;
precision highp sampler2DArray;

uniform vec2 uCanvas;    // device px
uniform float uScale;   // device px per mm
uniform float uCentre;   // y of the film axis, px from the top
uniform float uLast;      // the last frame
uniform float uPos;      // frame under the lamp
uniform float uLamp;  // intensity
uniform float uWarmth;    // 1 = filament still cold
uniform float uMotion;      // 0 still, 1 running: the material shines more when moving
uniform float uZoom; // 0 the strip, 1 inside the photo
uniform sampler2DArray uPhotos;
uniform sampler2D uMarks;
out vec4 color;

const float PITCH = 71.1;
const vec2 FRAME = vec2(70.41, 52.63);
const float HALF_HEIGHT = 35.0;
const float PERF_PITCH = 4.74;
const vec2 PERF = vec2(0.99, 1.395);
const float PERF_Y = 29.105;
const float ROWS = 16.0;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), f.x), f.y);
}
float roundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
vec3 toLinear(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }
vec3 toScreen(vec3 c) { return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }

/* the condenser field: a spot slightly larger than a frame, fixed on the screen */
float lampField(vec2 p) {
  float d = length(p / vec2(43.5, 45.0));
  return exp(-0.8 * pow(d, 4.7)) + 0.0028 * exp(-d * 1.3);
}

/* the bare lamp, small, seen through a perforation: it falls off before the one lighting the copy */
float bareLamp(float x) {
  return 1.75 * exp(-pow(abs(x) / 33.0, 2.1)) + 0.0025;
}

void main() {
  vec2 px = vec2(gl_FragCoord.x, uCanvas.y - gl_FragCoord.y);
  vec2 p = vec2(px.x - uCanvas.x * 0.5, px.y - uCentre) / uScale;
  float u = p.x + uPos * PITCH;             // coordinate along the film
  vec2 filmPos = vec2(u, p.y);
  float aa = max(fwidth(p.x), 1e-4);       // mm per pixel
  float energy = min(uLamp * 2.0, 1.0);
  float dither = hash(px) + hash(px + 71.7) - 1.0;

  // when entering a photo the lamp grows until it lights it evenly
  float field = mix(lampField(p), 1.0, smoothstep(0.0, 0.7, uZoom));
  vec3 tint = mix(vec3(1.0, 0.76, 0.50), vec3(1.0, 0.955, 0.90), smoothstep(0.02, 0.75, field));
  tint = mix(tint, vec3(1.0, 0.58, 0.26), uWarmth);

  /* glow of the lamp from behind: only visible where there is no film */
  vec2 h = p / vec2(60.0, 54.0);
  float h2 = dot(h, h);
  vec3 halo = vec3(1.0, 0.88, 0.75) * uLamp * (0.0115 * exp(-h2 * 1.7) + 0.0022 * exp(-h2 * 0.55))
    * (1.0 - smoothstep(58.0, 76.0, abs(p.y)));

  float onFilm = clamp((HALF_HEIGHT - abs(p.y)) / aa + 0.5, 0.0, 1.0);
  if (abs(p.y) > HALF_HEIGHT + 1.0) {
    vec3 o = toScreen(halo);
    color = vec4(o + dither / 255.0 * min(o * 255.0, 1.0), 1.0);
    return;
  }

  /* perforations */
  float n = floor(u / PERF_PITCH);
  float ux = u - (n + 0.5) * PERF_PITCH;
  vec2 q = vec2(ux, abs(p.y) - PERF_Y);    // q.y < 0: side of the axis
  float sPerf = roundBox(q, PERF, 0.52);
  float hole = 1.0 - smoothstep(-aa * 0.9, aa * 0.9, sPerf);

  /* frame */
  float i = floor(u / PITCH + 0.5);
  vec2 f = vec2(u - i * PITCH, p.y);
  float sFrame = roundBox(f, FRAME * 0.5, 0.9 * (1.0 - smoothstep(0.0, 0.3, uZoom)));
  // the edge of the camera gate is not a razor cut
  float gate = 1.0 - smoothstep(-0.12 - aa * 0.5, 0.06 + aa * 0.5, sFrame);
  float exposed = step(0.0, i) * step(i, uLast);
  float layer = clamp(i, 0.0, uLast);

  /* light on each copy: full under the lamp; neighbours only get an even bounce that lets them be guessed whole */
  float neighbour = smoothstep(0.08, 0.92, abs(i - uPos));
  float bounce = 0.0080 * exp(-pow(max(abs(p.x) - 36.0, 0.0) / 62.0, 2.0));
  float L = mix(field, bounce, neighbour) * uLamp;
  vec3 light = tint * L;

  vec2 uv = clamp(f / FRAME + 0.5, 0.0, 1.0);
  vec2 dx = vec2(dFdx(p.x) / FRAME.x, 0.0) * 0.8;
  vec2 dy = vec2(0.0, -dFdy(p.y) / FRAME.y) * 0.8;
  vec3 s = textureGrad(uPhotos, vec3(uv, layer), dx, dy).rgb;
  vec3 raw = s;
  s = mix(s, s * s * (3.0 - 2.0 * s), 0.18);                 // print curve
  vec3 t = 0.0028 + toLinear(s) * 0.997;        // maximum density is not zero

  float grain = noise(filmPos * 6.5) + noise(filmPos * 11.0 + 17.0) - 1.0;
  t *= 1.0 + grain * 0.15;

  /* lengthwise scratches and dust, stuck to the film */
  float scratch = 0.0;
  for (int k = 0; k < 2; k++) {
    float band = k == 0 ? 0.83 : 1.9;
    float row = floor(p.y / band);
    float r = hash(vec2(row, 3.0 + float(k)));
    float scratchY = (row + 0.2 + 0.6 * hash(vec2(row, 9.0))) * band;
    float line = clamp(1.0 - abs(p.y - scratchY) / max(aa * 0.8, 0.035), 0.0, 1.0);
    float segment = smoothstep(0.62, 0.86, noise(vec2(u / (23.0 + 40.0 * r), row * 7.3 + float(k) * 31.0)));
    scratch += line * segment * step(0.72, r);
  }
  vec2 cell = floor(filmPos / 6.0);
  float speck = 0.0;
  if (hash(cell + 5.0) > 0.965) {
    vec2 c = (cell + 0.2 + 0.6 * vec2(hash(cell), hash(cell + 2.0))) * 6.0;
    float radius = 0.07 + 0.13 * hash(cell + 8.0);
    speck = clamp((radius - length((filmPos - c) * vec2(1.0, 1.4))) / aa + 0.5, 0.0, 1.0);
  }

  /* transmission */
  vec3 black = vec3(0.0022, 0.0019, 0.0017) * (1.0 + grain * 0.6);
  vec3 tr = mix(black, mix(black, t, exposed), gate);
  tr *= (1.0 - scratch * (0.14 + 0.14 * uMotion)) * (1.0 - speck * 0.75);
  vec3 c = tr * light * 1.12;
  c += scratch * light * (0.004 + 0.012 * uMotion);

  /* halation: highlights bleed, orange, through the base */
  if (exposed > 0.5) {
    vec3 b = toLinear(textureLod(uPhotos, vec3(uv, layer), 4.0).rgb) * 0.6 + toLinear(textureLod(uPhotos, vec3(uv, layer), 6.0).rgb) * 0.4;
    float highlight = max(dot(b, vec3(0.3, 0.55, 0.15)) - 0.14, 0.0);
    c += light * highlight * vec3(0.16, 0.058, 0.022) * exp(-max(sFrame, 0.0) / 0.9);
  }

  /* edge markings: latent image, barely developed */
  float strip = (abs(p.y) - 31.4) / 2.7;
  float row = mod(i + 8.0, 8.0) + (p.y > 0.0 ? 8.0 : 0.0);
  vec2 m = vec2(f.x / PITCH + 0.5, (row + clamp(p.y > 0.0 ? strip : 1.0 - strip, 0.02, 0.98)) / ROWS);
  float ink = textureGrad(uMarks, m, vec2(dFdx(p.x) / PITCH * 1.15, 0.0), vec2(0.0, dFdy(p.y) / 2.7 / ROWS * 1.15)).r;
  ink *= step(0.0, strip) * step(strip, 1.0);
  c += ink * field * uLamp * vec3(0.115, 0.058, 0.014) * (0.65 + 0.55 * noise(filmPos * 2.3) + grain * 0.5);

  /* reflection: satin base; the bow along the strip curves the shine and dims it towards the ends */
  float x2 = p.x * p.x / 14400.0;
  float bow = noise(vec2(u / 62.0, 0.5));
  float glossA = (p.y + 18.0 - bow * 10.0 - 7.0 * x2) / 8.5;
  float glossB = (p.y - 22.0 + bow * 7.0 + 4.0 * x2) / 4.5;
  float room = exp(-pow(p.x / (uCanvas.x / uScale * 0.55), 2.0));
  float satin = (exp(-glossA * glossA) + 0.4 * exp(-glossB * glossB)) * (0.3 + 0.7 * noise(vec2(u / 34.0, p.y / 60.0 + 4.0)));
  float ridges = exp(-pow((abs(p.x) - 98.0) / 26.0, 2.0));   // two wide reflections where the strip bows
  float surface = 0.8 + 0.4 * noise(vec2(u / 9.0, p.y * 5.0));
  vec3 refl = vec3(0.00062, 0.00066, 0.00076)
    + vec3(0.0021, 0.00225, 0.0026) * satin * surface * (0.45 + 0.55 * room) * (1.0 + 1.3 * uMotion)
    + vec3(0.0009, 0.00098, 0.00115) * ridges * surface * (0.6 + 0.4 * bow) * (1.0 + 0.8 * uMotion);
  refl += scratch * vec3(0.0021) * (0.3 + satin + 0.5 * ridges) * (1.0 + 5.0 * uMotion);
  refl += speck * 0.0012;
  c += refl * energy;

  /* the lamp shows through the hole: brighter towards the axis, with the unevenness of a diffuser */
  float heat = bareLamp(p.x);
  float own = 0.95 + 0.1 * hash(vec2(n, sign(p.y)));
  float relief = (1.0 - 0.15 * q.y / PERF.y) * (1.0 - 0.10 * q.x / PERF.x * sign(p.x)) * (0.94 + 0.12 * noise(filmPos * 2.2));
  vec3 lampColor = mix(vec3(1.0, 0.66, 0.36), vec3(1.0, 0.935, 0.855), smoothstep(0.08, 1.2, heat));
  lampColor = mix(lampColor, vec3(1.0, 0.55, 0.24), uWarmth);
  vec3 direct = lampColor * heat * uLamp * own * relief;
  // thickness of the base: the cut shows as an amber edge on the side facing away from the lamp
  vec2 cutOffset = vec2(-0.20 * clamp(p.x / 18.0, -1.0, 1.0), -0.17);
  float edge = smoothstep(-aa * 0.7, aa * 0.7, roundBox(q - cutOffset, PERF, 0.52));
  direct *= mix(vec3(1.0), vec3(0.50, 0.27, 0.11), edge);
  direct *= 1.0 - 0.2 * smoothstep(-0.45, 0.0, sPerf);
  c = mix(c, direct, hole);

  float outsideHole = 1.0 - hole;
  float d = max(sPerf, 0.0);
  float glow = heat * uLamp;
  float organic = 0.55 + 0.9 * noise(filmPos * 1.15 + 3.0);
  c += outsideHole * glow * organic * (exp(-d / 0.45) * vec3(0.040, 0.017, 0.008) + exp(-d / 1.9) * vec3(0.0075, 0.0034, 0.0017));
  c += outsideHole * exp(-abs(sPerf) / 0.12) * (vec3(0.022, 0.012, 0.006) * glow + vec3(0.001) * energy);

  /* film edge: no outline; it only lights up where the lamp grazes it */
  float filmEdge = clamp(1.0 - abs(abs(p.y) - (HALF_HEIGHT - 0.18)) / max(aa, 0.16), 0.0, 1.0);
  c += filmEdge * uLamp * exp(-pow(p.x / 30.0, 2.0)) * vec3(0.012, 0.0085, 0.006) * (0.7 + 0.6 * noise(vec2(u / 4.0, 1.0)));
  c = mix(halo, c, onFilm);

  /* soft shoulder, sRGB, and dithering only where there is light */
  vec3 k = vec3(0.74);
  c = mix(c, k + (1.0 - k) * (1.0 - exp(-(c - k) / (1.0 - k))), step(k, c));
  vec3 o = toScreen(c);
  o += dither / 255.0 * min(o * 255.0, 1.0);
  // inside, the copy becomes the photo as is: the same one that takes over from the canvas
  o = mix(o, raw, smoothstep(0.1, 0.75, uZoom) * gate * exposed * (1.0 - neighbour)); // only the one being opened
  color = vec4(o, 1.0);
}`;
