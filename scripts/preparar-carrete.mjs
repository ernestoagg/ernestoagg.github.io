/** Prepara las copias del carrete (src/assets/carrete/) desde ../carrete-fuentes (que no se tocan): encuadre, limpieza y etalonaje. */
import { existsSync } from 'node:fs';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const fuentes = fileURLToPath(new URL('../../carrete-fuentes/', import.meta.url));
const destino = fileURLToPath(new URL('../src/assets/carrete/', import.meta.url));
const W = 1600;
const H = 1196;
/* con un nombre (node scripts/preparar-carrete.mjs infraestudio) solo se rehace lo de ese proyecto */
const solo = process.argv[2];

/* Las coordenadas están medidas sobre la foto reducida a 1600 px de ancho. */
const fotos = {
  // la portada: el Malecón al atardecer (intro/FUENTES.txt), a todo el alto
  titulo: { archivo: 'intro/malecon', caja: { cx: 938, y: 0, alto: 900 }, gamma: 1, hombro: 0.86 },
  nuxxo: {
    // coche en el eje, aire arriba
    caja: { cx: 806, y: 0, alto: 697 },
    gamma: 0.94,
    hombro: 0.86,
    // matrícula entera y los dos rótulos
    borrar: [
      { x: 752, y: 443, w: 117, h: 63 },
      { x: 712, y: 368, w: 198, h: 20, soloClaro: 26 },
      { x: 758, y: 386, w: 106, h: 17, soloClaro: 22 },
    ],
  },
  nido: { caja: { cx: 806, y: 0, alto: 1068 }, gamma: 1.08, hombro: 0.62 },
  acm: { caja: { cx: 804, y: 528, alto: 668 }, gamma: 0.9, hombro: 0.86 },
  contacto: { caja: { cx: 796.5, y: 62, alto: 860 }, gamma: 0.84, hombro: 0.74 },
  // patio terracota: entran enteros el óvalo de cielo y la escalera; el hombro alto guarda las nubes
  infraestudio: { caja: { cx: 780, y: 0, alto: 1067 }, gamma: 1.08, hombro: 0.74 },
  // obreros al atardecer (timegen/FUENTES.txt): el cielo rosado se apaga y se vuelve de poniente
  timegen: { archivo: 'timegen/obra', caja: { cx: 870, y: 84, alto: 850 }, gamma: 0.96, hombro: 0.72, cielo: true },
};

/** El cielo casi liso baja de luz: azul apagado arriba y ámbar junto a la obra. Las siluetas no se tocan. */
function atardecer(px, w, h) {
  for (let y = 0; y < h; y++) {
    const t = entre(y / h, 0.02, 0.68);
    const tono = [0.34 + 0.52 * t, 0.33 + 0.14 * t, 0.43 - 0.14 * t];
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 3;
      const claro = (0.21 * px[i] + 0.72 * px[i + 1] + 0.07 * px[i + 2]) / 255;
      const k = entre(claro, 0.16, 0.66);
      for (let n = 0; n < 3; n++) px[i + n] = Math.round(px[i + n] * (1 - k) + Math.min(255, tono[n] * claro * 255 * 1.32) * k);
    }
  }
}

/** Rellena los píxeles marcados difundiendo el color de su contorno y devuelve algo de grano. */
function rellenar(px, ancho, alto, zona, k) {
  const x0 = Math.round(zona.x * k);
  const y0 = Math.round(zona.y * k);
  const w = Math.round(zona.w * k);
  const h = Math.round(zona.h * k);
  const luz = (i) => 0.3 * px[i] + 0.55 * px[i + 1] + 0.15 * px[i + 2];
  const marca = new Uint8Array(w * h);
  if (zona.soloClaro) {
    // solo las letras: lo que destaca sobre la mediana de su fila, algo dilatado
    const grueso = Math.ceil(2 * k);
    for (let y = 0; y < h; y++) {
      const fila = Array.from({ length: w }, (_, x) => luz(((y0 + y) * ancho + x0 + x) * 3)).sort((a, b) => a - b);
      const base = fila[Math.floor(w * 0.3)];
      for (let x = 0; x < w; x++) {
        if (luz(((y0 + y) * ancho + x0 + x) * 3) - base < zona.soloClaro) continue;
        for (let dy = -grueso; dy <= grueso; dy++)
          for (let dx = -grueso; dx <= grueso; dx++) {
            const a = x + dx;
            const b = y + dy;
            if (a > 0 && b > 0 && a < w - 1 && b < h - 1) marca[b * w + a] = 1;
          }
      }
    }
  } else for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) marca[y * w + x] = 1;

  const i = (x, y) => ((y0 + y) * ancho + x0 + x) * 3;
  // arranque: interpolación entre los bordes; luego, relajación hasta que no se vea costura
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!marca[y * w + x]) continue;
      let l = x;
      let r = x;
      while (l > 0 && marca[y * w + l]) l--;
      while (r < w - 1 && marca[y * w + r]) r++;
      for (let c = 0; c < 3; c++) px[i(x, y) + c] = px[i(l, y) + c] + ((px[i(r, y) + c] - px[i(l, y) + c]) * (x - l)) / Math.max(1, r - l);
    }
  }
  const tmp = Float32Array.from({ length: w * h * 3 }, (_, n) => px[i((n / 3) % w | 0, (n / 3 / w) | 0) + (n % 3)]);
  for (let vuelta = 0; vuelta < 900; vuelta++) {
    for (let y = 1; y < h - 1; y++)
      for (let x = 1; x < w - 1; x++) {
        if (!marca[y * w + x]) continue;
        const n = (y * w + x) * 3;
        for (let c = 0; c < 3; c++) tmp[n + c] += 1.8 * ((tmp[n - 3 + c] + tmp[n + 3 + c] + tmp[n - w * 3 + c] + tmp[n + w * 3 + c]) / 4 - tmp[n + c]);
      }
  }
  let s = 7;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (!marca[y * w + x]) continue;
      s = (s * 16807) % 2147483647;
      const grano = (s / 2147483647 - 0.5) * 5;
      for (let c = 0; c < 3; c++) px[i(x, y) + c] = Math.max(0, Math.min(255, tmp[(y * w + x) * 3 + c] + grano));
    }
  return { left: x0, top: y0, width: w, height: h };
}

/** La misma copia de cine para las cuatro: negros hondos, altas luces con hombro, sombras frías y luces cálidas. */
function etalonar(px, { gamma, hombro }) {
  for (let i = 0; i < px.length; i += 3) {
    const c = [0, 1, 2].map((n) => (px[i + n] / 255) ** gamma);
    const y = 0.21 * c[0] + 0.72 * c[1] + 0.07 * c[2];
    const tinte = [1 - 0.025 * (1 - y) + 0.022 * y, 1, 1 + 0.028 * (1 - y) - 0.04 * y];
    for (let n = 0; n < 3; n++) {
      let v = y + (c[n] - y) * 0.92;
      v += 0.22 * (v * v * (3 - 2 * v) - v);
      if (v > hombro) v = hombro + (1 - hombro) * 0.72 * (1 - Math.exp(-(v - hombro) / (1 - hombro)));
      px[i + n] = Math.max(0, Math.min(255, Math.round(v * tinte[n] * 255)));
    }
  }
}

/** Borra matrículas, rótulos y marcas, e iguala la textura alrededor. */
async function limpiar(data, info, zonas = []) {
  const raw = { width: info.width, height: info.height, channels: 3 };
  const k = info.width / 1600;
  for (const zona of zonas) {
    const r = rellenar(data, info.width, info.height, zona, k);
    // un desenfoque leve sobre la zona y su entorno inmediato iguala la textura
    const margen = Math.round(2 * k);
    const caja = { left: r.left - margen, top: r.top - margen, width: r.width + margen * 2, height: r.height + margen * 2 };
    const suave = await sharp(data, { raw }).extract(caja).blur(1.1 * k).raw().toBuffer();
    for (let y = 0; y < caja.height; y++)
      for (let x = 0; x < caja.width; x++) {
        const peso = Math.min(1, Math.min(x, y, caja.width - 1 - x, caja.height - 1 - y) / (margen * 2));
        for (let c = 0; c < 3; c++) {
          const a = ((caja.top + y) * info.width + caja.left + x) * 3 + c;
          data[a] = Math.round(data[a] + (suave[(y * caja.width + x) * 3 + c] - data[a]) * peso);
        }
      }
  }
}

for (const [nombre, f] of Object.entries(fotos)) {
  if (solo && nombre !== solo) continue;
  const { data, info } = await sharp(`${fuentes}${f.archivo ?? nombre}.jpg`).rotate().toColourspace('srgb').removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const raw = { width: info.width, height: info.height, channels: 3 };
  const k = info.width / 1600;
  await limpiar(data, info, f.borrar);
  const alto = Math.min(info.height, Math.round(f.caja.alto * k));
  const ancho = Math.round((alto * W) / H);
  const caja = {
    left: Math.max(0, Math.min(info.width - ancho, Math.round(f.caja.cx * k - ancho / 2))),
    top: Math.max(0, Math.min(info.height - alto, Math.round(f.caja.y * k))),
    width: ancho,
    height: alto,
  };
  /** Mismo retoque, encuadre y etalonaje a cualquier tamaño. */
  const copia = async (w, h) => {
    const px = await sharp(data, { raw }).extract(caja).resize(w, h).raw().toBuffer();
    if (f.cielo) atardecer(px, w, h);
    etalonar(px, f);
    return px;
  };
  // sharp no copia metadatos: sale sin EXIF
  const pequena = await copia(W, H);
  await sharp(pequena, { raw: { width: W, height: H, channels: 3 } }).jpeg({ quality: 90, mozjpeg: true }).toFile(`${destino}${nombre}.jpg`);
  console.log(nombre, caja);
  if (nombre === 'nuxxo') await dentroDeNuxxo(await copia(2800, 2092), 2800, 2092);
  if (nombre === 'nido') await dentroDeNido(await copia(2800, 2092), 2800, 2092);
  // la foto de ACM es pequeña (1117 px de encuadre): a 2x y no más, con un enfoque leve
  if (nombre === 'acm') await dentroDeAcm(await copia(2234, 1670), 2234, 1670);
  if (nombre === 'timegen') await dentroDeTimegen(await copia(2100, 1570), 2100, 1570);
  if (nombre === 'infraestudio') {
    await dentroDeInfraestudio(await copia(2234, 1670), 2234, 1670);
    await capturasDeInfraestudio();
  }
  // la portada llena la pantalla y contacto se acerca casi al doble: todos los píxeles del encuadre original, sin ampliar
  if (nombre === 'titulo' || nombre === 'contacto') {
    const [w, h] = [caja.width, caja.height];
    await sharp(await copia(w, h), { raw: { width: w, height: h, channels: 3 } }).jpeg({ quality: 82, mozjpeg: true }).toFile(`${destino}${nombre}-grande.jpg`);
  }
}

/** Lo que se ve al abrir Nuxxo: la foto en alta y su fondo en penumbra. */
async function dentroDeNuxxo(px, w, h) {
  const raw = { width: w, height: h, channels: 3 };
  await sharp(px, { raw }).jpeg({ quality: 88, mozjpeg: true }).toFile(`${destino}nuxxo-grande.jpg`);

  // lo único encendido son los pilotos: su núcleo, y nada del resplandor rojo que tienen alrededor
  await penumbra(px, w, h, 'nuxxo-luz', {
    rojez: 0.82,
    color: [0.72, 0.12, 0.1],
    encendido(c, x, y) {
      const dentro = Math.abs(x - 0.5) < 0.25 && y > 0.44 && y < 0.6;
      return dentro ? entre(c[0], 0.86, 0.98) * entre(c[1], 0.32, 0.62) : 0;
    },
  });
}

/** Lo que se ve al abrir Nido: la foto en alta y la calle en penumbra, con el sol como única luz. */
async function dentroDeNido(px, w, h) {
  await sharp(px, { raw: { width: w, height: h, channels: 3 } }).jpeg({ quality: 88, mozjpeg: true }).toFile(`${destino}nido-grande.jpg`);
  await penumbra(px, w, h, 'nido-luz', {
    rojez: 0,
    color: [0.62, 0.4, 0.2],
    encendido(c, x, y) {
      const claro = 0.21 * c[0] + 0.72 * c[1] + 0.07 * c[2];
      const cerca = 1 - entre(Math.hypot((x - 0.265) * 1.34, y - 0.57), 0.02, 0.2);
      return cerca * entre(claro, 0.66, 0.9);
    },
  });
}

/** Lo que se ve al abrir ACM: la casa al anochecer y la misma en penumbra, con las ventanas encendidas. */
async function dentroDeAcm(px, w, h) {
  await sharp(px, { raw: { width: w, height: h, channels: 3 } }).sharpen({ sigma: 0.8, m1: 0.4, m2: 1 }).jpeg({ quality: 90, mozjpeg: true }).toFile(`${destino}acm-grande.jpg`);
  await penumbra(px, w, h, 'acm-luz', {
    rojez: 0,
    color: [0.86, 0.6, 0.3],
    // el azul del anochecer tiene que seguir ahí: la penumbra es la mitad de honda
    nivel: 0.42,
    encendido(c, x, y) {
      const dentro = x > 0.14 && x < 0.8 && y > 0.58 && y < 0.83;
      return dentro ? entre(c[0] - c[2], 0.2, 0.45) * entre(c[0], 0.55, 0.85) : 0;
    },
  });
}

/** Lo que se ve al abrir TimeGen: la obra y dos penumbras, la del poniente y la del mediodía, que se funden con la jornada. */
async function dentroDeTimegen(px, w, h) {
  await sharp(px, { raw: { width: w, height: h, channels: 3 } }).jpeg({ quality: 86, mozjpeg: true }).toFile(`${destino}timegen-grande.jpg`);
  const cielo = (c, x, y) => {
    const claro = 0.21 * c[0] + 0.72 * c[1] + 0.07 * c[2];
    return entre(claro, 0.2, 0.5) * (1 - entre(y, 0.68, 0.86));
  };
  await penumbra(px, w, h, 'timegen-luz', { rojez: 0, color: [0.32, 0.193, 0.115], nivel: 0.2, encendido: cielo });
  await penumbra(px, w, h, 'timegen-dia', { rojez: 0.6, color: [0.123, 0.205, 0.32], nivel: 0.24, encendido: cielo });
}

/** Lo que se ve al abrir Infraestudio: el patio en alta y en penumbra, con el cielo del óvalo apenas azul. */
async function dentroDeInfraestudio(px, w, h) {
  await sharp(px, { raw: { width: w, height: h, channels: 3 } }).jpeg({ quality: 88, mozjpeg: true }).toFile(`${destino}infra-grande.jpg`);
  await penumbra(px, w, h, 'infra-luz', {
    rojez: 0,
    color: [0.1, 0.12, 0.17],
    nivel: 0.3,
    encendido(c, x, y) {
      const dentro = x > 0.1 && x < 0.8 && y < 0.66;
      return dentro ? entre(c[2] - c[0], -0.02, 0.06) * entre(c[2], 0.6, 0.8) : 0;
    },
  });
}

/*
 * Infraestudio: capturas reales (infra-capturas/, la web a 2880 x 1800 y el teléfono a 1206 x 2622). Nada de filtros:
 * solo cambian de tamaño. Las páginas que se deslizan salen enteras y, en el portátil, lo que queda fijo (logo, menú y
 * selector de idioma) se recorta aparte, sin fondo.
 */
async function capturasDeInfraestudio() {
  const de = (n) => sharp(`${fuentes}infra-capturas/${n}.png`).removeAlpha();
  const guarda = async (img, nombre, q = 86) => {
    const info = await img.webp({ quality: q, effort: 6, smartSubsample: true }).toFile(`${destino}infra-${nombre}.webp`);
    console.log(`infra-${nombre}.webp`, info.width, info.height, info.size);
  };
  for (const n of ['01-web-lista', '02-orden', '03a-orden-posicion', '03-orden-movido', '04-orden-guardado', '05-web-lista-nueva', '06-web-detalle', '09-editor-galeria', '10-editor-collage', '10b-editor-acciones', '11-vista-previa', '11b-vista-previa', '13-publicado'])
    await guarda(de(`${n}-1440`).resize(2160), `web-${n.split('-')[0]}`);
  for (const n of ['01-web-lista', '02b-orden-fila', '03a-orden-posicion', '03-orden-movido', '03b-orden-guardar', '04-orden-guardado', '05-web-lista-nueva', '09-editor-galeria', '10-editor-collage', '10b-editor-acciones', '11-vista-previa', '13-publicado'])
    await guarda(de(`${n}-402`), `movil-${n.split('-')[0]}`, 84);
  for (const n of ['06-web-detalle', '14-web-detalle-nuevo']) await guarda(de(`${n}-entera-402`), `movil-${n.split('-')[0]}-larga`, 84);

  /* la página nueva del portátil: el contenido entero, sin lo fijo, y lo fijo solo */
  const entera = await de('14-web-detalle-nuevo-entera-1440').raw().toBuffer({ resolveWithObject: true });
  const { width: W, height: H } = entera.info;
  const fondo = [...entera.data.subarray((1000 * W + 10) * 3, (1000 * W + 10) * 3 + 3)];
  const fijo = Buffer.alloc(W * 1800 * 4);
  const contenido = Buffer.from(entera.data);
  /* [x, y, ancho, alto] en puntos: logo, menú y selector de idioma */
  for (const [x, y, w, h] of [[70, 20, 150, 148], [286, 76, 868, 36], [70, 840, 62, 36]].map((r) => r.map((v) => v * 2))) {
    const lejos = (i, j) => Math.max(...fondo.map((c, k) => Math.abs(entera.data[((y + j) * W + x + i) * 3 + k] - c)));
    // desde el borde se vacía el fondo; lo encerrado (el texto blanco sobre negro) se queda opaco
    const fuera = new Uint8Array(w * h);
    const cola = [];
    const mira = (i, j) => {
      if (i < 0 || j < 0 || i >= w || j >= h || fuera[j * w + i] || lejos(i, j) > 6) return;
      fuera[j * w + i] = 1;
      cola.push([i, j]);
    };
    for (let i = 0; i < w; i++) mira(i, 0), mira(i, h - 1);
    for (let j = 0; j < h; j++) mira(0, j), mira(w - 1, j);
    while (cola.length) {
      const [i, j] = cola.pop();
      mira(i + 1, j), mira(i - 1, j), mira(i, j + 1), mira(i, j - 1);
    }
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const n = (y + j) * W + x + i;
        if (!fuera[j * w + i]) {
          entera.data.copy(fijo, n * 4, n * 3, n * 3 + 3);
          fijo[n * 4 + 3] = 255;
        }
        fondo.forEach((c, k) => (contenido[n * 3 + k] = c));
      }
  }
  const raw = { width: W, height: H, channels: 3 };
  await guarda(sharp(await sharp(contenido, { raw }).png().toBuffer()).resize(2160), 'web-14-larga');
  await guarda(sharp(await sharp(fijo, { raw: { width: W, height: 1800, channels: 4 } }).png().toBuffer()).resize(2160), 'web-14-fijo', 92);
}

/*
 * El mapa del fichaje de TimeGen: calles de OpenStreetMap (nido-calles) de una zona sin mar, sin rótulos, y el
 * camino por ellas que recorre el punto azul hasta la obra. 390 x 350 puntos.
 */
async function mapaDeFichaje() {
  const { elements } = JSON.parse(await readFile(`${fuentes}nido-calles/calles.json`, 'utf8'));
  const [W, H, LON, LAT, PX] = [390, 350, -82.3965, 23.1165, 52000]; // px por grado
  const plano = (q) => [(q.lon - LON) * PX * Math.cos((LAT * Math.PI) / 180) + W / 2, (LAT - q.lat) * PX + H * 0.46];
  const vias = elements.map((v) => ({ principal: ['motorway', 'trunk', 'primary', 'secondary', 'tertiary'].includes(v.tags?.highway), ps: v.geometry.map(plano) })).filter((v) => v.ps.some(([x, y]) => x > -40 && x < W + 40 && y > -40 && y < H + 40));
  const d = (lista) => lista.map((v) => `M${v.ps.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('L')}`).join('');
  const menores = d(vias.filter((v) => !v.principal));
  const principales = d(vias.filter((v) => v.principal));
  await writeFile(
    `${destino}timegen-mapa.svg`,
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="#f3f2f4"/>` +
      `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path stroke="#d8dbe3" stroke-width="5" d="${menores}"/><path stroke="#d8dbe3" stroke-width="12" d="${principales}"/><path stroke="#fff" stroke-width="9" d="${principales}"/></g></svg>`,
  );
  // el camino más corto por las calles, de abajo a la izquierda hasta el centro (Dijkstra)
  const clave = (p) => `${Math.round(p[0])},${Math.round(p[1])}`;
  const nudos = new Map();
  for (const v of vias)
    for (let i = 0; i < v.ps.length; i++) {
      const k = clave(v.ps[i]);
      if (!nudos.has(k)) nudos.set(k, { p: v.ps[i], v: [] });
      if (i) {
        const a = clave(v.ps[i - 1]);
        nudos.get(a).v.push(k);
        nudos.get(k).v.push(a);
      }
    }
  const cerca = ([x, y]) => [...nudos].reduce((m, [k, n]) => (Math.hypot(n.p[0] - x, n.p[1] - y) < m[1] ? [k, Math.hypot(n.p[0] - x, n.p[1] - y)] : m), ['', Infinity])[0];
  const [de, a] = [cerca([58, 292]), cerca([214, 150])];
  const coste = new Map([[de, 0]]);
  const viene = new Map();
  const pendientes = new Set([de]);
  while (pendientes.size) {
    const k = [...pendientes].reduce((m, x) => (coste.get(x) < coste.get(m) ? x : m));
    if (k === a) break;
    pendientes.delete(k);
    for (const v of nudos.get(k).v) {
      const c = coste.get(k) + Math.hypot(nudos.get(v).p[0] - nudos.get(k).p[0], nudos.get(v).p[1] - nudos.get(k).p[1]);
      if (c < (coste.get(v) ?? Infinity)) {
        coste.set(v, c);
        viene.set(v, k);
        pendientes.add(v);
      }
    }
  }
  if (!viene.has(a)) throw new Error('el mapa de fichaje no tiene camino hasta la obra');
  const camino = [a];
  while (camino[0] !== de) camino.unshift(viene.get(camino[0]));
  await writeFile(`${destino}timegen-camino.json`, `${JSON.stringify(camino.map((k) => nudos.get(k).p.map((v) => Math.round(v * 10) / 10)))}\n`);
  console.log('timegen-mapa.svg, camino de', camino.length, 'puntos');
}
if (solo) process.exit();
await mapaDeFichaje();

function entre(v, a, b) {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/**
 * El fondo tras el aparato: la misma foto, muy subexpuesta y desenfocada como con un objetivo
 * (media sobre un disco, en luz lineal). Solo queda encendido lo que diga `encendido`.
 */
async function penumbra(px, w, h, nombre, { rojez: quita, color, encendido, nivel = 0.2 }) {
  const lw = 1400;
  const lh = Math.round((lw * h) / w);
  const chica = await sharp(px, { raw: { width: w, height: h, channels: 3 } }).resize(lw, lh).raw().toBuffer();
  const lineal = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const pantalla = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
  const escena = new Float32Array(chica.length);
  for (let y = 0; y < lh; y++)
    for (let x = 0; x < lw; x++) {
      const i = (y * lw + x) * 3;
      const c = [chica[i] / 255, chica[i + 1] / 255, chica[i + 2] / 255];
      const luzPropia = encendido(c, x / lw, y / lh);
      const gris = 0.21 * c[0] + 0.72 * c[1] + 0.07 * c[2];
      const rojez = Math.max(0, c[0] - Math.max(c[1], c[2]));
      for (let n = 0; n < 3; n++) {
        let v = n === 0 ? c[0] - rojez * quita : c[n];
        v = lineal(v + (gris - v) * 0.25);
        // penumbra con hombro: el cielo y los faroles no compiten
        const sombra = (v * nivel) / (1 + v * 3.2);
        escena[i + n] = sombra * (1 - luzPropia) + lineal(c[n]) * color[n] * luzPropia;
      }
    }
  // desenfoque de disco, fila a fila con sumas acumuladas
  const radio = 9;
  const acum = new Float64Array((lw + 1) * lh * 3);
  for (let y = 0; y < lh; y++)
    for (let x = 0; x < lw; x++)
      for (let n = 0; n < 3; n++) acum[(y * (lw + 1) + x + 1) * 3 + n] = acum[(y * (lw + 1) + x) * 3 + n] + escena[(y * lw + x) * 3 + n];
  const medias = Array.from({ length: radio * 2 + 1 }, (_, k) => Math.floor(Math.sqrt((radio + 0.5) ** 2 - (k - radio) ** 2)));
  const luz = Buffer.alloc(chica.length);
  let s = 11;
  for (let y = 0; y < lh; y++)
    for (let x = 0; x < lw; x++) {
      // los bordes se van a negro: la foto puede desplazarse sin que se note dónde acaba
      const marco = entre(x / lw, 0, 0.16) * entre(1 - x / lw, 0, 0.3) * entre(y / lh, 0, 0.26) * entre(1 - y / lh, 0, 0.24);
      s = (s * 16807) % 2147483647;
      const trama = (s / 2147483647 - 0.5) * 1.6;
      let cuenta = 0;
      const suma = [0, 0, 0];
      for (let k = 0; k <= radio * 2; k++) {
        const fila = Math.max(0, Math.min(lh - 1, y + k - radio));
        const a = Math.max(0, x - medias[k]);
        const b = Math.min(lw, x + medias[k] + 1);
        cuenta += b - a;
        for (let n = 0; n < 3; n++) suma[n] += acum[(fila * (lw + 1) + b) * 3 + n] - acum[(fila * (lw + 1) + a) * 3 + n];
      }
      for (let n = 0; n < 3; n++) {
        const v = pantalla((suma[n] / cuenta) * marco) * 255;
        luz[(y * lw + x) * 3 + n] = Math.max(0, Math.min(255, Math.round(v + trama * Math.min(1, v / 4))));
      }
    }
  await sharp(luz, { raw: { width: lw, height: lh, channels: 3 } }).jpeg({ quality: 95, chromaSubsampling: '4:4:4' }).toFile(`${destino}${nombre}.jpg`);
}

/* Nuxxo: capturas reales. La app a 1206 x 2622 (402 x 874 puntos a 3x) y la web a 2880 x 1800 (1440 x 900 a 2x). */
const capturas = `${fuentes}nuxxo-capturas/`;
/* Las de otro idioma van en nuxxo-capturas/<idioma>/ con el mismo nombre; la que falte se toma de la española. */
/*
 * Cuánto bajan las capturas largas del recorrido, en puntos: la reserva hasta el resumen de precios y hasta las casillas
 * (ahí coincide con r10b); la ficha, hasta las fechas (coincide al píxel con r01); el detalle de la renta hasta «Pagos» (coincide con e09-detalle-bajado).
 */
const LARGAS = { es: { ficha: 1127.33, resumen: 1110, acuerdos: 1529, pagos: 682 }, en: { ficha: 1127.33, resumen: 1124, acuerdos: 1549, pagos: 682 } };
/* las pantallas del recorrido (capturas/flujo/); las hojas inferiores, además, se miden */
const FLUJO = ['r02-calendario-vacio', 'r03-calendario-inicio', 'r04-calendario-rango', 'r05-ficha-con-fechas', 'r10b-booking-acuerdos-sin-marcar', 'r11-firma-vacia', 'r12-firma', 'r15-pagado', 'e03-detalle', 'e04-cambiar', 'e05-calendario-antes', 'e06-calendario-despues', 'e07-diferencia', 'e08-detalle-extendida', 'e10-pagos', 'a01-detalle', 'a02-cambiar', 'a03-autos', 'a04-auto-elegido', 'a06-detalle-cambiada', 'a06b-detalle-cambiada-sin-toast', 'a07-ingresos'];
const INFERIORES = ['r11-firma-vacia', 'r12-firma', 'e04-cambiar', 'e07-diferencia', 'a02-cambiar'];
const medidas = {};
for (const idioma of ['es', 'en']) {
  /** un trozo de una captura: desde la fila `de`, `alto` filas, a todo lo ancho o entre `x` y `x + ancho` */
  const trozo = async (nombre, de, alto, x = 0, ancho) => {
    // las del recorrido llevan el idioma dentro: flujo/<idioma>/
    const suya = nombre.startsWith('flujo/') ? nombre.replace('flujo/', `flujo/${idioma}/`) : `${idioma}/${nombre}`;
    const propia = idioma !== 'es' && existsSync(`${capturas}${suya}.png`);
    const img = sharp(`${capturas}${propia ? suya : nombre}.png`).removeAlpha();
    const w = ancho ?? (await img.metadata()).width - x;
    return { input: await img.extract({ left: x, top: de, width: w, height: alto }).png().toBuffer(), left: x, alto, propia };
  };
  /** apila los trozos en un lienzo, lo reduce a `salida` px de ancho y lo guarda */
  const guardar = async (nombre, ancho, alto, piezas, salida = ancho, sinEstado = false) => {
    const carpeta = idioma === 'es' ? destino : `${destino}${idioma}/`;
    // en otro idioma solo se escribe lo que sale de una captura suya
    if (idioma !== 'es' && !piezas.some(([p]) => p.propia)) return rm(`${carpeta}nuxxo-${nombre}.webp`, { force: true });
    await mkdir(carpeta, { recursive: true });
    const capas = piezas.map(([p, top]) => ({ input: p.input, left: p.left, top }));
    if (sinEstado) {
      // la hora y la batería las pone Nuxxo.astro, quietas, encima de todo: aquí su franja queda lisa
      const [r, g, b] = await sharp(piezas[0][0].input).extract({ left: 6, top: 6, width: 1, height: 1 }).raw().toBuffer();
      capas.push({ input: { create: { width: ancho, height: 150, channels: 3, background: { r, g, b } } }, left: 0, top: 0 });
    }
    const junto = await sharp({ create: { width: ancho, height: alto, channels: 3, background: '#161616' } })
      .composite(capas)
      .png()
      .toBuffer();
    await sharp(junto)
      .resize(salida)
      .webp({ quality: 90, effort: 6, smartSubsample: true })
      .toFile(`${carpeta}nuxxo-${nombre}.webp`);
    console.log(`${idioma} nuxxo-${nombre}.webp`, salida, Math.round((alto * salida) / ancho));
  };

  await guardar('app-explora', 1206, 2622, [[await trozo('app-explora', 0, 2622), 0]], 1206, true);

  /* El recorrido, a 804 px de ancho (2x): el teléfono no pasa de 2,4 px por punto. */
  const sufijo = idioma === 'es' || !existsSync(`${capturas}flujo/${idioma}/toques.json`) ? '' : `${idioma}/`;
  const alto = async (n) => (await sharp(`${capturas}flujo/${sufijo}${n}.png`).metadata()).height;
  for (const n of FLUJO) await guardar(`f-${n.split('-')[0]}`, 1206, 2622, [[await trozo(`flujo/${n}`, 0, 2622), 0]], 804, true);
  const largas = {};
  for (const [n, fichero] of [['x01', 'x01-ficha-larga'], ['r09', 'r09-booking-larga'], ['e09', 'e09-larga']]) {
    largas[n] = (await alto(fichero)) / 3;
    await guardar(`f-${n}-larga`, 1206, await alto(fichero), [[await trozo(`flujo/${fichero}`, 0, await alto(fichero)), 0]], 804);
  }
  /* la ficha: la barra sin título, la que ya lo lleva (lo alto de r01) y la del precio */
  await guardar('f-x01-arriba', 1206, 354, [[await trozo('flujo/x01-ficha-barra-arriba', 0, 354), 0]], 804, true);
  await guardar('f-x01-titulo', 1206, 354, [[await trozo('flujo/r01-ficha-fechas', 0, 354), 0]], 804, true);
  await guardar('f-x01-abajo', 1206, 354, [[await trozo('flujo/x01-ficha-barra-abajo', 0, 354), 0]], 804);
  await guardar('f-r09-arriba', 1206, 354, [[await trozo('flujo/r09-booking-barra-arriba', 0, 354), 0]], 804, true);
  await guardar('f-r09-abajo', 1206, 330, [[await trozo('flujo/r09-booking-barra-abajo', 0, 330), 0]], 804);
  await guardar('f-e09-arriba', 1206, 354, [[await trozo('flujo/e09-barra-arriba', 0, 354), 0]], 804, true);

  /* dónde empieza cada hoja inferior: desde abajo, la primera fila que ya es el fondo oscurecido */
  const hojas = {};
  for (const n of INFERIORES) {
    const col = await sharp(`${capturas}flujo/${sufijo}${n}.png`).removeAlpha().extract({ left: 90, top: 0, width: 1, height: 2622 }).raw().toBuffer();
    let y = 2600;
    while (y > 12 && !Array.from({ length: 12 }, (_, k) => col[(y - k) * 3]).every((v) => v < 15)) y--;
    hojas[n.split('-')[0]] = Math.round((y + 1) / 3);
  }
  /* los toques que anotó la captura, por el nombre corto de la pantalla (la segunda casilla, aparte) */
  const anotados = JSON.parse(await readFile(`${capturas}flujo/${sufijo}toques.json`, 'utf8'));
  const toques = Object.fromEntries(
    Object.entries(anotados)
      .filter(([, v]) => v)
      .map(([k, v]) => [k.split('-')[0] + (k.includes('#') ? '-2' : ''), [v.x, v.y, v.w, v.h].map((n) => Math.round(n * 10) / 10)]),
  );
  medidas[idioma] = { toques, hojas, largas, baja: LARGAS[idioma] };

  /*
   * La app deja marcada «guardar la tarjeta» en las capturas con los acuerdos aceptados, y en el recorrido va sin marcar:
   * sobre r10b se ponen, recortados de r10, el primer acuerdo (r10u) o los dos con la barra de abajo (r10a). Las dos hojas
   * de la firma llevan detrás esa misma pantalla, oscurecida como en la app.
   */
  const entera = async (n) => sharp(`${capturas}flujo/${sufijo}${n}.png`).removeAlpha().png().toBuffer();
  const corte = (input, top, alto, left = 0, ancho = 1206) => sharp(input).extract({ left, top, width: ancho, height: alto }).png().toBuffer();
  const propia = sufijo !== '';
  const sinMarcar = await entera('r10b-booking-acuerdos-sin-marcar');
  const marcada = await entera('r10-booking-acuerdos');
  const [x, y, w, h] = toques.r10c.map((n) => Math.round(n * 3));
  const desde = y - 24;
  const pon = async (input, top, left = 0) => [{ input, left, alto: 0, propia }, top];
  await guardar('f-r10u', 1206, 2622, [await pon(sinMarcar, 0), await pon(await corte(marcada, y, h, x, w), y, x)], 804, true);
  const aceptada = await sharp(sinMarcar)
    .composite([{ input: await corte(marcada, desde, 2622 - desde), left: 0, top: desde }])
    .png()
    .toBuffer();
  await guardar('f-r10a', 1206, 2622, [await pon(aceptada, 0)], 804, true);
  const oscura = await sharp(aceptada)
    .composite([{ input: { create: { width: 1206, height: 2622, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0.71 } } } }])
    .removeAlpha()
    .png()
    .toBuffer();
  for (const n of ['r11-firma-vacia', 'r12-firma']) {
    const nombre = n.split('-')[0];
    await guardar(`f-${nombre}`, 1206, 2622, [await pon(await entera(n), 0), await pon(await corte(oscura, 0, hojas[nombre] * 3), 0)], 804, true);
  }

  /* la hora, la señal y la batería, sin fondo: se ven igual sobre cualquier pantalla */
  if (idioma === 'es') {
    const { data, info } = await sharp(`${capturas}flujo/r01-ficha-fechas.png`).removeAlpha().extract({ left: 0, top: 0, width: 1206, height: 150 }).raw().toBuffer({ resolveWithObject: true });
    const rgba = Buffer.alloc(info.width * info.height * 4);
    for (let i = 0; i < info.width * info.height; i++) {
      const [r, g, b] = [data[i * 3], data[i * 3 + 1], data[i * 3 + 2]];
      const a = Math.max(0, Math.min(1, (Math.max(r, g, b) - 22) / ((g > r + 30 ? 199 : 255) - 22)));
      if (a < 0.02) continue;
      [r, g, b].forEach((c, k) => (rgba[i * 4 + k] = Math.max(0, Math.min(255, Math.round((c - (1 - a) * 22) / a)))));
      rgba[i * 4 + 3] = Math.round(a * 255);
    }
    await sharp(rgba, { raw: { width: info.width, height: info.height, channels: 4 } }).resize(804).webp({ quality: 92, alphaQuality: 100 }).toFile(`${destino}nuxxo-estado.webp`);
  }

  /* la analítica: capturas/rentas/ (en otro idioma, rentas/<idioma>/) */
  const renta = async (nombre, de = 0, alto = 2622 - de) => {
    const propia = idioma !== 'es' && existsSync(`${capturas}rentas/${idioma}/${nombre}.png`);
    const img = sharp(`${capturas}rentas/${propia ? `${idioma}/` : ''}${nombre}.png`).removeAlpha();
    return { input: await img.extract({ left: 0, top: de, width: 1206, height: alto }).png().toBuffer(), left: 0, propia };
  };
  // la cabecera alta, la recogida y el cuerpo entero, que sube 447 px bajo ellas
  await guardar('renta-cabecera', 1206, 892, [[await renta('admin-analitica-portada', 0, 892), 0]]);
  await guardar('renta-cabecera-corta', 1206, 445, [[await renta('admin-analitica', 0, 445), 0]]);
  await guardar('renta-analitica', 1206, 2177, [
    [await renta('admin-analitica-portada', 892), 0],
    [await renta('admin-analitica', 2175), 1730],
  ]);
  /* La web: una imagen larga por página y, encima, la cabecera fija (152 px) aparte. */
  await guardar('web-cabecera', 2880, 152, [[await trozo('web-explora-0', 0, 152), 0]], 2160);
  // lo de la segunda captura (scrollY 800 = 1600 px) sigue justo donde acaba la primera
  await guardar('web-explora', 2880, 2640, [
    [await trozo('web-explora-0', 0, 1800), 0],
    [await trozo('web-explora-800', 200, 840), 1800],
  ], 2160);
  /*
   * En la ficha, la columna del precio es pegajosa y en la segunda captura va corrida 1504 px, no 1600:
   * se coloca donde estaría sin pegarse, hasta pasado su final (fila 2500), que ya es fondo liso.
   */
  await guardar('web-ficha', 2880, 2640, [
    [await trozo('web-ficha-0', 0, 1800), 0],
    [await trozo('web-ficha-800', 200, 840, 0, 1720), 1800],
    [await trozo('web-ficha-800', 1800 - 1504, 700, 1720), 1800],
    [await trozo('web-ficha-800', 900, 140, 1720), 2500],
  ], 2160);
}
await writeFile(`${destino}nuxxo-medidas.json`, `${JSON.stringify(medidas)}\n`);

/*
 * ACM: capturas reales con datos de ejemplo. La web a 2880 x 1800 (1440 x 900 a 2x) y en el teléfono a 1206 x 2622 (402 x 874 a 3x).
 * Las pantallas bajan a 2160 de ancho; la conclusión, que se acerca, se queda como está.
 */
const acm = `${fuentes}acm-capturas/oscuro-`;
const leer = (n) => sharp(`${acm}${n}.png`).removeAlpha();
const sacar = async (img, nombre, salida, q = 90) => {
  const info = await (salida ? img.resize(salida) : img).webp({ quality: q, effort: 6, smartSubsample: true }).toFile(`${destino}acm-${nombre}.webp`);
  console.log(`acm-${nombre}.webp`, info.width, info.height, info.size);
};
const parte = (n, left, top, width, height) => leer(n).extract({ left, top, width, height });
/** la captura sin las filas de la tabla, para que lleguen de una en una */
const sinFilas = async (n, left, top, width, height) =>
  sharp(await leer(n).composite([{ input: { create: { width, height, channels: 3, background: '#000' } }, left, top }]).png().toBuffer());

for (const [de, a] of [['importar-1-enlaces', 'importar-1'], ['importar-2-leyendo', 'importar-2'], ['importar-3-terminado', 'importar-3']]) {
  await sacar(leer(`${de}-1440`), `web-${a}`, 2160);
  await sacar(leer(`${de}-402`), `movil-${a}`);
}
await sacar(leer('propiedades-8filas-1440'), 'web-propiedades', 2160);
await sacar(await sinFilas('propiedades-8filas-1440', 630, 614, 2164, 1186), 'web-propiedades-vacio', 2160);
await sacar(leer('propiedades-8filas-402'), 'movil-propiedades');
await sacar(await sinFilas('propiedades-8filas-402', 48, 1003, 1110, 1619), 'movil-propiedades-vacio');
// la página larga de comparables; el menú y la barra, que no se mueven, aparte
await sacar(leer('comparables-entera-1440'), 'web-comparables', 2160);
await sacar(parte('comparables-1440', 0, 0, 540, 1800), 'web-lateral', 405);
await sacar(parte('semaforo-1440', 540, 0, 2340, 104), 'web-barra', 1755);
await sacar(leer('comparables-entera-402'), 'movil-comparables');
await sacar(parte('comparables-402', 0, 0, 1206, 354), 'movil-cabecera');

// el semáforo entero, para cuando sale de la pantalla
await sacar(leer('semaforo-completo'), 'web-semaforo', undefined, 92);
// en el teléfono no se lee a ese ancho: su título y las tres zonas por separado
{
  // el título, con el aire de su tarjeta y las esquinas redondeadas
  const [W, H] = [932, 124];
  const esquinas = Buffer.from(`<svg width="${W}" height="${H}"><rect width="${W}" height="${H}" rx="24"/></svg>`);
  const junto = await parte('semaforo-completo', 10, 22, W, H).png().toBuffer();
  await sacar(sharp(junto).ensureAlpha().composite([{ input: esquinas, blend: 'dest-in' }]), 'movil-zona-titulo', undefined, 92);
}
await sacar(parte('semaforo-completo', 42, 162, 294, 308), 'movil-zona-venta', undefined, 92);
await sacar(parte('semaforo-completo', 1788, 162, 570, 308), 'movil-zona-riesgo', undefined, 92);
{
  // las cinco columnas de prueba, recolocadas de dos en dos
  const col = async (x, y, width, height) => parte('semaforo-completo', x, y, width, height).png().toBuffer();
  const piezas = [{ input: await col(352, 162, 570, 88), left: 0, top: 0 }];
  for (let i = 0; i < 5; i++) piezas.push({ input: await col(352 + 281 * i, 250, 281, 208), left: 4 + 281 * (i % 2), top: 88 + 220 * Math.floor(i / 2) });
  const [W, H] = [570, 88 + 660];
  const junto = await sharp({ create: { width: W, height: H, channels: 3, background: '#2e2312' } }).composite(piezas).png().toBuffer();
  const esquinas = Buffer.from(`<svg width="${W}" height="${H}"><rect width="${W}" height="${H}" rx="20"/></svg>`);
  await sacar(sharp(junto).composite([{ input: esquinas, blend: 'dest-in' }]), 'movil-zona-prueba', undefined, 92);
}

/* La web de Nido: la foto de su portada (con el cielo transparente) y las casas de los anuncios de ejemplo. */
await sharp(`${fuentes}nido-portada.avif`).resize(2000).webp({ quality: 92, alphaQuality: 90 }).toFile(`${destino}nido-portada.webp`);

/* Recortes en px de cada original; en casa-2 el encuadre acaba por encima del auto. */
const casas = {
  'casa-1': ['casa-1', { left: 180, top: 260, width: 4260, height: 3195 }],
  'casa-2': ['casa-2', { left: 630, top: 0, width: 1560, height: 1170 }],
  'casa-3': ['casa-3', { left: 0, top: 0, width: 2300, height: 1725 }],
  // otras vistas del primer edificio, para su galería
  'casa-1-b': ['casa-1', { left: 2850, top: 2230, width: 1000, height: 750 }],
  'casa-1-d': ['casa-1', { left: 700, top: 330, width: 1800, height: 1350 }],
};
for (const [nombre, [de, caja]] of Object.entries(casas)) {
  await sharp(`${fuentes}${de}.jpg`).rotate().toColourspace('srgb').extract(caja).resize(1000, 750).jpeg({ quality: 86, mozjpeg: true }).toFile(`${destino}${nombre}.jpg`);
}
// un balcón de otro edificio de la foto de la portada, para la quinta tarjeta
await sharp(`${fuentes}nido-portada.avif`).extract({ left: 0, top: 790, width: 560, height: 420 }).flatten().resize(1000, 750).jpeg({ quality: 86, mozjpeg: true }).toFile(`${destino}casa-4.jpg`);

// el mapa de resultados: Cuba entera y, al acercarse, de Mariel a Matanzas
await mapa('cuba', -85.2, -73.8, 27.8, 0.3);
await mapa('habana', -82.82, -81.5, 23.6, 0.5);

/*
 * El acercamiento a Vedado y Miramar: tierra, mar y repartos (OpenStreetMap y geoBoundaries, ODbL; ver
 * carrete-fuentes/FUENTES.txt). Sale un SVG de fondo y, aparte, los contornos que la escena dibuja en línea.
 */
{
  const OESTE = -82.62;
  const ESTE = -82.22;
  const NORTE = 23.235;
  const SUR = 22.965;
  const G = 4000; // px por grado
  const merc = (lat) => (Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) * 180) / Math.PI;
  const W = Math.round((ESTE - OESTE) * G);
  const H = Math.round((merc(NORTE) - merc(SUR)) * G);
  const plano = ([lon, lat]) => [(lon - OESTE) * G, (merc(NORTE) - merc(lat)) * G];
  const punto = (q) => plano(q).map((v) => v.toFixed(1)).join(' ');
  const trazo = (poligonos) => poligonos.map((p) => p.map((anillo) => `M${anillo.slice(0, -1).map(punto).join('L')}Z`).join('')).join('');
  /* para el SVG: Douglas-Peucker y coordenadas relativas a décimas, que ocupan mucho menos */
  const simplifica = (ps, tol) => {
    if (ps.length < 3) return ps;
    const [ax, ay] = ps[0];
    const [bx, by] = ps.at(-1);
    const largo = Math.hypot(bx - ax, by - ay);
    let max = 0;
    let corte = 0;
    for (let i = 1; i < ps.length - 1; i++) {
      const [x, y] = ps[i];
      const d = largo ? Math.abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / largo : Math.hypot(x - ax, y - ay);
      if (d > max) [max, corte] = [d, i];
    }
    return max > tol ? [...simplifica(ps.slice(0, corte + 1), tol).slice(0, -1), ...simplifica(ps.slice(corte), tol)] : [ps[0], ps.at(-1)];
  };
  const compacto = (ps, cierra) => {
    const q = ps.map(([x, y]) => [Math.round(x * 10), Math.round(y * 10)]);
    const num = (v) => String(v / 10).replace(/^(-?)0\./, '$1.');
    let d = `M${num(q[0][0])} ${num(q[0][1])}`;
    let resto = '';
    for (let i = 1; i < q.length; i++) {
      const dx = q[i][0] - q[i - 1][0];
      const dy = q[i][1] - q[i - 1][1];
      if (dx || dy) resto += `${resto ? ' ' : ''}${num(dx)} ${num(dy)}`;
    }
    d += resto ? `l${resto.replace(/ -/g, '-')}` : '';
    return cierra ? `${d}Z` : d;
  };
  const enCuadro = (ps) => ps.some((p) => p[0] > -50) && ps.some((p) => p[0] < W + 50) && ps.some((p) => p[1] > -50) && ps.some((p) => p[1] < H + 50);
  const ligero = (poligonos, tol) =>
    poligonos
      .flatMap((p) => p)
      .map((anillo) => anillo.map(plano))
      .filter(enCuadro)
      .map((ps) => {
        const m = Math.floor(ps.length / 2);
        return compacto([...simplifica(ps.slice(0, m + 1), tol).slice(0, -1), ...simplifica(ps.slice(m), tol)].slice(0, -1), true);
      })
      .join('');
  const { municipios, repartos } = JSON.parse(await readFile(`${fuentes}nido-barrios.json`, 'utf8'));
  const reparto = (id) => repartos.find((r) => r.id === id);
  const elegidos = { vedado: reparto('plaza-de-la-revolucion/vedado'), miramar: reparto('playa/miramar') };
  const tierra = [...municipios, ...repartos].map((a) => ligero(a.poligonos, 0.8)).filter(Boolean);

  /* calles (© OpenStreetMap): las principales en blanco y las residenciales finas y casi del color de la tierra */
  const { elements } = JSON.parse(await readFile(`${fuentes}nido-calles/calles.json`, 'utf8'));
  const principales = ['motorway', 'trunk', 'primary', 'secondary', 'tertiary'];
  const calles = { principal: '', menor: '' };
  for (const via of elements) {
    const clase = principales.includes(via.tags?.highway) ? 'principal' : 'menor';
    const ps = via.geometry.map((q) => plano([q.lon, q.lat]));
    const largo = ps.slice(1).reduce((t, p, i) => t + Math.hypot(p[0] - ps[i][0], p[1] - ps[i][1]), 0);
    if (!enCuadro(ps) || (clase === 'menor' && largo < 17)) continue;
    calles[clase] += compacto(simplifica(ps, 1.4), false);
  }
  /* fuera de la caja descargada no hay datos: se desvanecen hacia sus bordes (dos degradados, uno por eje) */
  const [x0, y0] = plano([-82.45, 23.155]);
  const [x1, y1] = plano([-82.35, 23.09]);
  const borde = 0.008 * G;
  const degradado = (id, eje, de, a) => {
    const f = borde / (a - de);
    const paradas = [[0, 0], [f, 1], [1 - f, 1], [1, 0]].map(([o, v]) => `<stop offset="${o.toFixed(3)}" stop-color="#fff" stop-opacity="${v}"/>`).join('');
    const hacia = eje === 'x' ? `x1="${Math.round(de)}" x2="${Math.round(a)}" y1="0" y2="0"` : `x1="0" x2="0" y1="${Math.round(de)}" y2="${Math.round(a)}"`;
    return (
      `<linearGradient id="g${id}" gradientUnits="userSpaceOnUse" ${hacia}>${paradas}</linearGradient>` +
      `<mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect x="${Math.round(x0)}" y="${Math.round(y0)}" width="${Math.round(x1 - x0)}" height="${Math.round(y1 - y0)}" fill="url(#g${id})"/></mask>`
    );
  };
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">` +
    `<defs>${degradado('h', 'x', x0, x1)}${degradado('v', 'y', y0, y1)}<path id="t" d="${tierra.join('')}"/></defs>` +
    `<rect width="${W}" height="${H}" fill="#c0cbd0"/>` +
    // la costa: primero una línea gruesa en todo y encima la tierra; solo asoma el borde de la unión
    `<use href="#t" fill="none" stroke="#a9b7b9" stroke-width="2" stroke-linejoin="round"/>` +
    tierra.map((d) => `<path fill="#eceee8" stroke="#eceee8" d="${d}"/>`).join('') +
    `<path fill="none" stroke="#a9b7b9" stroke-width="0.45" stroke-opacity="0.6" stroke-linejoin="round" d="${repartos
      .filter((r) => !Object.values(elegidos).includes(r))
      .map((r) => ligero(r.poligonos, 1.4))
      .join('')}"/>` +
    `<g mask="url(#h)"><g mask="url(#v)" fill="none" stroke-linecap="round" stroke-linejoin="round">` +
    `<path stroke="#f9faf7" stroke-width="0.9" d="${calles.menor}"/>` +
    `<path stroke="#fff" stroke-width="2.4" d="${calles.principal}"/></g></g></svg>`;
  await writeFile(`${destino}barrios.svg`, svg);

  /** punto en polígono (par-impar, con sus huecos) */
  const dentro = ([x, y], poligonos) =>
    poligonos.some((p) => {
      let si = false;
      for (const a of p) for (let i = 0, j = a.length - 1; i < a.length; j = i++) if (a[i][1] > y !== a[j][1] > y && x < ((a[j][0] - a[i][0]) * (y - a[i][1])) / (a[j][1] - a[i][1]) + a[i][0]) si = !si;
      return si;
    });
  /* los precios del mapa: en qué barrio caen, si se ven de lejos o solo al acercarse y si pasan los filtros.
     Los cuatro primeros son los anuncios, en su orden. */
  const pines = [
    ['42k', -82.3885, 23.1372, 'vedado', 'lejos', true, [12, -32]],
    ['28k', -82.4285, 23.1215, 'miramar', 'lejos', false, [-36, -6]],
    ['19k', -82.3770, 23.1085, 'cerro', 'lejos', false, [12, 22]],
    ['55k', -82.4165, 23.1228, 'miramar', 'cerca', true],
    ['65k', -82.4035, 23.1262, 'vedado', 'cerca'],
    ['23k', -82.3975, 23.1398, 'vedado', 'cerca'],
    ['80k', -82.4300, 23.1125, 'miramar', 'cerca'],
    ['37k', -82.3990, 23.1105, '', 'cerca'],
    ['44k', -82.3660, 23.1360, '', 'cerca'],
    ['31k', -82.255, 23.082, '', 'lejos'],
    ['16k', -82.47, 22.975, '', 'lejos'],
    ['90k', -82.11, 23.155, '', 'lejos'],
    ['48k', -82.535, 23.062, '', 'lejos'],
  ].map(([precio, lon, lat, barrio, vista, pasa = false, corre = [0, 0]]) => {
    for (const [n, r] of Object.entries(elegidos)) if (dentro([lon, lat], r.poligonos) !== (barrio === n)) throw new Error(`el pin ${precio} no cuadra con ${n}`);
    if (barrio === 'cerro' && !dentro([lon, lat], municipios.find((m) => m.nombre === 'Cerro').poligonos)) throw new Error(`el pin ${precio} no está en Cerro`);
    return { precio, lon, lat, barrio, cerca: vista === 'cerca', pasa, corre };
  });
  const caja = (r) => {
    const xs = r.poligonos.flatMap((p) => p[0].map((q) => q[0]));
    const ys = r.poligonos.flatMap((p) => p[0].map((q) => q[1]));
    return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  };
  const datos = {
    oeste: OESTE,
    norte: NORTE,
    porGrado: G,
    ancho: W,
    alto: H,
    contornos: Object.fromEntries(Object.entries(elegidos).map(([n, r]) => [n, { d: trazo(r.poligonos), caja: caja(r) }])),
    pines,
  };
  await writeFile(`${destino}barrios.json`, `${JSON.stringify(datos)}\n`);
  console.log('barrios.svg', W, H, svg.length, '| pines', pines.length, 'comprobados');
}

/** La costa de Natural Earth (dominio público), recortada a Cuba y alrededores y simplificada a un SVG. */
async function mapa(nombre, oeste, este, norte, tolerancia) {
  // el panel del mapa en la web: 704 x 794; Mercator
  const [W, H] = [704, 794];
  const porGrado = W / (este - oeste);
  const merc = (lat) => (Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) * 180) / Math.PI;
  const punto = ([lon, lat]) => [(lon - oeste) * porGrado, (merc(norte) - merc(lat)) * porGrado];

  /** Sutherland-Hodgman contra el rectángulo, con un margen para que el corte no se vea */
  const recortar = (anillo) => {
    let p = anillo;
    for (const [eje, lim, signo] of [[0, -20, 1], [0, W + 20, -1], [1, -20, 1], [1, H + 20, -1]]) {
      const dentro = (q) => (q[eje] - lim) * signo >= 0;
      const salida = [];
      p.forEach((b, i) => {
        const a = p[(i + p.length - 1) % p.length];
        if (dentro(a) !== dentro(b)) {
          const t = (lim - a[eje]) / (b[eje] - a[eje]);
          salida.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
        }
        if (dentro(b)) salida.push(b);
      });
      p = salida;
    }
    return p;
  };
  /** Douglas-Peucker */
  const simplificar = (p, tol) => {
    if (p.length < 3) return p;
    const [a, b] = [p[0], p.at(-1)];
    const largo = Math.hypot(b[0] - a[0], b[1] - a[1]);
    let lejos = 0;
    let d = 0;
    for (let i = 1; i < p.length - 1; i++) {
      const di = largo ? Math.abs((b[0] - a[0]) * (a[1] - p[i][1]) - (a[0] - p[i][0]) * (b[1] - a[1])) / largo : Math.hypot(p[i][0] - a[0], p[i][1] - a[1]);
      if (di > d) [d, lejos] = [di, i];
    }
    return d > tol ? [...simplificar(p.slice(0, lejos + 1), tol), ...simplificar(p.slice(lejos), tol).slice(1)] : [a, b];
  };

  const tierra = JSON.parse(await readFile(`${fuentes}cuba.geojson`, 'utf8'));
  let d = '';
  for (const f of tierra.features)
    for (const poligono of f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates)
      for (const anillo of poligono) {
        const p = simplificar(recortar(anillo.map(punto)), tolerancia);
        const xs = p.map((q) => q[0]);
        const ys = p.map((q) => q[1]);
        // los islotes de menos de 3 px no aportan
        if (p.length < 4 || Math.max(...xs) - Math.min(...xs) + Math.max(...ys) - Math.min(...ys) < 3) continue;
        d += `M${p.map((q) => `${+q[0].toFixed(1)} ${+q[1].toFixed(1)}`).join('L')}Z`;
      }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="#c0cbd0"/><path d="${d}" fill="#eceee8" stroke="#a9b7b9" stroke-width="0.8" stroke-linejoin="round" fill-rule="evenodd"/></svg>`;
  await writeFile(`${destino}${nombre}.svg`, svg);
  console.log(`${nombre}.svg`, svg.length);
}

/*
 * ACM, el recorrido con sus dos personas: capturas/flujo/ (capturar.mjs hace los toques sobre la web real
 * con una API simulada y anota en medidas-*.json dónde queda cada control).
 */
{
  const flujo = (n) => sharp(`${fuentes}acm-capturas/flujo/${n}.png`).removeAlpha();
  // lo que enseña la conclusión del agente, que se acerca, se queda como está
  await sacar(flujo('a-conclusion-1440'), 'web-conclusion', undefined, 88);
  await sacar(flujo('a-conclusion-402'), 'movil-conclusion');
  await sacar(flujo('a-conclusion-1440').extract({ left: 0, top: 0, width: 540, height: 1800 }), 'web-lateral-conclusion', 405);
  const pantallas = ['a-dialogo', 'a-lista', 'b-cola', 'b-propiedad', 'b-conclusion', 'b-panel', 'b-vacia', 'b-escrita', 'b-motivo', 'b-dialogo', 'b-enviada', 'c-lista', 'c-avisos', 'c-propiedad', 'c-propiedades', 'c-uriarte', 'c-excluida', 'c-conclusion', 'c-dialogo', 'c-enviada', 'd-cola', 'd-propiedad', 'd-conclusion', 'd-dialogo', 'd-aprobada'];
  for (const n of [...pantallas, 'b-decision']) await sacar(flujo(`${n}-1440`), `web-f-${n}`, 2160, 86);
  // en el teléfono, además, los pasos intermedios de lo que se desliza
  const deslizos = ['b-propiedad-tabs1', 'b-propiedad-tabs', 'b-conclusion-medio', 'b-vacia-arriba', 'b-vacia-medio', 'c-propiedad-tabs1', 'c-propiedad-tabs', 'c-propiedades-medio', 'c-excluida2', 'c-excluida2-tabs1', 'c-excluida2-tabs', 'd-propiedad-tabs1', 'd-propiedad-tabs'];
  for (const n of [...pantallas, ...deslizos]) await sacar(flujo(`${n}-402`), `movil-f-${n}`, undefined, 84);
  // lo que sale de la pantalla para leerse
  for (const [n, a] of [['b-vacia', 'vacia'], ['b-escrita', 'escrita']]) {
    await sacar(flujo(`${n}-1440`).extract({ left: 882, top: 952, width: 1660, height: 452 }), `web-obs-${a}`, undefined, 92);
    await sacar(flujo(`${n}-402`).extract({ left: 99, top: 383, width: 1008, height: 1228 }), `movil-obs-${a}`, undefined, 92);
  }
  await sacar(flujo('c-avisos-1440').extract({ left: 632, top: 266, width: 2159, height: 191 }), 'web-tarjeta-aviso', undefined, 92);
}
