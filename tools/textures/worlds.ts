import { clamp01, mix, smooth, Texel, Texture } from "./Texture";
import { TileNoise, type WorleyResult } from "./TileNoise";

const TAU = Math.PI * 2;
const cellInfo = (): WorleyResult => ({ near: 0, second: 0, id: 0 });

/** A road made of chocolate bars, with a little cocoa powder on top. */
export class Chocolate extends Texture {
  override readonly cavity = 0.42;
  private static readonly ACROSS = 4;
  private static readonly ALONG = 6;
  private readonly noise = new TileNoise(131);

  constructor() {
    super("chocolate", 2.4, 2.4);
  }

  shade(u: number, v: number, out: Texel): void {
    const { noise } = this;
    const [x, y] = [u * Chocolate.ACROSS, v * Chocolate.ALONG];
    const [i, j] = [Math.floor(x), Math.floor(y)];
    const tone = noise.cell(i, j, 7);
    const worn = noise.fbm(u, v, 24, 3) * 0.006;
    const edge = Math.min(Math.min(x - i, 1 - x + i) * 0.6, Math.min(y - j, 1 - y + j) * 0.4) + worn; // m
    const top = smooth(0.006, 0.04, edge);
    const dent = smooth(0.075, 0.09, edge) * (1 - smooth(0.095, 0.115, edge));
    const smear = noise.fbm(u, v, 9, 4, 0.55, 40);
    const powder = smooth(0.12, 0.5, noise.fbm(u + 0.4, v + 0.2, 5, 5)) * (0.5 + 0.5 * noise.fbm(u, v, 170, 2, 0.8));

    const light = 0.86 + tone * 0.22 + smear * 0.16;
    out.colour(118 * light, 68 * light, 40 * light);
    out.blend(40, 20, 12, (1 - top) * 0.85);
    out.blend(176, 126, 88, clamp01(powder) * 0.5 * top);
    out.height = top * 0.022 - dent * 0.0035 + smear * 0.0016 + (tone - 0.5) * 0.003;
    out.roughness = mix(0.8, mix(0.34, 0.86, clamp01(powder)) + smear * 0.12, top);
  }
}

/** The ice of a lake: blue, with white cracks and scratches from skates. */
export class Ice extends Texture {
  override readonly cavity = 0.2;
  private readonly noise = new TileNoise(163);
  private readonly plate = cellInfo();

  constructor() {
    super("ice", 5, 5);
  }

  shade(u: number, v: number, out: Texel): void {
    const { noise, plate } = this;
    const deep = noise.fbm(u, v, 3, 5);
    const bend = noise.fbm(u, v, 7, 3) * 0.03;
    noise.worley(u + bend, v + bend, 5, 5, plate);
    const crack = 1 - smooth(0.006, 0.04, plate.second - plate.near);
    noise.worley(u - bend, v + bend * 2, 13, 13, plate);
    const fine = (1 - smooth(0.004, 0.03, plate.second - plate.near)) * smooth(0.45, 0.75, noise.fbm(u, v, 4, 2) + 0.5);
    const scratch = smooth(0.965, 1, Math.sin((u * 3 + v) * TAU * 9 + noise.fbm(u, v, 5, 2) * 3)) * 0.5;
    const snow = smooth(0.22, 0.6, noise.fbm(u + 0.3, v + 0.7, 5, 5));
    out.colour(120 + deep * 40, 176 + deep * 34, 208 + deep * 22);
    out.blend(232, 246, 252, clamp01(crack * 0.85 + fine * 0.45 + scratch * 0.4));
    out.blend(244, 249, 253, clamp01(snow) * 0.8);
    out.height = -crack * 0.006 - fine * 0.002 + clamp01(snow) * 0.006 + deep * 0.002;
    out.roughness = mix(0.14, 0.75, clamp01(snow + crack * 0.4 + scratch * 0.3));
  }
}

/** Red desert sand with ripples from the wind, pressed flat by cars. */
export class Sand extends Texture {
  override readonly cavity = 0.3;
  private readonly noise = new TileNoise(149);
  private readonly stone = cellInfo();

  constructor() {
    super("sand", 3, 3);
  }

  shade(u: number, v: number, out: Texel): void {
    const { noise, stone } = this;
    const wide = noise.fbm(u, v, 3, 5);
    const bend = noise.fbm(u, v, 5, 3) * 0.055;
    const ripple = Math.sin((v + bend) * Math.PI * 2 * 26 + noise.fbm(u, v, 9, 2) * 2.4);
    const calm = smooth(-0.3, 0.4, noise.fbm(u + 0.2, v + 0.6, 4, 3));
    const grain = noise.fbm(u, v, 190, 2, 0.85);
    noise.worley(u, v, 54, 54, stone);
    const pebble = (1 - smooth(0.12, 0.38, stone.near)) * smooth(0.72, 0.84, stone.id);

    const light = 1 + wide * 0.2 + ripple * 0.05 * calm + grain * 0.13;
    out.colour(222 * light, 146 * light, 88 * light);
    out.blend(150, 92, 66, pebble * 0.7);
    out.height = ripple * 0.0034 * calm + wide * 0.008 + pebble * 0.008 + grain * 0.0008;
    out.roughness = 0.94 - pebble * 0.1;
  }
}

/** Black volcanic rock. Deep in the cracks it is still hot. */
export class Basalt extends Texture {
  override readonly cavity = 0.5;
  private readonly noise = new TileNoise(167);
  private readonly plate = cellInfo();
  private readonly chip = cellInfo();

  constructor() {
    super("basalt", 3.4, 3.4);
  }

  shade(u: number, v: number, out: Texel): void {
    const { noise, plate, chip } = this;
    const [wu, wv] = [u + noise.fbm(u, v, 7, 3) * 0.022, v + noise.fbm(u + 0.5, v, 7, 3) * 0.022];
    noise.worley(wu, wv, 7, 7, plate);
    noise.worley(u, v, 44, 44, chip);
    const gap = plate.second - plate.near;
    const top = smooth(0.02, 0.13, gap);
    const hot = (1 - smooth(0.0, 0.045, gap)) * smooth(0.35, 0.6, noise.fbm(u + 0.7, v + 0.1, 4, 3) + 0.42);
    const grain = noise.fbm(u, v, 90, 4, 0.7);
    const pores = (1 - smooth(0.1, 0.3, chip.near)) * smooth(0.6, 0.75, chip.id);

    const light = 0.82 + plate.id * 0.34 + grain * 0.4;
    out.colour(74 * light, 68 * light, 70 * light);
    out.scale(1 - pores * 0.35);
    out.blend(30, 22, 22, (1 - top) * 0.75);
    out.blend(255, 118, 26, clamp01(hot) * 0.95);
    out.height = top * 0.03 + (plate.id - 0.5) * 0.012 * top + grain * 0.0036 - pores * 0.005;
    out.roughness = mix(0.97, 0.72 + grain * 0.2, top);
  }
}

/** Grey dust and small craters. */
export class MoonDust extends Texture {
  override readonly cavity = 0.34;
  private readonly noise = new TileNoise(181);
  private readonly pit = cellInfo();
  private readonly small = cellInfo();

  constructor() {
    super("moondust", 4, 4);
  }

  shade(u: number, v: number, out: Texel): void {
    const { noise, pit, small } = this;
    noise.worley(u, v, 6, 6, pit);
    noise.worley(u, v, 22, 22, small);
    const big = this.crater(pit, 0.6, 0.27);
    const tiny = this.crater(small, 0.6, 0.28);
    const wide = noise.fbm(u, v, 3, 5);
    const grain = noise.fbm(u, v, 170, 3, 0.8);

    const light = 1 + wide * 0.24 + grain * 0.12 + (big.rim + tiny.rim * 0.6) * 0.12 - (big.bowl + tiny.bowl * 0.6) * 0.1;
    out.colour(156 * light, 155 * light, 162 * light);
    out.height = (big.rim - big.bowl * 1.3) * 0.022 + (tiny.rim - tiny.bowl) * 0.006 + wide * 0.012 + grain * 0.0011;
    out.roughness = 0.97;
  }

  /** A bowl with a raised rim, in cells whose number is high enough. */
  private crater({ near, id }: WorleyResult, rare: number, size: number): { rim: number; bowl: number } {
    if (id < rare) return { rim: 0, bowl: 0 };
    const radius = size * (0.55 + ((id * 37) % 1) * 0.45);
    const t = near / radius;
    return { rim: Math.exp(-(((t - 1) / 0.22) ** 2)), bowl: 1 - smooth(0.35, 0.95, t) };
  }
}

/** The floor of a bridge: a crisp wafer with a grid pressed into it. */
export class Wafer extends Texture {
  override readonly width = 512;
  override readonly height = 512;
  override readonly cavity = 0.5;
  private static readonly CELLS = 4;
  private readonly noise = new TileNoise(211);

  constructor() {
    super("wafer", 1.2, 1.2);
  }

  shade(u: number, v: number, out: Texel): void {
    const { noise } = this;
    const [x, y] = [u * Wafer.CELLS, v * Wafer.CELLS];
    const [i, j] = [Math.floor(x), Math.floor(y)];
    const bend = noise.fbm(u, v, 12, 3) * 0.03;
    const toRidge = Math.min(Math.min(x - i, 1 - x + i), Math.min(y - j, 1 - y + j)) + bend; // share of a cell
    const pocket = smooth(0.09, 0.2, toRidge);
    const baked = noise.fbm(u, v, 3, 4) * 0.5 + 0.5;
    const grain = noise.fbm(u, v, 60, 3, 0.7);
    const pore = smooth(0.52, 0.7, noise.fbm(u + 0.3, v + 0.7, 44, 2, 0.6));

    const light = 0.9 + noise.cell(i, j, 5) * 0.12 + grain * 0.12;
    out.colour(222 * light, 164 * light, 92 * light);
    out.blend(168, 102, 44, (1 - pocket) * 0.5 + clamp01(baked - 0.45) * 0.55);
    out.blend(120, 68, 28, pore * 0.45);
    out.height = (1 - pocket) * 0.016 + grain * 0.0009 - pore * 0.0014;
    out.roughness = 0.82 - (1 - pocket) * 0.12 + grain * 0.06;
  }
}
