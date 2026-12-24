/** A plain image, for things that are not a tiling material. */
export abstract class Picture {
  protected constructor(
    readonly name: string,
    readonly width: number,
    readonly height: number,
    readonly channels: 3 | 4,
  ) {}

  /** Raw pixels, top row first. */
  abstract draw(): Buffer;
}
