/** Smooth random patterns that repeat without a seam. Everything is seeded. */
export class TileNoise {
  private readonly hash: Uint8Array;

  constructor(seed: number) {
    this.hash = new Uint8Array(512);
    const order = Uint8Array.from({ length: 256 }, (_, i) => i);
    let state = seed | 0 || 1;
    for (let i = 255; i > 0; i--) {
      state = Math.imul(state ^ (state >>> 15), 0x2c1b3c6d) + 0x9e3779b9;
      const j = ((state ^ (state >>> 13)) >>> 0) % (i + 1);
      [order[i], order[j]] = [order[j]!, order[i]!];
    }
    for (let i = 0; i < 512; i++) this.hash[i] = order[i & 255]!;
  }

  /** Random number 0..1 for a whole-numbered cell. */
  cell(ix: number, iy: number, salt = 0): number {
    const h = this.hash;
    const a = h[(h[(ix & 255) + (salt & 255)]! + (iy & 255)) & 511]!;
    const b = h[(a + (salt * 7 + 13)) & 511]!;
    return (a * 256 + b) / 65536;
  }

  /** Gradient noise, about -1..1. `periodX` × `periodY` whole cells fit in one tile. */
  perlin(x: number, y: number, periodX: number, periodY = periodX): number {
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const fx = x - x0;
    const fy = y - y0;
    const ax = ((x0 % periodX) + periodX) % periodX;
    const ay = ((y0 % periodY) + periodY) % periodY;
    const bx = (ax + 1) % periodX;
    const by = (ay + 1) % periodY;
    const h = this.hash;
    const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10);
    const v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
    const g00 = TileNoise.slope(h[h[ax & 255]! + (ay & 255)]!, fx, fy);
    const g10 = TileNoise.slope(h[h[bx & 255]! + (ay & 255)]!, fx - 1, fy);
    const g01 = TileNoise.slope(h[h[ax & 255]! + (by & 255)]!, fx, fy - 1);
    const g11 = TileNoise.slope(h[h[bx & 255]! + (by & 255)]!, fx - 1, fy - 1);
    const top = g00 + (g10 - g00) * u;
    return (top + (g01 + (g11 - g01) * u - top) * v) * 1.5;
  }

  /**
   * Several layers of noise, each finer and weaker. About -1..1.
   * Give `frequencyV` when the tile is not square, so the grains stay round.
   */
  fbm(u: number, v: number, frequency: number, octaves: number, gain = 0.5, frequencyV = frequency): number {
    let sum = 0;
    let weight = 1;
    let total = 0;
    for (let i = 0; i < octaves; i++) {
      const fu = frequency << i;
      const fv = frequencyV << i;
      sum += weight * this.perlin(u * fu + i * 17.3, v * fv + i * 9.1, fu, fv);
      total += weight;
      weight *= gain;
    }
    return sum / total;
  }

  /** Cell pattern: distance to the nearest and second nearest random point. */
  worley(u: number, v: number, cellsU: number, cellsV: number, out: WorleyResult): WorleyResult {
    const x = u * cellsU;
    const y = v * cellsV;
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    out.near = 9;
    out.second = 9;
    for (let j = -1; j <= 1; j++) {
      for (let i = -1; i <= 1; i++) {
        const cx = (((x0 + i) % cellsU) + cellsU) % cellsU;
        const cy = (((y0 + j) % cellsV) + cellsV) % cellsV;
        const dx = x0 + i + this.cell(cx, cy + (cx >> 8) * 31, 1) - x;
        const dy = y0 + j + this.cell(cx, cy + (cx >> 8) * 31, 2) - y;
        const d = dx * dx + dy * dy;
        if (d < out.near) {
          out.second = out.near;
          out.near = d;
          out.id = this.cell(cx, cy, 3);
        } else if (d < out.second) {
          out.second = d;
        }
      }
    }
    out.near = Math.sqrt(out.near);
    out.second = Math.sqrt(out.second);
    return out;
  }

  private static slope(hash: number, x: number, y: number): number {
    const u = hash & 1 ? -x : x;
    const v = hash & 2 ? -y : y;
    return hash & 4 ? u + v * 0.41 : u * 0.41 + v;
  }
}

export interface WorleyResult {
  near: number;
  second: number;
  id: number;
}
