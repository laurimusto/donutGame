import { Color, DoubleSide, MeshPhysicalMaterial, MeshStandardMaterial, Vector2 } from "three";
import type { SurfaceName, TextureLibrary } from "./TextureLibrary";

/** Shared materials. One material = one draw call per street block. */
export class Materials {
  readonly asphalt: MeshStandardMaterial;
  readonly cobbles: MeshStandardMaterial;
  readonly pavement: MeshStandardMaterial;
  readonly grass: MeshStandardMaterial;
  readonly brick: MeshStandardMaterial;
  readonly plaster: MeshStandardMaterial;
  readonly siding: MeshStandardMaterial;
  readonly roof: MeshStandardMaterial;
  readonly wood: MeshStandardMaterial;
  readonly waffle: MeshStandardMaterial;
  /** Painted wood and metal trim. Colour comes from the mesh. */
  readonly trim: MeshStandardMaterial;
  readonly glass: MeshStandardMaterial;
  readonly carPaint: MeshPhysicalMaterial;
  readonly spilledIcing: MeshPhysicalMaterial;
  readonly roadPaint: MeshStandardMaterial;
  readonly leaves: MeshStandardMaterial;

  constructor(private readonly textures: TextureLibrary) {
    this.asphalt = this.tiled("asphalt", 1.1);
    this.cobbles = this.tiled("cobbles", 1.3);
    this.pavement = this.tiled("pavement", 1);
    this.grass = this.tiled("grass", 1);
    this.brick = this.tiled("brick", 1.2);
    this.plaster = this.tiled("plaster", 0.9);
    this.siding = this.tiled("siding", 1.1);
    this.roof = this.tiled("roof", 1.1);
    this.wood = this.tiled("wood", 1, 0.6);
    this.waffle = new MeshStandardMaterial({
      vertexColors: true,
      normalMap: textures.normals("plaster"),
      normalScale: new Vector2(1.4, 1.4),
      roughness: 0.72,
    });

    this.trim = new MeshStandardMaterial({ vertexColors: true, roughness: 0.55 });
    this.glass = new MeshStandardMaterial({ vertexColors: true, roughness: 0.06, metalness: 0.25, envMapIntensity: 1.5 });
    this.carPaint = new MeshPhysicalMaterial({ vertexColors: true, roughness: 0.38, clearcoat: 1, clearcoatRoughness: 0.06 });

    this.spilledIcing = new MeshPhysicalMaterial({
      color: new Color("#f27fa9"),
      normalMap: textures.normals("icing"),
      normalScale: new Vector2(1.5, 1.5),
      roughness: 0.2,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
    });

    this.roadPaint = new MeshStandardMaterial({
      map: textures.picture("paint"),
      transparent: true,
      roughness: 0.8,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });

    this.leaves = new MeshStandardMaterial({
      map: textures.picture("leaves"),
      vertexColors: true,
      alphaTest: 0.45,
      side: DoubleSide,
      roughness: 0.75,
    });
  }

  /** Everything a mod could change on the donut gets its own copy. */
  dough(): MeshPhysicalMaterial {
    const { map, normalMap, roughnessMap } = this.textures.surface("dough");
    return new MeshPhysicalMaterial({
      map,
      normalMap,
      roughnessMap,
      normalScale: new Vector2(1.1, 1.1),
      vertexColors: true,
      clearcoat: 0.12,
      clearcoatRoughness: 0.45,
      sheen: 0.35,
      sheenRoughness: 0.6,
      sheenColor: new Color("#ffcf8a"),
    });
  }

  icing(colour: string): MeshPhysicalMaterial {
    return new MeshPhysicalMaterial({
      color: new Color(colour),
      normalMap: this.textures.normals("icing"),
      normalScale: new Vector2(0.55, 0.55),
      vertexColors: true,
      roughness: 0.34,
      clearcoat: 0.7,
      clearcoatRoughness: 0.16,
    });
  }

  private tiled(name: SurfaceName, bump: number, roughness = 1): MeshStandardMaterial {
    const { map, normalMap, roughnessMap } = this.textures.surface(name);
    return new MeshStandardMaterial({
      map,
      normalMap,
      roughnessMap,
      roughness: roughnessMap ? 1 : Math.min(roughness, 0.92),
      normalScale: new Vector2(bump, bump),
      vertexColors: true,
    });
  }
}
