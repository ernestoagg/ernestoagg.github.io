/** La posición de la película, en fotogramas: muelle críticamente amortiguado y gestos. */

/* El tacto de la tira. Distancias en fotogramas, velocidades en fotogramas/s, rigideces (w) en rad/s. */
/** gesto horizontal: parte de lo que corre la mano, y techo al que se comprime */
const GANANCIA = 0.6;
export const VMAX = 4.5;
/** recorrido de un gesto: entero hasta LIBRE y después cada vez menos, sin pasar de TOPE */
const LIBRE = 2;
const TOPE = 3.05;
/** lo que se recupera del recorrido gastado por segundo: un paseo lento no tiene techo */
const FUGA = 0.6;
/** por debajo de esto el gesto se arrepiente y vuelve */
const INTENCION = 0.12;
/** la película tras el objetivo: siguiendo a la mano y asentándose */
export const W_SIGUE = 18;
const W_ASIENTA_MIN = 6;
const W_ASIENTA_MAX = 9;
/** se asienta cuando la inercia ya va por debajo de esto */
export const V_ASIENTA = 2;
/** rueda de ratón y gesto vertical */
export const W_RUEDA = 10;
/** goma de los extremos (la curva de iOS) y lo que estira como mucho */
const GOMA = 0.55;
const GOMA_D = 0.5;
/** rebote: rigidez, velocidad desde la que hay golpe y sobrepasos */
export const W_REBOTE = 9;
export const V_GOLPE = 2;
export const SOBRE_GOLPE = 0.1;
const SOBRE_MAX = 0.19;
export const EMPUJON = 0.05 * W_REBOTE * Math.E;

const entre = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));

/** Compresión suave de la velocidad: nunca pasa de VMAX. */
export const comprimir = (v: number): number => VMAX * Math.tanh(v / VMAX);

/** Dónde se ve un objetivo que se sale de la tira. */
export function goma(x: number, fin: number): number {
  const borde = entre(x, 0, fin);
  const d = Math.abs(x - borde);
  return borde + Math.sign(x - borde) * (1 - 1 / ((GOMA * d) / GOMA_D + 1)) * GOMA_D;
}

/** La inversa: desde dónde hay que tirar para que se vea en `y`. */
export function sinGoma(y: number, fin: number): number {
  const borde = entre(y, 0, fin);
  const d = Math.min(Math.abs(y - borde), GOMA_D * 0.6);
  return borde + Math.sign(y - borde) * (GOMA_D / GOMA) * (1 / (1 - d / GOMA_D) - 1);
}

/** Rigidez para asentarse a `d` yendo a `v`: con 2v/d frena desde el primer instante, sin acelerón. */
export const asiento = (d: number, v: number): number => (d * v > 0 ? entre((2 * v) / d, W_ASIENTA_MIN, W_ASIENTA_MAX) : W_ASIENTA_MIN);

export class Muelle {
  x = 0;
  v = 0;
  meta = 0;
  w = 10;
  /** lanzada contra un extremo: corre a su velocidad hasta tocarlo */
  private libre = false;

  /** Solución exacta del muelle crítico: estable con cualquier dt. */
  avanzar(dt: number): void {
    if (this.libre) {
      const sigue = this.x + this.v * dt;
      if ((sigue - this.meta) * this.v < 0) this.x = sigue;
      else {
        // lo que quede del cuadro ya es rebote, desde el borde justo
        this.libre = false;
        this.x = this.meta;
        this.avanzar((sigue - this.meta) / this.v);
      }
      return;
    }
    const d = this.x - this.meta;
    const t = (this.v + this.w * d) * dt;
    const e = Math.exp(-this.w * dt);
    this.x = this.meta + (d + t) * e;
    this.v = (this.v - this.w * t) * e;
  }

  get quieto(): boolean {
    return !this.libre && Math.abs(this.x - this.meta) < 0.0006 && Math.abs(this.v) < 0.004;
  }

  parar(): void {
    this.libre = false;
    this.x = this.meta;
    this.v = 0;
  }

  /** Suelta hacia `meta` sin pasarse: la velocidad heredada no supera la que frena a tiempo. */
  soltar(meta: number, v = this.v): void {
    const d = meta - this.x;
    this.libre = false;
    this.meta = meta;
    this.v = d * v > 0 ? Math.sign(v) * Math.min(Math.abs(v), this.w * Math.abs(d)) : v;
  }

  /** Sigue a un objetivo que se mueve. */
  seguir(meta: number, w: number): void {
    this.libre = false;
    this.meta = meta;
    this.w = w;
  }

  /** Llega al extremo con su velocidad, lo pasa y vuelve en un solo movimiento. */
  golpear(extremo: number, v: number): void {
    const s = Math.sign(v);
    const pasado = (this.x - extremo) * s;
    this.meta = extremo;
    this.w = W_REBOTE;
    this.libre = pasado < 0;
    this.v = s * Math.min(Math.abs(v), Math.max(0, SOBRE_MAX - Math.max(0, pasado)) * W_REBOTE * Math.E);
  }
}

/**
 * Un gesto de rueda o trackpad (incluida su inercia) mueve como mucho un fotograma.
 * Empieza otro tras una pausa, con una muesca nueva de ratón o si la mano vuelve a acelerar.
 */
export class Rueda {
  private ancla = 0;
  private suma = 0;
  private antes = -Infinity;
  private inicio = 0;
  private media = 0;
  private ultimo = 0;
  /** el último evento empezó un gesto, y en qué fotograma */
  nuevo = false;
  get desde(): number {
    return this.ancla;
  }

  mover(delta: number, ahora: number, desde: number, paso: number, fin: number): number {
    const hueco = ahora - this.antes;
    const fuerza = Math.abs(delta);
    const nuevo =
      hueco > 160 ||
      delta * this.suma < 0 ||
      (hueco > 45 && fuerza >= 80 && fuerza >= Math.abs(this.ultimo)) ||
      (ahora - this.inicio > 350 && fuerza > 24 && fuerza > this.media * 3);
    this.nuevo = nuevo;
    if (nuevo) {
      this.ancla = Math.round(desde);
      this.suma = 0;
      this.inicio = ahora;
      this.media = fuerza;
    }
    this.antes = ahora;
    this.ultimo = delta;
    this.media += (fuerza - this.media) * 0.3;
    this.suma += delta;
    const avance = Math.max(-1, Math.min(1, this.suma / paso));
    return Math.max(0, Math.min(fin, this.ancla + avance));
  }

  /** Dónde asentarse al parar: con intención basta para pasar de fotograma. */
  asentar(meta: number, fin: number): number {
    const i = Math.abs(this.suma) >= 40 ? this.ancla + Math.sign(this.suma) : Math.round(meta);
    return Math.max(0, Math.min(fin, i));
  }
}

/** Un evento de rueda ya en píxeles. */
export interface Toque {
  dx: number;
  dy: number;
  t: number;
  /** muesca de rueda de ratón, no dedos sobre el trackpad */
  muesca: boolean;
}

/** píxeles que hacen falta para decidir el eje */
const DECIDE = 7;

/** El eje de cada gesto se decide al empezar y ya no cambia. */
export class Gesto {
  eje: 'x' | 'y' | undefined;
  /** el gesto horizontal ya se asentó: lo que quede de inercia no cuenta */
  private hecho = false;
  private cola: Toque[] = [];
  private antes = -Infinity;
  private media = 0;
  private sentido = 0;
  /** ritmo de la cola (px/ms): el actual, el más bajo y cuántos eventos seguidos lo superan */
  private ritmo = 0;
  private suelo = Infinity;
  private alza = 0;

  /** Devuelve los eventos que toca atender; ninguno si aún no hay eje o es cola ya asentada. */
  leer(toque: Toque): Toque[] {
    const { dx, dy, t, muesca } = toque;
    const hueco = t - this.antes;
    const x = Math.abs(dx);
    const y = Math.abs(dy);
    // la inercia solo decae: si algo vuelve a acelerar, es la mano
    const sube = (f: number): boolean => (f >= 12 && f > this.media * 2.5) || (hueco > 60 && f >= 4 && f > this.media);
    // por tiempo y no por salto: un evento que agrupa dos no parece una aceleración
    const ritmo = Math.max(x, y) / Math.max(8, Math.min(50, hueco));
    this.alza = this.hecho && ritmo > this.suelo * 1.7 + 0.2 ? this.alza + 1 : 0;
    const nuevo =
      muesca ||
      hueco > 160 ||
      (this.eje === 'y' && x > 3 * y && sube(x)) ||
      (this.hecho && ((dx * this.sentido < 0 && x >= 3) || this.alza >= 3 || sube(x) || (y > 3 * x && sube(y))));
    this.antes = t;
    const f = Math.max(x, y);
    this.media = nuevo ? f : this.media + (f - this.media) * 0.3;
    if (nuevo) {
      this.eje = undefined;
      this.hecho = false;
      this.cola = [];
    }
    if (this.hecho) {
      this.ritmo += (ritmo - this.ritmo) * 0.3;
      this.suelo = Math.min(this.suelo, this.ritmo);
      return [];
    }
    this.ritmo = ritmo;
    if (x >= 2) this.sentido = Math.sign(dx);
    if (this.eje) return [toque];
    this.cola.push(toque);
    const ax = this.cola.reduce((s, c) => s + Math.abs(c.dx), 0);
    const ay = this.cola.reduce((s, c) => s + Math.abs(c.dy), 0);
    if (ax + ay < DECIDE) return [];
    this.eje = ax >= ay ? 'x' : 'y';
    return this.cola.splice(0);
  }

  dejar(): void {
    this.hecho = true;
    this.suelo = this.ritmo;
    this.alza = 0;
  }
}

/** El gesto horizontal no coloca la película: mueve un objetivo, en fotogramas, que ella sigue. */
export class Deslizamiento {
  meta = 0;
  sentido = 0;
  /** velocidad del gesto ya comprimida, sin signo */
  rapidez = 0;
  private ancla = 0;
  private recorrido = 0;
  private gastado = 0;
  private mano = 0;
  private pico = 0;
  private antes = 0;
  private inicio = 0;
  private bajaDesde = 0;
  private velocidades: [number, number][] = [];
  private rastro = new Rastro();

  empezar(meta: number, ancla: number, t: number): void {
    this.meta = meta;
    this.ancla = ancla;
    this.sentido = 0;
    this.antes = t - 1000 / 60;
    this.reiniciar(t);
  }

  private reiniciar(t: number): void {
    this.recorrido = this.gastado = this.mano = this.pico = this.rapidez = 0;
    this.inicio = this.bajaDesde = t;
    this.velocidades = [];
    this.rastro.vaciar();
    this.rastro.anotar(0, t);
  }

  /** La mano ha corrido `d` fotogramas. Todo se calcula por tiempo: igual a 60 que a 120 Hz. */
  mover(d: number, t: number, fin: number): void {
    const dt = entre(t - this.antes, 8, 50) / 1000;
    this.antes = t;
    const s = Math.sign(d);
    if (s && this.sentido && s !== this.sentido) {
      // media vuelta sin levantar: cuenta como empezar de nuevo
      this.ancla = entre(s > 0 ? Math.floor(this.meta + 0.001) : Math.ceil(this.meta - 0.001), 0, fin);
      this.reiniciar(t);
    }
    if (s) this.sentido = s;
    const avance = comprimir((GANANCIA * d) / dt) * dt;
    this.gastado = Math.max(0, this.gastado - FUGA * dt) + Math.abs(avance);
    const parte = avance * Math.exp(-Math.max(0, this.gastado - LIBRE) / (TOPE - LIBRE));
    this.meta = entre(this.meta + parte, -1, fin + 1);
    this.recorrido += parte;

    this.mano += d;
    this.rastro.anotar(this.mano, t);
    const v = this.rastro.velocidad(t);
    this.rapidez = Math.abs(comprimir(GANANCIA * v));
    // con menos de 40 ms de gesto la velocidad aún no es de fiar
    if (t - this.inicio >= 40) this.pico = Math.max(this.pico, this.rapidez);
    // decae de verdad si va claramente por debajo de la de hace 50 ms, y nunca dando la vuelta
    while (this.velocidades.length > 1 && this.velocidades[1]![0] <= t - 50) this.velocidades.shift();
    const antes = this.velocidades[0];
    if (!antes || antes[0] > t - 50 || d * v <= 0 || v * antes[1] <= 0 || Math.abs(v) >= Math.abs(antes[1]) * 0.93) this.bajaDesde = t;
    this.velocidades.push([t, v]);
  }

  /** ¿Es ya inercia? Un paseo lento con el dedo no llega a serlo. */
  inercia(t: number): boolean {
    return t - this.bajaDesde >= 60 && this.pico >= 0.9 && this.rapidez < this.pico * 0.8;
  }

  /** El fotograma hacia el que ya va la película (en `x`, a `v`): nunca retrocede. */
  destino(x: number, v: number, fin: number): number {
    const s = Math.sign(this.recorrido);
    if (Math.abs(this.recorrido) < INTENCION) return entre(this.ancla, 0, fin);
    const va = s * Math.max(s * (this.meta - s * 0.1), s * (x + v / W_ASIENTA_MAX));
    const i = s > 0 ? Math.max(Math.ceil(va), this.ancla + 1) : Math.min(Math.floor(va), this.ancla - 1);
    return entre(i, 0, fin);
  }
}

/** Velocidad del dedo en los últimos 100 ms (fotogramas por segundo). */
export class Rastro {
  private puntos: [number, number][] = [];

  anotar(x: number, t: number): void {
    this.puntos.push([x, t]);
    while (this.puntos.length > 2 && t - this.puntos[0]![1] > 100) this.puntos.shift();
  }

  velocidad(ahora: number): number {
    const a = this.puntos[0];
    const b = this.puntos.at(-1);
    if (!a || !b || ahora - b[1] > 80 || b[1] - a[1] < 8) return 0;
    return ((b[0] - a[0]) / (b[1] - a[1])) * 1000;
  }

  vaciar(): void {
    this.puntos = [];
  }
}
