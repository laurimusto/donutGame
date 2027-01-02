import { clamp01, mix, smooth, Texel, Texture } from "./Texture";
import { TileNoise, type WorleyResult } from "./TileNoise";

const cellInfo = (): WorleyResult => ({ near: 0, second: 0, id: 0 });

/** Old asphalt: small stones in tar, faded patches and a few cracks. */
export class Asphalt extends Texture {
  private readonly noise = new TileNoise(11);
  private readonly stone = cellInfo();
  private readonly crack = cellInfo();

  constructor() {
    super("asphalt", 4, 4);
  }

  shade(u: number, v: number, out: Texel): void {
    const { noise, stone, crack } = this;
    noise.worley(u, v, 250, 250, stone);
    const wide = noise.fbm(u, v, 3, 5);
    const patch = noise.fbm(u + 0.4, v + 0.2, 9, 3);
    const fine = noise.fbm(u, v, 128, 3, 0.85);
    // Only some stones stick out of the tar.
    const shows = smooth(0.42, 0.6, stone.id + patch * 0.25);
    const chip = (1 - smooth(0.1, 0.5, stone.near)) * shows;

    const tar = 104 + wide * 15 + patch * 8 + fine * 15;
    out.colour(tar, tar * 0.993, tar * 0.98);
    const tone = (stone.id * 37) % 1;
    const pebble = 104 + tone * 52;
    const warm = tone > 0.7 ? 1.05 : 1;
    out.blend(pebble * warm, pebble, pebble / warm, chip * 0.62);
    if (tone > 0.975) out.blend(178, 172, 160, chip * 0.6);

    const bend = noise.fbm(u, v, 5, 4) * 0.035;
    noise.worley(u + bend, v - bend, 4, 4, crack);
    const edge = crack.second - crack.near;
    const open = smooth(0.12, 0.5, noise.fbm(u, v, 2, 3) + 0.02);
    const line = (1 - smooth(0.001, 0.008, edge + fine * 0.002)) * open;
    out.scale(1 - 0.2 * line);

    out.height = chip * 0.0009 + wide * 0.003 + fine * 0.0006 - line * 0.0012;
    out.roughness = 0.94 - chip * 0.12 - smooth(0.1, 0.5, wide) * 0.08;
  }
}

/** Granite setts in staggered rows, polished by years of feet and wheels. */
export class Cobbles extends Texture {
  override readonly cavity = 0.62;
  private static readonly COLUMNS = 14;
  private static readonly ROWS = 18;
  private readonly noise = new TileNoise(23);

  constructor() {
    super("cobbles", 2.4, 2.4);
  }

  shade(u: number, v: number, out: Texel): void {
    const { noise } = this;
    const warpU = u + noise.fbm(u, v, 9, 3) * 0.012;
    const warpV = v + noise.fbm(u + 0.37, v + 0.71, 9, 3) * 0.012;
    const rowAt = warpV * Cobbles.ROWS;
    const row = Math.floor(rowAt);
    const shift = (row & 1) * 0.5 + (noise.cell(row, 5, 9) - 0.5) * 0.3;
    const colAt = warpU * Cobbles.COLUMNS + shift;
    const col = Math.floor(colAt);
    const rowId = ((row % Cobbles.ROWS) + Cobbles.ROWS) % Cobbles.ROWS;
    const colId = ((col % Cobbles.COLUMNS) + Cobbles.COLUMNS) % Cobbles.COLUMNS;
    const pick = noise.cell(colId, rowId, 1);
    const tone = noise.cell(colId, rowId, 2);

    // Distance to the edge of the stone, with rounded corners. In metres.
    const halfU = 0.0857 * (0.94 + pick * 0.06);
    const halfV = 0.0667 * (0.93 + tone * 0.07);
    const px = Math.abs(colAt - col - 0.5) * 0.1714;
    const py = Math.abs(rowAt - row - 0.5) * 0.1333;
    const corner = 0.026;
    const qx = Math.max(0, px - halfU + corner);
    const qy = Math.max(0, py - halfV + corner);
    const inside = corner - Math.hypot(qx, qy) + Math.min(0, Math.max(px - halfU + corner, py - halfV + corner)) * -0.35;
    const grit = noise.fbm(u, v, 64, 3);
    const top = smooth(-0.004, 0.022, inside + grit * 0.004);

    const speck = noise.perlin(u * 320, v * 320, 320);
    const bumps = noise.fbm(u + pick, v + tone, 24, 3);
    const grey = 92 + tone * 52 + bumps * 16 + speck * 13;
    const warm = pick < 0.2 ? [1.07, 0.98, 0.92] : pick > 0.82 ? [0.97, 1, 1.035] : [1.03, 1, 0.95];
    out.colour(grey * warm[0]!, grey * warm[1]!, grey * warm[2]!);
    const dirt = 52 + noise.fbm(u, v, 12, 4) * 24 + grit * 10;
    const moss = smooth(0.12, 0.5, noise.fbm(u + 0.2, v, 3, 3));
    const gap = 1 - smooth(0.1, 0.55, top);
    out.blend(mix(dirt * 1.08, dirt * 0.8, moss), mix(dirt, dirt * 1.04, moss), mix(dirt * 0.86, dirt * 0.52, moss), gap);

    out.height = top * (0.017 + pick * 0.005) + bumps * 0.0016 + grit * 0.0005 * top + speck * 0.0002;
    out.roughness = mix(0.96, 0.5 + tone * 0.16 + grit * 0.08, top);
  }
}

/** Concrete pavement slabs with joints, stains and tiny holes. */
export class Pavement extends Texture {
  override readonly bumpsShrink = 2;
  private readonly noise = new TileNoise(37);
  private readonly pit = cellInfo();

  constructor() {
    super("pavement", 2, 2);
  }

  shade(u: number, v: number, out: Texel): void {
    const { noise, pit } = this;
    const row = Math.floor(v * 4);
    const colAt = u * 4 + (row & 1) * 0.5;
    const col = Math.floor(colAt) & 3;
    const edgeU = Math.min(colAt % 1, 1 - (colAt % 1)) * 0.5;
    const edgeV = Math.min((v * 4) % 1, 1 - ((v * 4) % 1)) * 0.5;
    const chipped = noise.fbm(u, v, 40, 3) * 0.004;
    const edge = Math.min(edgeU, edgeV) + chipped;
    const slab = smooth(0.003, 0.0085, edge);

    const tone = noise.cell(col, row, 4);
    const stain = noise.fbm(u, v, 3, 5);
    const grain = noise.fbm(u, v, 128, 2, 0.7);
    noise.worley(u, v, 90, 90, pit);
    const hole = pit.id > 0.86 ? 1 - smooth(0.1, 0.26, pit.near) : 0;

    const grey = 158 + (tone - 0.5) * 24 + stain * 20 + grain * 15 - hole * 40;
    out.colour(grey * 1.015, grey * 0.99, grey * 0.94);
    out.blend(72, 68, 60, (1 - slab) * 0.85);
    out.height = slab * 0.006 + (tone - 0.5) * 0.002 * slab + grain * 0.0005 - hole * 0.0012;
    out.roughness = 0.88 - stain * 0.06 + (1 - slab) * 0.1;
  }
}

/** Short grass seen from a few metres away. */
export class Grass extends Texture {
  override readonly width = 512;
  override readonly height = 512;
  override readonly writesRoughness = false;
  private readonly noise = new TileNoise(41);

  constructor() {
    super("grass", 3, 3);
  }

  shade(u: number, v: number, out: Texel): void {
    const { noise } = this;
    const patch = noise.fbm(u, v, 3, 4);
    const lean = noise.fbm(u, v, 10, 2) * 0.03;
    const blades = noise.fbm(u + lean, v * 0.35 + lean, 72, 3, 0.75);
    const light = clamp01(0.5 + blades * 0.75);
    out.colour(mix(44, 128, light) + patch * 22, mix(66, 146, light) + patch * 14, mix(22, 56, light));
    const dry = smooth(0.15, 0.6, noise.fbm(u + 0.4, v + 0.1, 5, 3));
    out.blend(150, 138, 78, dry * 0.45 * light);
    out.height = blades * 0.012;
    out.roughness = 0.95;
  }
}
