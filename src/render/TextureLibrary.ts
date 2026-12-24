import { MirroredRepeatWrapping, RepeatWrapping, SRGBColorSpace, TextureLoader, type Texture } from "three";

const SURFACES = ["dough", "asphalt", "cobbles", "pavement", "grass", "brick", "plaster", "siding", "roof", "wood"] as const;
const BUMPS_ONLY = ["icing"] as const;
const WITH_ROUGHNESS: readonly string[] = ["dough", "asphalt", "cobbles", "pavement"];
const PICTURES = ["leaves", "paint", "sky"] as const;

export type SurfaceName = (typeof SURFACES)[number];
export type BumpName = SurfaceName | (typeof BUMPS_ONLY)[number];
export type PictureName = (typeof PICTURES)[number];

export interface SurfaceMaps {
  map: Texture;
  normalMap: Texture;
  roughnessMap: Texture | null;
}

/** Loads every image once and hands them out by name. */
export class TextureLibrary {
  private readonly images = new Map<string, Texture>();

  private constructor() {}

  static async load(folder: string, onProgress: (done: number) => void): Promise<TextureLibrary> {
    const library = new TextureLibrary();
    const loader = new TextureLoader().setPath(folder);
    const files = [
      ...SURFACES.flatMap((name) => [`${name}-colour.webp`, `${name}-normal.jpg`]),
      ...BUMPS_ONLY.map((name) => `${name}-normal.jpg`),
      ...WITH_ROUGHNESS.map((name) => `${name}-rough.jpg`),
      ...PICTURES.map((name) => `${name}.webp`),
    ];
    let done = 0;
    await Promise.all(
      files.map(async (file) => {
        library.images.set(file, library.prepare(await loader.loadAsync(file), file));
        onProgress(++done / files.length);
      }),
    );
    return library;
  }

  get all(): Iterable<Texture> {
    return this.images.values();
  }

  surface(name: SurfaceName): SurfaceMaps {
    return {
      map: this.get(`${name}-colour.webp`),
      normalMap: this.get(`${name}-normal.jpg`),
      roughnessMap: this.images.get(`${name}-rough.jpg`) ?? null,
    };
  }

  normals(name: BumpName): Texture {
    return this.get(`${name}-normal.jpg`);
  }

  picture(name: PictureName): Texture {
    return this.get(`${name}.webp`);
  }

  private get(file: string): Texture {
    const texture = this.images.get(file);
    if (!texture) throw new Error(`Texture not loaded: ${file}`);
    return texture;
  }

  private prepare(texture: Texture, file: string): Texture {
    const isColour = file.endsWith(".webp");
    if (isColour) texture.colorSpace = SRGBColorSpace;
    texture.wrapS = file === "sky.webp" ? MirroredRepeatWrapping : RepeatWrapping;
    texture.wrapT = file === "sky.webp" ? texture.wrapT : RepeatWrapping;
    texture.anisotropy = 8;
    return texture;
  }
}
