/** Todo en milímetros de película. Color = transmisión (lámpara detrás) + reflexión. */

export const VERTICE = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

export const FRAGMENTO = `#version 300 es
precision highp float;
precision highp sampler2DArray;

uniform vec2 uLienzo;    // px de dispositivo
uniform float uEscala;   // px de dispositivo por mm
uniform float uCentro;   // y del eje de la película, px desde arriba
uniform float uFin;      // el último fotograma
uniform float uPos;      // fotograma bajo la lámpara
uniform float uLampara;  // intensidad
uniform float uCalor;    // 1 = filamento aún frío
uniform float uMov;      // 0 quieta, 1 corriendo: el material brilla más al moverse
uniform float uApertura; // 0 la tira, 1 dentro de la foto
uniform sampler2DArray uFotos;
uniform sampler2D uMarcas;
out vec4 color;

const float PASO = 71.1;
const vec2 FOTO = vec2(70.41, 52.63);
const float MEDIO = 35.0;
const float PERF_PASO = 4.74;
const vec2 PERF = vec2(0.99, 1.395);
const float PERF_Y = 29.105;
const float FILAS = 16.0;

float azar(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float ruido(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(azar(i), azar(i + vec2(1, 0)), f.x), mix(azar(i + vec2(0, 1)), azar(i + 1.0), f.x), f.y);
}
float caja(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
vec3 lineal(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }
vec3 pantalla(vec3 c) { return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }

/* el campo del condensador: mancha algo mayor que un fotograma, fija en la pantalla */
float lampara(vec2 p) {
  float d = length(p / vec2(43.5, 45.0));
  return exp(-0.8 * pow(d, 4.7)) + 0.0028 * exp(-d * 1.3);
}

/* la lámpara desnuda, pequeña, vista a través de una perforación: cae antes que la que ilumina la copia */
float desnuda(float x) {
  return 1.75 * exp(-pow(abs(x) / 33.0, 2.1)) + 0.0025;
}

void main() {
  vec2 px = vec2(gl_FragCoord.x, uLienzo.y - gl_FragCoord.y);
  vec2 p = vec2(px.x - uLienzo.x * 0.5, px.y - uCentro) / uEscala;
  float u = p.x + uPos * PASO;             // coordenada sobre la película
  vec2 pel = vec2(u, p.y);
  float aa = max(fwidth(p.x), 1e-4);       // mm por píxel
  float energia = min(uLampara * 2.0, 1.0);
  float azarPx = azar(px) + azar(px + 71.7) - 1.0;

  // al entrar en una foto la lámpara crece hasta iluminarla por igual
  float campo = mix(lampara(p), 1.0, smoothstep(0.0, 0.7, uApertura));
  vec3 tinte = mix(vec3(1.0, 0.76, 0.50), vec3(1.0, 0.955, 0.90), smoothstep(0.02, 0.75, campo));
  tinte = mix(tinte, vec3(1.0, 0.58, 0.26), uCalor);

  /* resplandor de la lámpara por detrás: solo se ve donde no hay película */
  vec2 h = p / vec2(60.0, 54.0);
  float h2 = dot(h, h);
  vec3 halo = vec3(1.0, 0.88, 0.75) * uLampara * (0.0115 * exp(-h2 * 1.7) + 0.0022 * exp(-h2 * 0.55))
    * (1.0 - smoothstep(58.0, 76.0, abs(p.y)));

  float dentro = clamp((MEDIO - abs(p.y)) / aa + 0.5, 0.0, 1.0);
  if (abs(p.y) > MEDIO + 1.0) {
    vec3 o = pantalla(halo);
    color = vec4(o + azarPx / 255.0 * min(o * 255.0, 1.0), 1.0);
    return;
  }

  /* perforaciones */
  float n = floor(u / PERF_PASO);
  float ux = u - (n + 0.5) * PERF_PASO;
  vec2 q = vec2(ux, abs(p.y) - PERF_Y);    // q.y < 0: lado del eje
  float sPerf = caja(q, PERF, 0.52);
  float hueco = 1.0 - smoothstep(-aa * 0.9, aa * 0.9, sPerf);

  /* fotograma */
  float i = floor(u / PASO + 0.5);
  vec2 f = vec2(u - i * PASO, p.y);
  float sFoto = caja(f, FOTO * 0.5, 0.9 * (1.0 - smoothstep(0.0, 0.3, uApertura)));
  // el borde de la ventanilla de cámara no es un corte de cuchilla
  float ventana = 1.0 - smoothstep(-0.12 - aa * 0.5, 0.06 + aa * 0.5, sFoto);
  float revelada = step(0.0, i) * step(i, uFin);
  float capa = clamp(i, 0.0, uFin);

  /* luz que recibe cada copia: llena bajo la lámpara; las vecinas, solo un rebote parejo que deja adivinarlas enteras */
  float vecina = smoothstep(0.08, 0.92, abs(i - uPos));
  float rebote = 0.0080 * exp(-pow(max(abs(p.x) - 36.0, 0.0) / 62.0, 2.0));
  float L = mix(campo, rebote, vecina) * uLampara;
  vec3 luz = tinte * L;

  vec2 uv = clamp(f / FOTO + 0.5, 0.0, 1.0);
  vec2 dx = vec2(dFdx(p.x) / FOTO.x, 0.0) * 0.8;
  vec2 dy = vec2(0.0, -dFdy(p.y) / FOTO.y) * 0.8;
  vec3 s = textureGrad(uFotos, vec3(uv, capa), dx, dy).rgb;
  vec3 cruda = s;
  s = mix(s, s * s * (3.0 - 2.0 * s), 0.18);                 // curva de la copia
  vec3 t = 0.0028 + lineal(s) * 0.997;        // la densidad máxima no es cero

  float grano = ruido(pel * 6.5) + ruido(pel * 11.0 + 17.0) - 1.0;
  t *= 1.0 + grano * 0.15;

  /* rayas longitudinales y polvo, pegados a la película */
  float raya = 0.0;
  for (int k = 0; k < 2; k++) {
    float alto = k == 0 ? 0.83 : 1.9;
    float fila = floor(p.y / alto);
    float r = azar(vec2(fila, 3.0 + float(k)));
    float yr = (fila + 0.2 + 0.6 * azar(vec2(fila, 9.0))) * alto;
    float linea = clamp(1.0 - abs(p.y - yr) / max(aa * 0.8, 0.035), 0.0, 1.0);
    float tramo = smoothstep(0.62, 0.86, ruido(vec2(u / (23.0 + 40.0 * r), fila * 7.3 + float(k) * 31.0)));
    raya += linea * tramo * step(0.72, r);
  }
  vec2 celda = floor(pel / 6.0);
  float mota = 0.0;
  if (azar(celda + 5.0) > 0.965) {
    vec2 c = (celda + 0.2 + 0.6 * vec2(azar(celda), azar(celda + 2.0))) * 6.0;
    float rad = 0.07 + 0.13 * azar(celda + 8.0);
    mota = clamp((rad - length((pel - c) * vec2(1.0, 1.4))) / aa + 0.5, 0.0, 1.0);
  }

  /* transmisión */
  vec3 negro = vec3(0.0022, 0.0019, 0.0017) * (1.0 + grano * 0.6);
  vec3 tr = mix(negro, mix(negro, t, revelada), ventana);
  tr *= (1.0 - raya * (0.14 + 0.14 * uMov)) * (1.0 - mota * 0.75);
  vec3 c = tr * luz * 1.12;
  c += raya * luz * (0.004 + 0.012 * uMov);

  /* halación: las altas luces sangran, anaranjadas, a través de la base */
  if (revelada > 0.5) {
    vec3 b = lineal(textureLod(uFotos, vec3(uv, capa), 4.0).rgb) * 0.6 + lineal(textureLod(uFotos, vec3(uv, capa), 6.0).rgb) * 0.4;
    float alta = max(dot(b, vec3(0.3, 0.55, 0.15)) - 0.14, 0.0);
    c += luz * alta * vec3(0.16, 0.058, 0.022) * exp(-max(sFoto, 0.0) / 0.9);
  }

  /* marcas de borde: imagen latente, apenas revelada */
  float banda = (abs(p.y) - 31.4) / 2.7;
  float fila = mod(i + 8.0, 8.0) + (p.y > 0.0 ? 8.0 : 0.0);
  vec2 m = vec2(f.x / PASO + 0.5, (fila + clamp(p.y > 0.0 ? banda : 1.0 - banda, 0.02, 0.98)) / FILAS);
  float tinta = textureGrad(uMarcas, m, vec2(dFdx(p.x) / PASO * 1.15, 0.0), vec2(0.0, dFdy(p.y) / 2.7 / FILAS * 1.15)).r;
  tinta *= step(0.0, banda) * step(banda, 1.0);
  c += tinta * campo * uLampara * vec3(0.115, 0.058, 0.014) * (0.65 + 0.55 * ruido(pel * 2.3) + grano * 0.5);

  /* reflexión: base satinada; la comba a lo largo de la tira curva el brillo y lo apaga hacia los extremos */
  float x2 = p.x * p.x / 14400.0;
  float comba = ruido(vec2(u / 62.0, 0.5));
  float ya = (p.y + 18.0 - comba * 10.0 - 7.0 * x2) / 8.5;
  float yb = (p.y - 22.0 + comba * 7.0 + 4.0 * x2) / 4.5;
  float sala = exp(-pow(p.x / (uLienzo.x / uEscala * 0.55), 2.0));
  float satin = (exp(-ya * ya) + 0.4 * exp(-yb * yb)) * (0.3 + 0.7 * ruido(vec2(u / 34.0, p.y / 60.0 + 4.0)));
  float lomos = exp(-pow((abs(p.x) - 98.0) / 26.0, 2.0));   // dos reflejos anchos donde la tira se comba
  float textura = 0.8 + 0.4 * ruido(vec2(u / 9.0, p.y * 5.0));
  vec3 refl = vec3(0.00062, 0.00066, 0.00076)
    + vec3(0.0021, 0.00225, 0.0026) * satin * textura * (0.45 + 0.55 * sala) * (1.0 + 1.3 * uMov)
    + vec3(0.0009, 0.00098, 0.00115) * lomos * textura * (0.6 + 0.4 * comba) * (1.0 + 0.8 * uMov);
  refl += raya * vec3(0.0021) * (0.3 + satin + 0.5 * lomos) * (1.0 + 5.0 * uMov);
  refl += mota * 0.0012;
  c += refl * energia;

  /* a través del agujero se ve la lámpara: más viva hacia el eje y con la desigualdad de un difusor */
  float calor = desnuda(p.x);
  float propia = 0.95 + 0.1 * azar(vec2(n, sign(p.y)));
  float relieve = (1.0 - 0.15 * q.y / PERF.y) * (1.0 - 0.10 * q.x / PERF.x * sign(p.x)) * (0.94 + 0.12 * ruido(pel * 2.2));
  vec3 color_l = mix(vec3(1.0, 0.66, 0.36), vec3(1.0, 0.935, 0.855), smoothstep(0.08, 1.2, calor));
  color_l = mix(color_l, vec3(1.0, 0.55, 0.24), uCalor);
  vec3 directa = color_l * calor * uLampara * propia * relieve;
  // el grosor de la base: el corte se ve como un filo ámbar en el lado que mira hacia fuera de la lámpara
  vec2 corte = vec2(-0.20 * clamp(p.x / 18.0, -1.0, 1.0), -0.17);
  float filo = smoothstep(-aa * 0.7, aa * 0.7, caja(q - corte, PERF, 0.52));
  directa *= mix(vec3(1.0), vec3(0.50, 0.27, 0.11), filo);
  directa *= 1.0 - 0.2 * smoothstep(-0.45, 0.0, sPerf);
  c = mix(c, directa, hueco);

  float fuera_h = 1.0 - hueco;
  float d = max(sPerf, 0.0);
  float viva = calor * uLampara;
  float organica = 0.55 + 0.9 * ruido(pel * 1.15 + 3.0);
  c += fuera_h * viva * organica * (exp(-d / 0.45) * vec3(0.040, 0.017, 0.008) + exp(-d / 1.9) * vec3(0.0075, 0.0034, 0.0017));
  c += fuera_h * exp(-abs(sPerf) / 0.12) * (vec3(0.022, 0.012, 0.006) * viva + vec3(0.001) * energia);

  /* canto: sin filete; solo se enciende donde la lámpara lo roza */
  float canto = clamp(1.0 - abs(abs(p.y) - (MEDIO - 0.18)) / max(aa, 0.16), 0.0, 1.0);
  c += canto * uLampara * exp(-pow(p.x / 30.0, 2.0)) * vec3(0.012, 0.0085, 0.006) * (0.7 + 0.6 * ruido(vec2(u / 4.0, 1.0)));
  c = mix(halo, c, dentro);

  /* hombro suave, sRGB y tramado solo donde hay luz */
  vec3 k = vec3(0.74);
  c = mix(c, k + (1.0 - k) * (1.0 - exp(-(c - k) / (1.0 - k))), step(k, c));
  vec3 o = pantalla(c);
  o += azarPx / 255.0 * min(o * 255.0, 1.0);
  // dentro, la copia pasa a ser la foto tal cual: la misma que releva al lienzo
  o = mix(o, cruda, smoothstep(0.1, 0.75, uApertura) * ventana * revelada * (1.0 - vecina)); // solo la que se abre
  color = vec4(o, 1.0);
}`;
