/** One pixel of a real-world material. */
export class Texel {
  /** Height in metres. Used for the normal map. */
  height = 0;
  r = 0.5;
  g = 0.5;
  b = 0.5;
  roughness = 0.8;

  /** Colour as shown on a screen, 0..255. */
  colour(r: number, g: number, b: number): this {
    this.r = r / 255;
    this.g = g / 255;
    this.b = b / 255;
    return this;
  }

  scale(k: number): this {
    this.r *= k;
    this.g *= k;
    this.b *= k;
    return this;
  }

  /** Moves the colour towards another one. `t` = 0..1. */
  blend(r: number, g: number, b: number, t: number): this {
    this.r += (r / 255 - this.r) * t;
    this.g += (g / 255 - this.g) * t;
    this.b += (b / 255 - this.b) * t;
    return this;
  }
}

/** A material that can be baked into image files. */
export abstract class Texture {
  readonly width: number = 1024;
  readonly height: number = 1024;
  /** How strongly dips are darkened. */
  readonly cavity: number = 0.35;
  /** The relief is saved this many times smaller. For things that nobody sees from close by. */
  readonly bumpsShrink: number = 1;
  readonly writesColour: boolean = true;
  readonly writesRoughness: boolean = true;

  protected constructor(
    readonly name: string,
    /** Real size of one tile, metres. */
    readonly metresU: number,
    readonly metresV: number,
  ) {}

  /** Describes the material at `u`, `v` (both 0..1, v goes up). */
  abstract shade(u: number, v: number, out: Texel): void;
}

export const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

export const smooth = (from: number, to: number, x: number) => {
  const t = clamp01((x - from) / (to - from));
  return t * t * (3 - 2 * t);
};

export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
