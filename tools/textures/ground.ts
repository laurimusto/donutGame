import { clamp01, mix, smooth, Texel, Texture } from "./Texture";
import { TileNoise, type WorleyResult } from "./TileNoise";

const cellInfo = (): WorleyResult => ({ near: 0, second: 0, id: 0 });

/** Snow that cars have pressed flat: soft lumps, ice crystals, a little grit. */
export class Snow extends Texture {
  override readonly cavity = 0.16;
  private readonly noise = new TileNoise(71);
  private readonly crumb = cellInfo();

  constructor() {
    super("snow", 3.2, 3.2);
  }

  shade(u: number, v: number, out: Texel): void {
    const { noise, crumb } = this;
    const wide = noise.fbm(u, v, 3, 4);
    const lumps = noise.fbm(u, v + wide * 0.03, 14, 4, 0.5, 7);
    const grain = noise.fbm(u, v, 128, 3, 0.8);
    noise.worley(u, v, 46, 46, crumb);
    const clod = crumb.id > 0.62 ? 1 - smooth(0.12, 0.46, crumb.near) : 0;
    const dip = smooth(0.05, 0.5, -lumps);

    const light = 226 + wide * 10 + lumps * 12 + grain * 9 + clod * 3;
    out.colour(light * mix(0.985, 0.9, dip), light * mix(0.997, 0.945, dip), light * 1.012);
    const grit = smooth(0.32, 0.62, noise.fbm(u + 0.3, v + 0.7, 5, 4)) * smooth(0.1, 0.5, noise.perlin(u * 210, v * 210, 210));
    out.blend(150, 138, 122, grit * 0.5);
    out.height = lumps * 0.011 + clod * 0.004 + grain * 0.0011 + wide * 0.006;
    out.roughness = mix(0.62, 0.9, clamp01(0.5 + lumps + grain * 0.4));
  }
}

/** Grey boards of an old jetty, laid across the road. */
export class Planks extends Texture {
  override readonly cavity = 0.5;
  private static readonly BOARDS = 12;
  private readonly noise = new TileNoise(83);

  constructor() {
    super("planks", 2.4, 2.4);
  }

  shade(u: number, v: number, out: Texel): void {
    const { noise } = this;
    const at = v * Planks.BOARDS;
    const board = Math.floor(at);
    const tone = noise.cell(board, 1, 3);
    const warp = noise.cell(board, 2, 5);
    const across = Math.min(at - board, 1 - at + board) * 0.2; // m to the edge of the board
    const ragged = noise.fbm(u, v, 30, 3) * 0.004;
    const top = smooth(0.004, 0.013, across + ragged);

    const grain = noise.fbm(u + warp, v + tone, 24, 4, 0.65, 144);
    const fibre = noise.fbm(u + tone, v, 60, 2, 0.8, 420);
    const knot = noise.fbm(u + warp * 3, v + tone, 7, 2, 0.5, 14);
    const ring = smooth(0.44, 0.62, knot);
    const grey = 128 + tone * 40 + grain * 30 + fibre * 18;
    out.colour(grey * 1.06, grey * 0.985, grey * 0.88);
    out.blend(88, 70, 52, ring * 0.5);
    const crack = smooth(0.42, 0.6, noise.fbm(u + tone, v, 12, 3, 0.5, 280));
    out.scale(1 - crack * 0.34);
    out.blend(26, 24, 24, 1 - top);

    // Two nails in every board, always at the same beam.
    for (const beam of [0.18, 0.68]) {
      const away = Math.hypot((u - beam - (warp - 0.5) * 0.02) * 2.4, (at - board - 0.5) * 0.2);
      const nail = 1 - smooth(0.006, 0.01, away);
      const rust = 1 - smooth(0.008, 0.045, away + grain * 0.01);
      out.blend(96, 58, 38, rust * 0.35);
      out.blend(58, 56, 56, nail);
    }
    out.height = top * 0.016 + grain * 0.0016 + fibre * 0.0007 - crack * 0.002 + (tone - 0.5) * 0.004 * top;
    out.roughness = mix(0.98, 0.76 + grain * 0.12, top);
  }
}

/** A farm road: dry earth, small stones, tyre dust. */
export class Gravel extends Texture {
  override readonly cavity = 0.4;
  private readonly noise = new TileNoise(97);
  private readonly stone = cellInfo();
  private readonly pebble = cellInfo();

  constructor() {
    super("gravel", 3, 3);
  }

  shade(u: number, v: number, out: Texel): void {
    const { noise, stone, pebble } = this;
    const bend = noise.fbm(u, v, 12, 3) * 0.01;
    noise.worley(u + bend, v - bend, 62, 62, stone);
    noise.worley(u, v, 150, 150, pebble);
    const wide = noise.fbm(u, v, 3, 5);
    const grain = noise.fbm(u, v, 160, 2, 0.85);
    const loose = smooth(-0.25, 0.35, noise.fbm(u + 0.5, v + 0.2, 6, 4));

    const dust = 158 + wide * 22 + grain * 20;
    out.colour(dust * 1.04, dust * 0.9, dust * 0.7);
    const big = (1 - smooth(0.16, 0.46, stone.near)) * smooth(0.5, 0.66, stone.id + loose * 0.22);
    const small = (1 - smooth(0.14, 0.44, pebble.near)) * smooth(0.45, 0.6, pebble.id + loose * 0.2) * (1 - big);
    const tone = (stone.id * 53) % 1;
    const grey = 126 + tone * 76 + grain * 14;
    out.blend(grey * 1.02, grey * 0.97, grey * 0.9, big * 0.88);
    const chip = 120 + ((pebble.id * 71) % 1) * 84;
    out.blend(chip * 1.03, chip * 0.96, chip * 0.86, small * 0.72);
    out.height = big * 0.011 + small * 0.004 + grain * 0.0009 + wide * 0.004;
    out.roughness = 0.95 - big * 0.14;
  }
}

/** Small waves. Only the bumps: the colour comes from the sky. */
export class Water extends Texture {
  override readonly width = 512;
  override readonly height = 512;
  override readonly writesColour = false;
  override readonly writesRoughness = false;
  private readonly noise = new TileNoise(103);

  constructor() {
    super("water", 9, 9);
  }

  shade(u: number, v: number, out: Texel): void {
    const { noise } = this;
    const swell = noise.fbm(u, v, 4, 3, 0.55);
    const push = swell * 0.05;
    const ripple = noise.fbm(u + push, v - push, 14, 4, 0.55, 22);
    // Waves have sharp tops and round valleys.
    out.height = swell * 0.24 + (1 - Math.abs(ripple) * 2) * 0.11;
  }
}
