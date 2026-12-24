import { Picture } from "./Picture";
import { clamp01, mix, smooth } from "./Texture";
import { VolumeNoise } from "./VolumeNoise";

const BASE = 900; // m, flat bottom of the clouds
const TOP = 2100; // m
const STEPS = 44;
const SUN = normalise([0.46, 0.6, 0.65]);

function normalise([x, y, z]: [number, number, number]): [number, number, number] {
  const size = Math.hypot(x, y, z);
  return [x / size, y / size, z / size];
}

/**
 * Fair-weather sky, drawn by walking through a layer of cloud.
 * It covers 90° sideways. The game mirrors it four times for a full circle.
 */
export class Sky extends Picture {
  static readonly LOWEST = -3; // degrees above the horizon
  static readonly HIGHEST = 62;
  private readonly noise = new VolumeNoise(96, 5);

  constructor() {
    super("sky", 2048, 1152, 3);
  }

  draw(): Buffer {
    const { width, height } = this;
    const out = Buffer.alloc(width * height * 3);
    const rad = Math.PI / 180;
    for (let y = 0, i = 0; y < height; y++) {
      const elevation = mix(Sky.HIGHEST, Sky.LOWEST, (y + 0.5) / height) * rad;
      for (let x = 0; x < width; x++, i += 3) {
        const azimuth = ((x + 0.5) / width - 0.5) * 90 * rad;
        const flat = Math.cos(elevation);
        const colour = this.look(Math.sin(azimuth) * flat, Math.sin(elevation), -Math.cos(azimuth) * flat, x + y * 7);
        for (let c = 0; c < 3; c++) out[i + c] = clamp01(colour[c]!) ** (1 / 2.2) * 255 + 0.5;
      }
    }
    return out;
  }

  private look(dx: number, dy: number, dz: number, jitterSeed: number): [number, number, number] {
    const up = Math.max(0, dy);
    const deep = 1 - Math.exp(-up * 3.4);
    let r = mix(0.6, 0.075, deep);
    let g = mix(0.76, 0.235, deep);
    let b = mix(0.9, 0.62, deep);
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
        blocked += this.density(px + SUN[0] * reach, py + SUN[1] * reach, pz + SUN[2] * reach, false);
      }
      const height = (py - BASE) / (TOP - BASE);
      light += clear * stopped * Math.exp(-blocked * 0.42);
      shade += clear * stopped * (0.55 + 0.45 * smooth(0, 0.4, height));
      clear *= 1 - stopped;
    }

    const cover = 1 - clear;
    if (cover > 0.001) {
      const cr = light * 0.78 + shade * 0.4;
      const cg = light * 0.74 + shade * 0.46;
      const cb = light * 0.67 + shade * 0.56;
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
    const where = this.noise.at(x / 13000 + 0.62, 0.37, z / 13000 + 0.55);
    const tall = smooth(0.5, 0.86, where);
    if (tall <= 0) return 0;
    const shape = smooth(0, 0.07, height) * (1 - smooth(tall * 0.35, tall * 0.98 + 0.02, height));
    if (shape <= 0) return 0;
    let body = this.noise.at(x / 2700, y / 2300, z / 2700);
    if (detailed) body += (this.noise.at(x / 720 + 0.5, y / 640, z / 720) - 0.5) * 0.34;
    return Math.max(0, body - (1 - shape * 0.72)) * 3.4;
  }
}
