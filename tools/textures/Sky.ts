import { Picture } from "./Picture";
import { clamp01, mix, smooth } from "./Texture";
import { VolumeNoise } from "./VolumeNoise";

const BASE = 900; // m, flat bottom of the clouds
const TOP = 2100; // m
const STEPS = 44;

type Rgb = readonly [number, number, number];

/** Weather and time of day. Colours are light values, not screen colours. */
export interface SkyMood {
  name: string;
  sun: [number, number, number];
  /** Air at the horizon and high above. */
  low: Rgb;
  high: Rgb;
  /** Glow of the air around a low sun, and how wide it is (bigger = smaller). */
  glow?: { colour: Rgb; focus: number };
  /** Lit and shaded side of the clouds. */
  cloudLight: Rgb;
  cloudShade: Rgb;
  /** 0.5 = blue sky with clouds, 0.2 = mostly cloudy. */
  clearness: number;
  /** Moves the cloud map, so every mood has its own clouds. */
  shift: number;
  stars?: boolean;
  /** The Earth, seen from the Moon: where it is, and half its width in degrees. */
  earth?: { at: [number, number, number]; size: number };
}

const mood = (it: SkyMood): SkyMood => ({ ...it, sun: normalise(it.sun) });

export const SKIES: readonly SkyMood[] = [
  mood({
    name: "sky",
    sun: [0.46, 0.6, 0.65],
    low: [0.6, 0.76, 0.9],
    high: [0.075, 0.235, 0.62],
    cloudLight: [0.78, 0.74, 0.67],
    cloudShade: [0.4, 0.46, 0.56],
    clearness: 0.5,
    shift: 0,
  }),
  mood({
    name: "sky-winter",
    sun: [0.3, 0.42, 0.7],
    low: [0.79, 0.85, 0.92],
    high: [0.24, 0.42, 0.68],
    cloudLight: [0.62, 0.62, 0.62],
    cloudShade: [0.52, 0.58, 0.68],
    clearness: 0.34,
    shift: 0.31,
  }),
  mood({
    name: "sky-sunset",
    sun: [0.28, 0.17, -0.94],
    low: [0.94, 0.46, 0.2],
    high: [0.11, 0.17, 0.42],
    glow: { colour: [1.1, 0.56, 0.17], focus: 7 },
    cloudLight: [1.05, 0.52, 0.25],
    cloudShade: [0.3, 0.2, 0.3],
    clearness: 0.45,
    shift: 0.57,
  }),
  mood({
    name: "sky-autumn",
    sun: [-0.55, 0.42, 0.5],
    low: [0.86, 0.79, 0.64],
    high: [0.12, 0.29, 0.6],
    glow: { colour: [0.35, 0.24, 0.08], focus: 2 },
    cloudLight: [0.92, 0.78, 0.58],
    cloudShade: [0.46, 0.46, 0.5],
    clearness: 0.42,
    shift: 0.78,
  }),
  mood({
    name: "sky-night",
    sun: [0.3, 0.55, -0.6],
    low: [0.052, 0.05, 0.105],
    high: [0.006, 0.01, 0.034],
    glow: { colour: [0.05, 0.06, 0.09], focus: 26 },
    cloudLight: [0.075, 0.085, 0.13],
    cloudShade: [0.022, 0.024, 0.05],
    clearness: 0.52,
    shift: 0.13,
    stars: true,
  }),
  mood({
    name: "sky-candy",
    sun: [-0.4, 0.55, 0.5],
    low: [1, 0.72, 0.78],
    high: [0.3, 0.4, 0.86],
    glow: { colour: [0.3, 0.16, 0.12], focus: 2 },
    cloudLight: [1.08, 0.72, 0.86],
    cloudShade: [0.66, 0.42, 0.72],
    clearness: 0.4,
    shift: 0.21,
  }),
  mood({
    name: "sky-desert",
    sun: [0.5, 0.42, 0.6],
    low: [0.98, 0.8, 0.58],
    high: [0.07, 0.25, 0.6],
    glow: { colour: [0.4, 0.26, 0.1], focus: 2 },
    cloudLight: [1, 0.84, 0.66],
    cloudShade: [0.6, 0.48, 0.48],
    clearness: 0.6,
    shift: 0.44,
  }),
  mood({
    name: "sky-rain",
    sun: [0.3, 0.6, 0.5],
    low: [0.36, 0.42, 0.5],
    high: [0.13, 0.17, 0.24],
    cloudLight: [0.2, 0.22, 0.26],
    cloudShade: [0.17, 0.2, 0.26],
    clearness: 0.06,
    shift: 0.9,
  }),
  mood({
    name: "sky-lava",
    sun: [0.1, 0.12, -0.99],
    low: [0.2, 0.032, 0.01],
    high: [0.018, 0.01, 0.018],
    glow: { colour: [0.36, 0.07, 0.01], focus: 12 },
    cloudLight: [0.24, 0.045, 0.014],
    cloudShade: [0.03, 0.018, 0.024],
    clearness: 0.16,
    shift: 0.67,
  }),
  mood({
    name: "sky-space",
    sun: [0.5, 0.5, 0.7],
    low: [0.004, 0.004, 0.008],
    high: [0.001, 0.001, 0.004],
    cloudLight: [0, 0, 0],
    cloudShade: [0, 0, 0],
    clearness: 2,
    shift: 0,
    stars: true,
    earth: { at: [0.24, 0.3, -0.92], size: 7.5 },
  }),
];

function normalise([x, y, z]: [number, number, number]): [number, number, number] {
  const size = Math.hypot(x, y, z);
  return [x / size, y / size, z / size];
}

/**
 * Sky, drawn by walking through a layer of cloud.
 * It covers 90° sideways. The game mirrors it four times for a full circle.
 */
export class Sky extends Picture {
  static readonly LOWEST = -3; // degrees above the horizon
  static readonly HIGHEST = 62;
  private readonly noise = new VolumeNoise(96, 5);

  constructor(private readonly mood: SkyMood) {
    super(mood.name, 2048, 1152, 3);
  }

  draw(): Buffer {
    const { width, height, mood: { stars } } = this;
    const out = Buffer.alloc(width * height * 3);
    const rad = Math.PI / 180;
    for (let y = 0, i = 0; y < height; y++) {
      const elevation = mix(Sky.HIGHEST, Sky.LOWEST, (y + 0.5) / height) * rad;
      for (let x = 0; x < width; x++, i += 3) {
        const azimuth = ((x + 0.5) / width - 0.5) * 90 * rad;
        const flat = Math.cos(elevation);
        const colour = this.look(Math.sin(azimuth) * flat, Math.sin(elevation), -Math.cos(azimuth) * flat, x + y * 7);
        // A little noise hides the steps between two dark blues.
        const dust = ((Math.imul(x * 7919 + y * 104729, 0x9e3779b1) >>> 24) / 255 - 0.5) * 0.9;
        for (let c = 0; c < 3; c++) out[i + c] = clamp01(colour[c]!) ** (1 / 2.2) * 255 + 0.5 + (stars ? dust : 0);
      }
    }
    return out;
  }

  private look(dx: number, dy: number, dz: number, jitterSeed: number): [number, number, number] {
    const { low, high, glow, cloudLight, cloudShade, sun, stars } = this.mood;
    const up = Math.max(0, dy);
    const deep = 1 - Math.exp(-up * 3.4);
    let r = mix(low[0], high[0], deep);
    let g = mix(low[1], high[1], deep);
    let b = mix(low[2], high[2], deep);
    const toSun = Math.max(0, dx * sun[0] + dy * sun[1] + dz * sun[2]);
    if (glow) {
      const near = toSun ** glow.focus * 0.75 + toSun ** (glow.focus * 14) * 0.6;
      r += glow.colour[0] * near;
      g += glow.colour[1] * near;
      b += glow.colour[2] * near;
    }
    if (stars) {
      const earth = this.earth(dx, dy, dz);
      if (earth) return earth;
      const isSpace = this.mood.earth !== undefined;
      const shine = this.star(dx, dy, dz) * (isSpace ? 1 : smooth(0.03, 0.22, dy));
      const moon = isSpace ? 0 : this.moon(dx, dy, dz);
      r += shine + moon;
      g += shine + moon * 0.97;
      b += shine * 1.1 + moon * 0.86;
    }
    if (dy < 0.02) return [r, g, b];

    const start = BASE / dy;
    const step = (TOP / dy - start) / STEPS;
    const metres = Math.min(step, 260);
    const jitter = (Math.imul(jitterSeed, 0x9e3779b1) >>> 0) / 4294967296;
    let clear = 1;
    let light = 0;
    let shade = 0;
    for (let i = 0; i < STEPS && clear > 0.02; i++) {
      const t = start + (i + jitter) * step;
      const px = dx * t;
      const py = dy * t;
      const pz = dz * t;
      const density = this.density(px, py, pz, true);
      if (density <= 0) continue;
      const stopped = 1 - Math.exp(-density * metres * 0.011);
      let blocked = 0;
      for (let k = 1; k <= 4; k++) {
        const reach = k * 95;
        blocked += this.density(px + sun[0] * reach, py + sun[1] * reach, pz + sun[2] * reach, false);
      }
      const height = (py - BASE) / (TOP - BASE);
      light += clear * stopped * Math.exp(-blocked * 0.42);
      shade += clear * stopped * (0.55 + 0.45 * smooth(0, 0.4, height));
      clear *= 1 - stopped;
    }

    const cover = 1 - clear;
    if (cover > 0.001) {
      const cr = light * cloudLight[0] + shade * cloudShade[0];
      const cg = light * cloudLight[1] + shade * cloudShade[1];
      const cb = light * cloudLight[2] + shade * cloudShade[2];
      // Far clouds sink into the haze.
      const haze = 1 - Math.exp(-start / 15000);
      r = r * clear + mix(cr, r * cover, haze);
      g = g * clear + mix(cg, g * cover, haze);
      b = b * clear + mix(cb, b * cover, haze);
    }
    return [r, g, b];
  }

  private density(x: number, y: number, z: number, detailed: boolean): number {
    const height = (y - BASE) / (TOP - BASE);
    if (height <= 0 || height >= 1) return 0;
    const { clearness, shift } = this.mood;
    const where = this.noise.at(x / 13000 + 0.62 + shift, 0.37 + shift, z / 13000 + 0.55);
    const tall = smooth(clearness, clearness + 0.36, where);
    if (tall <= 0) return 0;
    const shape = smooth(0, 0.07, height) * (1 - smooth(tall * 0.35, tall * 0.98 + 0.02, height));
    if (shape <= 0) return 0;
    let body = this.noise.at(x / 2700, y / 2300, z / 2700);
    if (detailed) body += (this.noise.at(x / 720 + 0.5, y / 640, z / 720) - 0.5) * 0.34;
    return Math.max(0, body - (1 - shape * 0.72)) * 3.4;
  }

  /** A few thousand points of light, bright ones are rare. */
  private star(dx: number, dy: number, dz: number): number {
    const across = Math.atan2(dx, -dz) * 74;
    const height = Math.asin(dy) * 74;
    const [i, j] = [Math.floor(across), Math.floor(height)];
    const pick = (k: number) => {
      let h = Math.imul(i, 73856093) ^ Math.imul(j, 19349663) ^ Math.imul(k, 83492791);
      for (let round = 0; round < 3; round++) h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
      return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
    };
    if (pick(1) > 0.34) return 0;
    const away = Math.hypot(across - i - 0.15 - pick(2) * 0.7, (height - j - 0.15 - pick(3) * 0.7) * 1.1);
    const bright = pick(4) ** 5;
    const size = 0.055 + bright * 0.1;
    return Math.max(0, 1 - away / size) * (0.16 + bright * 1.1);
  }

  /** Oceans, land and clouds on a ball, half in the dark. Null beside it. */
  private earth(dx: number, dy: number, dz: number): [number, number, number] | null {
    const { earth, sun } = this.mood;
    if (!earth) return null;
    const [ax, ay, az] = normalise(earth.at);
    const cos = dx * ax + dy * ay + dz * az;
    const off = (Math.acos(Math.min(1, cos)) * 180) / Math.PI / earth.size;
    const air = Math.exp(-Math.max(0, off - 1) * 16) * 0.35;
    if (off > 1.5) return null;
    // Two directions across the disc, then the point on the ball that faces us.
    const side = normalise([-az, 0, ax]);
    const up: [number, number, number] = [ay * side[2] - az * side[1], az * side[0] - ax * side[2], ax * side[1] - ay * side[0]];
    const scale = Math.tan((earth.size * Math.PI) / 180);
    const [px, py] = [(dx * side[0] + dz * side[2]) / cos / scale, (dx * up[0] + dy * up[1] + dz * up[2]) / cos / scale];
    const lit = (nx: number, ny: number, nz: number) => clamp01(0.72 * nx + 0.42 * -ny + 0.5 * nz + 0.08) * (sun[1] > 0 ? 1.15 : 1);
    if (off > 1) {
      const glow = air * lit(px, py, 0);
      return glow < 0.01 ? null : [glow * 0.25, glow * 0.5, glow];
    }
    const pz = Math.sqrt(Math.max(0, 1 - px * px - py * py));
    const land = smooth(0.5, 0.56, this.noise.at(px * 0.3 + 4, py * 0.3 + 2, pz * 0.3) + (this.noise.at(px * 1.1, py * 1.1, pz * 1.1) - 0.5) * 0.3);
    const dry = smooth(0.4, 0.62, this.noise.at(px * 0.5 + 9, py * 0.5, pz * 0.5));
    const cloud = smooth(0.5, 0.74, this.noise.at(px * 0.45 + py * 0.25, py * 0.8 + 7, pz * 0.45) + (this.noise.at(px * 1.8, py * 2.4, pz * 1.8) - 0.5) * 0.36);
    const light = lit(px, py, pz);
    const ground = [mix(0.02, mix(0.09, 0.42, dry), land), mix(0.12, mix(0.2, 0.32, dry), land), mix(0.38, mix(0.05, 0.16, dry), land)] as const;
    const rim = (1 - pz) ** 3 * 0.5;
    return [0, 1, 2].map((c) => (mix(ground[c]!, 0.94, cloud) + rim * [0.25, 0.5, 1][c]!) * light) as [number, number, number];
  }

  private moon(dx: number, dy: number, dz: number): number {
    const { sun } = this.mood;
    const off = Math.acos(Math.min(1, dx * sun[0] + dy * sun[1] + dz * sun[2])) * (180 / Math.PI);
    if (off > 2.3) return 0;
    const seas = smooth(0.42, 0.62, this.noise.at(dx * 9, dy * 9, dz * 9)) * 0.22;
    return (1 - smooth(2.1, 2.3, off)) * (0.92 - seas);
  }
}
