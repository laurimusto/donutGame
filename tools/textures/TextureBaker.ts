import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";
import type { Picture } from "./Picture";
import { clamp01, Texel, type Texture } from "./Texture";

/** Turns a described material into colour, normal and roughness images. */
export class TextureBaker {
  constructor(private readonly folder: string) {}

  async bake(texture: Texture): Promise<void> {
    await mkdir(this.folder, { recursive: true });
    const { width, height, name } = texture;
    const heights = new Float32Array(width * height);
    const colour = new Float32Array(width * height * 3);
    const roughness = Buffer.alloc(width * height);
    const texel = new Texel();

    for (let y = 0, i = 0; y < height; y++) {
      const v = 1 - (y + 0.5) / height;
      for (let x = 0; x < width; x++, i++) {
        texture.shade((x + 0.5) / width, v, texel);
        heights[i] = texel.height;
        colour[i * 3] = texel.r;
        colour[i * 3 + 1] = texel.g;
        colour[i * 3 + 2] = texel.b;
        roughness[i] = clamp01(texel.roughness) * 255;
      }
    }

    const image = (data: Buffer, channels: 1 | 3) => sharp(data, { raw: { width, height, channels } });
    if (texture.writesColour) {
      await image(this.shadeCavities(texture, heights, colour), 3)
        .webp({ quality: 78, effort: 4 })
        .toFile(join(this.folder, `${name}-colour.webp`));
    }
    await image(this.normals(texture, heights), 3)
      .resize(width / texture.bumpsShrink, height / texture.bumpsShrink)
      .webp({ quality: 80, smartSubsample: true, effort: 6 })
      .toFile(join(this.folder, `${name}-normal.webp`));
    if (texture.writesRoughness) {
      await image(roughness, 1)
        .resize(width / 2, height / 2)
        .toColourspace("b-w")
        .jpeg({ quality: 80, mozjpeg: true })
        .toFile(join(this.folder, `${name}-rough.jpg`));
    }
  }

  async save(picture: Picture): Promise<void> {
    await mkdir(this.folder, { recursive: true });
    const { name, width, height, channels } = picture;
    await sharp(picture.draw(), { raw: { width, height, channels } })
      .webp({ quality: 84, alphaQuality: 90, effort: 4 })
      .toFile(join(this.folder, `${name}.webp`));
  }

  /** Dips catch less light, so the colour gets darker there. */
  private shadeCavities(texture: Texture, heights: Float32Array, colour: Float32Array): Buffer {
    const { width, height, cavity } = texture;
    const blurred = this.blur(this.blur(heights, width, height, 6), width, height, 10);
    let spread = 1e-9;
    for (let i = 0; i < heights.length; i += 7) spread += Math.abs(heights[i]! - blurred[i]!);
    spread /= heights.length / 7;

    const out = Buffer.alloc(colour.length);
    for (let i = 0; i < heights.length; i++) {
      const dip = Math.max(-1.5, Math.min(3, (blurred[i]! - heights[i]!) / (spread * 2)));
      const light = 1 - cavity * (dip > 0 ? dip / 3 : dip / 12);
      for (let c = 0; c < 3; c++) out[i * 3 + c] = clamp01(colour[i * 3 + c]! * light) * 255 + 0.5;
    }
    return out;
  }

  private normals(texture: Texture, heights: Float32Array): Buffer {
    const { width, height, metresU, metresV } = texture;
    const out = Buffer.alloc(width * height * 3);
    const stepU = (2 * metresU) / width;
    const stepV = (2 * metresV) / height;
    for (let y = 0, i = 0; y < height; y++) {
      const up = ((y - 1 + height) % height) * width;
      const down = ((y + 1) % height) * width;
      for (let x = 0; x < width; x++, i++) {
        const left = heights[y * width + ((x - 1 + width) % width)]!;
        const right = heights[y * width + ((x + 1) % width)]!;
        const nx = (left - right) / stepU;
        const ny = (heights[down + x]! - heights[up + x]!) / stepV;
        const size = 127.5 / Math.sqrt(nx * nx + ny * ny + 1);
        out[i * 3] = nx * size + 128;
        out[i * 3 + 1] = ny * size + 128;
        out[i * 3 + 2] = size + 128;
      }
    }
    return out;
  }

  /** Box blur that wraps around the edges, first sideways, then down. */
  private blur(source: Float32Array, width: number, height: number, radius: number): Float32Array {
    const middle = new Float32Array(source.length);
    const out = new Float32Array(source.length);
    const share = 1 / (radius * 2 + 1);
    for (let y = 0; y < height; y++) {
      const row = y * width;
      let sum = 0;
      for (let k = -radius; k <= radius; k++) sum += source[row + ((k + width) % width)]!;
      for (let x = 0; x < width; x++) {
        middle[row + x] = sum * share;
        sum += source[row + ((x + radius + 1) % width)]! - source[row + ((x - radius + width) % width)]!;
      }
    }
    for (let x = 0; x < width; x++) {
      let sum = 0;
      for (let k = -radius; k <= radius; k++) sum += middle[((k + height) % height) * width + x]!;
      for (let y = 0; y < height; y++) {
        out[y * width + x] = sum * share;
        sum += middle[((y + radius + 1) % height) * width + x]! - middle[((y - radius + height) % height) * width + x]!;
      }
    }
    return out;
  }
}
