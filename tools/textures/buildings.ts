import { clamp01, smooth, Texel, Texture } from "./Texture";
import { TileNoise } from "./TileNoise";

/** Hand-made bricks in running bond, with sandy mortar. */
export class Brick extends Texture {
  override readonly bumpsShrink = 2;
  override readonly cavity = 0.45;
  override readonly writesRoughness = false;
  private readonly noise = new TileNoise(53);

  constructor() {
    super("brick", 2.08, 2.1);
  }

  shade(u: number, v: number, out: Texel): void {
    const { noise } = this;
    const rows = 28;
    const columns = 8;
    const wobble = noise.fbm(u, v, 16, 3) * 0.0016;
    const rowAt = (v + wobble) * rows;
    const row = Math.floor(rowAt);
    const colAt = (u + wobble) * columns + (row & 1) * 0.5;
    const col = ((Math.floor(colAt) % columns) + columns) % columns;
    const px = Math.min(colAt - Math.floor(colAt), 1 - colAt + Math.floor(colAt)) * 0.26;
    const py = Math.min(rowAt - row, 1 - rowAt + row) * 0.075;
    const chips = noise.fbm(u, v, 72, 3) * 0.0045;
    const face = smooth(0.0035, 0.0085, Math.min(px, py) + chips);

    const tone = noise.cell(col, row, 1);
    const kind = noise.cell(col, row, 2);
    const grain = noise.fbm(u, v, 200, 2, 0.8);
    const cloud = noise.fbm(u, v, 20, 3);
    const k = 0.8 + tone * 0.36 + cloud * 0.12 + grain * 0.1;
    if (kind > 0.88) out.colour(112 * k, 68 * k, 56 * k);
    else if (kind > 0.7) out.colour(178 * k, 106 * k, 78 * k);
    else out.colour(154 * k, 82 * k, 62 * k);
    const age = noise.fbm(u, v, 2, 4);
    out.scale(1 + age * 0.12);

    const sand = 164 + grain * 26 + cloud * 16;
    out.blend(sand, sand * 0.95, sand * 0.86, 1 - face);
    const salt = smooth(0.25, 0.6, noise.fbm(u + 0.3, v + 0.6, 4, 4));
    out.blend(214, 202, 188, salt * 0.22);

    out.height = face * (0.006 + tone * 0.0015) + grain * 0.0006 + cloud * 0.0008;
    out.roughness = 0.92;
  }
}

/** Painted plaster. Nearly white, so each house can have its own colour. */
export class Plaster extends Texture {
  override readonly bumpsShrink = 2;
  override readonly cavity = 0.2;
  override readonly writesRoughness = false;
  private readonly noise = new TileNoise(67);

  constructor() {
    super("plaster", 3, 3);
  }

  shade(u: number, v: number, out: Texel): void {
    const { noise } = this;
    const trowel = noise.fbm(u + noise.fbm(u, v, 4, 2) * 0.05, v, 7, 4);
    const grain = noise.fbm(u, v, 170, 2, 0.75);
    const stain = noise.fbm(u, v * 0.5, 4, 5);
    const drip = smooth(0.1, 0.5, noise.fbm(u, v * 0.1, 30, 3)) * smooth(-0.1, 0.4, stain);
    const light = 232 + trowel * 9 + grain * 8 + stain * 9 - drip * 16;
    out.colour(light, light * 0.99, light * 0.97);
    out.height = trowel * 0.0035 + grain * 0.0007;
    out.roughness = 0.9;
  }
}

/** Overlapping painted boards, as on old wooden houses. */
export class Siding extends Texture {
  override readonly bumpsShrink = 2;
  override readonly cavity = 0.55;
  override readonly writesRoughness = false;
  private readonly noise = new TileNoise(71);

  constructor() {
    super("siding", 2.4, 2.4);
  }

  shade(u: number, v: number, out: Texel): void {
    const { noise } = this;
    const boards = 16;
    const at = v * boards;
    const board = Math.floor(at);
    const t = at - board; // 0 = lower edge of this board
    const pick = noise.cell(board, 1, 1);
    const grain = noise.fbm(u * 0.5 + pick, v, 64, 3, 0.6) * 0.6 + noise.perlin(u * 12, v * 384, 384) * 0.4;
    const jointAt = (u * 2 + pick) % 1;
    const joint = 1 - smooth(0.0012, 0.003, Math.min(jointAt, 1 - jointAt));
    const gap = 1 - smooth(0.0, 0.07, t);

    const worn = smooth(0.18, 0.55, noise.fbm(u, v, 6, 5) + grain * 0.25 - 0.1);
    const light = 230 + grain * 13 + (pick - 0.5) * 10;
    out.colour(light, light * 0.99, light * 0.97);
    out.blend(158, 140, 118, worn * 0.4);
    out.scale(1 - joint * 0.45 - gap * 0.35);

    // Each board leans out at the bottom and tucks under the next one on top.
    out.height = (1 - t) * 0.016 * smooth(0, 0.05, t) + grain * 0.0007 - joint * 0.004;
    out.roughness = 0.75;
  }
}

/** Fired clay roof tiles: curved, overlapping, a bit mossy. */
export class RoofTiles extends Texture {
  override readonly bumpsShrink = 2;
  override readonly cavity = 0.6;
  override readonly writesRoughness = false;
  private readonly noise = new TileNoise(83);

  constructor() {
    super("roof", 2, 2.1);
  }

  shade(u: number, v: number, out: Texel): void {
    const { noise } = this;
    const columns = 10;
    const rows = 7;
    const rowAt = v * rows;
    const row = Math.floor(rowAt);
    const t = rowAt - row; // 0 = lower, visible edge
    const colAt = u * columns;
    const col = Math.floor(colAt);
    const c = colAt - col;
    const tone = noise.cell(col, row, 1);
    const kind = noise.cell(col, row, 2);
    const wave = 0.5 + 0.5 * Math.cos((c - 0.32) * Math.PI * 2);
    const grain = noise.fbm(u, v, 90, 3, 0.7);

    const k = 0.78 + tone * 0.38 + grain * 0.13;
    if (kind > 0.85) out.colour(146 * k, 82 * k, 62 * k);
    else out.colour(190 * k, 98 * k, 62 * k);
    const dirt = smooth(0.0, 0.5, noise.fbm(u, v, 5, 4) + (1 - wave) * 0.35 - 0.15);
    out.blend(88, 74, 58, dirt * 0.4);
    const moss = smooth(0.2, 0.55, noise.fbm(u + 0.5, v + 0.2, 4, 4)) * (1 - wave);
    out.blend(104, 108, 62, moss * 0.6);
    out.scale(1 - (1 - smooth(0, 0.09, t)) * 0.5);

    out.height = wave * 0.034 + (1 - t) * 0.022 * smooth(0, 0.06, t) + grain * 0.001;
    out.roughness = 0.85;
  }
}

/** Planed wood with long grain. For crates, doors, rolling pins. */
export class Wood extends Texture {
  override readonly width = 512;
  override readonly height = 512;
  override readonly cavity = 0.25;
  override readonly writesRoughness = false;
  private readonly noise = new TileNoise(97);

  constructor() {
    super("wood", 1, 1);
  }

  shade(u: number, v: number, out: Texel): void {
    const { noise } = this;
    const bend = noise.fbm(u, v, 1, 2) * 0.035;
    const rings = Math.sin((v + bend) * Math.PI * 2 * 11 + noise.fbm(u, v * 2, 2, 3) * 3);
    const fibre = noise.perlin(u * 10, v * 220, 220);
    const pore = smooth(0.35, 0.75, noise.perlin(u * 26, v * 256, 256));
    const k = 1 + rings * 0.07 + fibre * 0.08 - pore * 0.16;
    out.colour(214 * k, 172 * k, 118 * k);
    out.blend(168, 116, 68, clamp01(0.25 - rings * 0.2));
    out.height = fibre * 0.0004 - pore * 0.0008 + rings * 0.0002;
    out.roughness = 0.62;
  }
}

/** Fine ripples, drips and tiny burst bubbles in set icing. */
export class Icing extends Texture {
  override readonly width = 512;
  override readonly height = 512;
  override readonly writesColour = false;
  override readonly writesRoughness = false;
  private readonly noise = new TileNoise(101);
  private readonly bubble = { near: 0, second: 0, id: 0 };

  constructor() {
    super("icing", 0.6, 0.6);
  }

  shade(u: number, v: number, out: Texel): void {
    const { noise, bubble } = this;
    const flow = noise.fbm(u + noise.fbm(u, v, 3, 2) * 0.08, v, 5, 3, 0.45);
    const skin = noise.fbm(u, v, 28, 2);
    noise.worley(u, v, 26, 26, bubble);
    const burst = bubble.id > 0.93 ? smooth(0.05, 0.2, bubble.near) * (1 - smooth(0.2, 0.3, bubble.near)) : 0;
    out.height = flow * 0.0042 + skin * 0.0003 + burst * 0.0006;
  }
}
