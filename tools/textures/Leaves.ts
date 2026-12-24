import { Picture } from "./Picture";
import { TileNoise } from "./TileNoise";

const LEAVES = 210;

/** A see-through clump of leaves. Trees are built from many of these cards. */
export class Leaves extends Picture {
  private readonly noise = new TileNoise(151);

  constructor() {
    super("leaves", 512, 512, 4);
  }

  draw(): Buffer {
    const out = Buffer.alloc(this.width * this.height * 4);
    // Give clear pixels a leaf colour, so edges do not turn dark when shrunk.
    for (let i = 0; i < out.length; i += 4) out.set([74, 104, 42, 0], i);
    for (let i = 0; i < LEAVES; i++) this.leaf(out, i);
    return out;
  }

  private leaf(out: Buffer, index: number): void {
    const pick = (salt: number) => this.noise.cell(index, index >> 8, salt);
    const angle = pick(1) * Math.PI * 2;
    const distance = Math.sqrt(pick(2)) * 212;
    const cx = 256 + Math.cos(angle) * distance;
    const cy = 256 + Math.sin(angle) * distance;
    const turn = angle + (pick(3) - 0.5) * 2.4;
    const length = 27 + pick(4) * 17;
    const width = length * (0.36 + pick(5) * 0.12);
    const depth = index / LEAVES; // later leaves lie on top and catch more light
    const light = 0.5 + depth * 0.42 + (pick(6) - 0.5) * 0.24;
    const yellow = pick(7) ** 3;
    const cos = Math.cos(turn);
    const sin = Math.sin(turn);

    const reach = Math.ceil(length);
    for (let y = Math.floor(cy - reach); y <= cy + reach; y++) {
      for (let x = Math.floor(cx - reach); x <= cx + reach; x++) {
        if (x < 0 || y < 0 || x >= this.width || y >= this.height) continue;
        const along = ((x - cx) * cos + (y - cy) * sin) / length;
        const across = (-(x - cx) * sin + (y - cy) * cos) / width;
        if (Math.abs(along) >= 1) continue;
        const edge = (1 - along * along) ** 0.8 * (1 - along * 0.25) - Math.abs(across);
        if (edge <= 0) continue;
        const rib = Math.abs(across) < 0.07 ? 1.18 : 1;
        const vein = 1 + 0.06 * Math.sin((along * 9 + Math.abs(across) * 3) * Math.PI);
        const half = across > 0 ? 1.06 : 0.9;
        const k = light * rib * vein * half;
        const i = (y * this.width + x) * 4;
        out[i] = Math.min(255, (104 + yellow * 90) * k);
        out[i + 1] = Math.min(255, (146 + yellow * 34) * k);
        out[i + 2] = Math.min(255, 58 * k);
        out[i + 3] = 255;
      }
    }
  }
}

/** Old road paint: solid in the middle, worn through by tyres. */
export class RoadPaint extends Picture {
  private readonly noise = new TileNoise(163);

  constructor() {
    super("paint", 256, 256, 4);
  }

  draw(): Buffer {
    const out = Buffer.alloc(this.width * this.height * 4);
    for (let y = 0, i = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++, i += 4) {
        const u = x / this.width;
        const v = y / this.height;
        const wear = this.noise.fbm(u, v, 5, 4) * 0.6 + this.noise.fbm(u, v, 48, 2) * 0.75;
        const grey = 226 + this.noise.fbm(u, v, 9, 3) * 22;
        out.set([grey, grey * 0.99, grey * 0.94, Math.max(0, Math.min(1, 0.95 - wear * 1.7)) * 235], i);
      }
    }
    return out;
  }
}
