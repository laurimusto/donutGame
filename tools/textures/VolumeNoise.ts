/** A small cube of cloud-like noise that repeats in all directions. */
export class VolumeNoise {
  private readonly data: Float32Array;

  constructor(
    private readonly size: number,
    private readonly seed: number,
  ) {
    this.data = new Float32Array(size ** 3);
    let i = 0;
    let low = Infinity;
    let high = -Infinity;
    for (let z = 0; z < size; z++) {
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const u = x / size;
          const v = y / size;
          const w = z / size;
          const puffs = this.puff(u, v, w, 4) * 0.6 + this.puff(u, v, w, 9) * 0.27 + this.puff(u, v, w, 19) * 0.13;
          const mist = this.value(u, v, w, 5) * 0.6 + this.value(u, v, w, 11) * 0.4;
          const n = puffs * 0.75 + mist * 0.25;
          low = Math.min(low, n);
          high = Math.max(high, n);
          this.data[i++] = n;
        }
      }
    }
    for (i = 0; i < this.data.length; i++) this.data[i] = (this.data[i]! - low) / (high - low);
  }

  /** Smoothly blended value, 0..1. One unit = one full cube. */
  at(x: number, y: number, z: number): number {
    const n = this.size;
    const px = (x - Math.floor(x)) * n;
    const py = (y - Math.floor(y)) * n;
    const pz = (z - Math.floor(z)) * n;
    const x0 = px | 0;
    const y0 = py | 0;
    const z0 = pz | 0;
    const fx = px - x0;
    const fy = py - y0;
    const fz = pz - z0;
    const x1 = x0 + 1 === n ? 0 : x0 + 1;
    const y1 = (y0 + 1 === n ? 0 : y0 + 1) * n;
    const z1 = (z0 + 1 === n ? 0 : z0 + 1) * n * n;
    const ya = y0 * n;
    const za = z0 * n * n;
    const d = this.data;
    const a = d[za + ya + x0]! + (d[za + ya + x1]! - d[za + ya + x0]!) * fx;
    const b = d[za + y1 + x0]! + (d[za + y1 + x1]! - d[za + y1 + x0]!) * fx;
    const c = d[z1 + ya + x0]! + (d[z1 + ya + x1]! - d[z1 + ya + x0]!) * fx;
    const e = d[z1 + y1 + x0]! + (d[z1 + y1 + x1]! - d[z1 + y1 + x0]!) * fx;
    const front = a + (b - a) * fy;
    return front + (c + (e - c) * fy - front) * fz;
  }

  /** Round blobs: 1 in the middle of a cell, 0 between cells. */
  private puff(u: number, v: number, w: number, cells: number): number {
    const x = u * cells;
    const y = v * cells;
    const z = w * cells;
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const z0 = Math.floor(z);
    let near = 9;
    for (let k = -1; k <= 1; k++) {
      for (let j = -1; j <= 1; j++) {
        for (let i = -1; i <= 1; i++) {
          const a = (x0 + i + cells) % cells;
          const b = (y0 + j + cells) % cells;
          const c = (z0 + k + cells) % cells;
          const dx = x0 + i + this.random(a, b, c, cells) - x;
          const dy = y0 + j + this.random(a, b, c, cells + 101) - y;
          const dz = z0 + k + this.random(a, b, c, cells + 211) - z;
          near = Math.min(near, dx * dx + dy * dy + dz * dz);
        }
      }
    }
    return Math.max(0, 1 - Math.sqrt(near));
  }

  private value(u: number, v: number, w: number, cells: number): number {
    const x = u * cells;
    const y = v * cells;
    const z = w * cells;
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const z0 = Math.floor(z);
    const ease = (t: number) => t * t * (3 - 2 * t);
    const fx = ease(x - x0);
    const fy = ease(y - y0);
    const fz = ease(z - z0);
    let sum = 0;
    for (let corner = 0; corner < 8; corner++) {
      const i = corner & 1;
      const j = (corner >> 1) & 1;
      const k = corner >> 2;
      const weight = (i ? fx : 1 - fx) * (j ? fy : 1 - fy) * (k ? fz : 1 - fz);
      sum += weight * this.random((x0 + i) % cells, (y0 + j) % cells, (z0 + k) % cells, cells + 307);
    }
    return sum;
  }

  private random(x: number, y: number, z: number, salt: number): number {
    let h = Math.imul(x + 1, 0x27d4eb2d) ^ Math.imul(y + 1, 0x165667b1) ^ Math.imul(z + 1, 0x1b873593);
    h = Math.imul(h ^ Math.imul(salt + this.seed, 0x85ebca6b), 0xc2b2ae35);
    h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
    return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
  }
}
