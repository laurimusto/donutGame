import { MirroredRepeatWrapping, RepeatWrapping, SRGBColorSpace, TextureLoader, type Texture } from "three";

export type SurfaceName =
  | "dough" | "asphalt" | "cobbles" | "pavement" | "snow" | "planks" | "gravel"
  | "chocolate" | "sand" | "basalt" | "moondust" | "wafer" | "ice"
  | "grass" | "brick" | "plaster" | "siding" | "roof" | "wood";
export type BumpName = SurfaceName | "icing" | "water";
export type SkyName =
  | "sky" | "sky-winter" | "sky-sunset" | "sky-autumn" | "sky-night"
  | "sky-candy" | "sky-desert" | "sky-rain" | "sky-lava" | "sky-space";
export type PictureName = SkyName | "leaves" | "paint";

/** What a street needs besides the things every street has. */
export interface TextureList {
  surfaces?: readonly SurfaceName[];
  bumps?: readonly BumpName[];
  pictures?: readonly PictureName[];
}

const WITH_ROUGHNESS: readonly SurfaceName[] = ["dough", "asphalt", "cobbles", "pavement", "snow", "planks", "gravel", "chocolate", "sand", "basalt", "moondust", "wafer", "ice"];
const EVERYWHERE: TextureList = {
  surfaces: ["dough", "asphalt", "pavement", "wafer", "grass", "brick", "plaster", "siding", "roof", "wood"],
  bumps: ["icing"],
  pictures: ["leaves", "paint"],
};

export interface SurfaceMaps {
  map: Texture;
  normalMap: Texture;
  roughnessMap: Texture | null;
}

/** Loads every image once, when a street first needs it. */
export class TextureLibrary {
  private readonly images = new Map<string, Texture>();
  private readonly loader: TextureLoader;

  constructor(folder: string) {
    this.loader = new TextureLoader().setPath(folder);
  }

  /** Makes sure that everything on the list is here. */
  async need(list: TextureList, onProgress: (done: number) => void = () => {}): Promise<void> {
    const missing = [...TextureLibrary.filesOf(EVERYWHERE), ...TextureLibrary.filesOf(list)].filter((file) => !this.images.has(file));
    let done = 0;
    await Promise.all(
      missing.map(async (file) => {
        this.images.set(file, this.prepare(await this.loader.loadAsync(file), file));
        onProgress(++done / missing.length);
      }),
    );
  }

  get all(): Iterable<Texture> {
    return this.images.values();
  }

  surface(name: SurfaceName): SurfaceMaps {
    return {
      map: this.get(`${name}-colour.webp`),
      normalMap: this.get(`${name}-normal.webp`),
      roughnessMap: this.images.get(`${name}-rough.jpg`) ?? null,
    };
  }

  normals(name: BumpName): Texture {
    return this.get(`${name}-normal.webp`);
  }

  picture(name: PictureName): Texture {
    return this.get(`${name}.webp`);
  }

  private static filesOf({ surfaces = [], bumps = [], pictures = [] }: TextureList): string[] {
    return [
      ...surfaces.flatMap((name) => [`${name}-colour.webp`, `${name}-normal.webp`]),
      ...surfaces.filter((name) => WITH_ROUGHNESS.includes(name)).map((name) => `${name}-rough.jpg`),
      ...bumps.map((name) => `${name}-normal.webp`),
      ...pictures.map((name) => `${name}.webp`),
    ];
  }

  private get(file: string): Texture {
    const texture = this.images.get(file);
    if (!texture) throw new Error(`Texture not loaded: ${file}`);
    return texture;
  }

  private prepare(texture: Texture, file: string): Texture {
    const isSky = file.startsWith("sky");
    if (file.endsWith(".webp") && !file.endsWith("-normal.webp")) texture.colorSpace = SRGBColorSpace;
    texture.wrapS = isSky ? MirroredRepeatWrapping : RepeatWrapping;
    texture.wrapT = isSky ? texture.wrapT : RepeatWrapping;
    texture.anisotropy = 8;
    return texture;
  }
}
