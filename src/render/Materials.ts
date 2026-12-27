import { Color, DoubleSide, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, Vector2, type Texture } from "three";
import { Surface } from "../physics/Surface";
import type { BumpName, SurfaceName, TextureLibrary } from "./TextureLibrary";

/** How strong the bumps of each surface look. */
const BUMPS: Partial<Record<SurfaceName, number>> = { asphalt: 1.1, cobbles: 1.3, snow: 1.5, planks: 1.2, gravel: 1.3, brick: 1.2, plaster: 0.9, siding: 1.1, roof: 1.1, chocolate: 1.2, sand: 1.2, basalt: 1.4, moondust: 1.5, ice: 0.8 };

/** Which picture belongs to which physics surface, and how many metres it covers. */
const ROADS = new Map<Surface, { name: SurfaceName; tile: number }>([
  [Surface.Asphalt, { name: "asphalt", tile: 4 }],
  [Surface.Cobbles, { name: "cobbles", tile: 2.4 }],
  [Surface.Snow, { name: "snow", tile: 3.2 }],
  [Surface.Planks, { name: "planks", tile: 2.4 }],
  [Surface.Gravel, { name: "gravel", tile: 3 }],
  [Surface.Chocolate, { name: "chocolate", tile: 2.4 }],
  [Surface.Sand, { name: "sand", tile: 3 }],
  [Surface.Basalt, { name: "basalt", tile: 3.4 }],
  [Surface.Ice, { name: "ice", tile: 5 }],
  [Surface.MoonDust, { name: "moondust", tile: 4 }],
  [Surface.Waffle, { name: "wafer", tile: 2.6 }],
]);

/** Shared materials of one street. One material = one draw call per street block. */
export class Materials {
  readonly waffle: MeshStandardMaterial;
  /** Painted wood and metal trim. Colour comes from the mesh. */
  readonly trim: MeshStandardMaterial;
  readonly glass: MeshStandardMaterial;
  /** Things that shine by themselves: lamps, bulbs, lit windows. */
  readonly glow: MeshBasicMaterial;
  readonly carPaint: MeshPhysicalMaterial;
  readonly spilledIcing: MeshPhysicalMaterial;
  readonly roadPaint: MeshStandardMaterial;
  readonly leaves: MeshStandardMaterial;
  /** Same leaves, but in any colour: snow, autumn. */
  readonly tintedLeaves: MeshStandardMaterial;

  private readonly tiled = new Map<string, MeshStandardMaterial>();

  constructor(private readonly textures: TextureLibrary) {
    this.waffle = new MeshStandardMaterial({
      vertexColors: true,
      normalMap: textures.normals("plaster"),
      normalScale: new Vector2(1.4, 1.4),
      roughness: 0.72,
    });

    this.trim = new MeshStandardMaterial({ vertexColors: true, roughness: 0.55 });
    this.glass = new MeshStandardMaterial({ vertexColors: true, roughness: 0.06, metalness: 0.25, envMapIntensity: 1.5 });
    this.glow = new MeshBasicMaterial({ vertexColors: true });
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
    this.tintedLeaves = Materials.tintable(this.leaves.clone(), 6.7);
  }

  /** A surface that repeats, such as brick or grass. */
  surface(name: SurfaceName): MeshStandardMaterial {
    const known = this.tiled.get(name);
    if (known) return known;
    const { map, normalMap, roughnessMap } = this.textures.surface(name);
    const bump = BUMPS[name] ?? 1;
    const material = new MeshStandardMaterial({
      map,
      normalMap,
      roughnessMap,
      roughness: roughnessMap ? 1 : name === "wood" ? 0.6 : 0.92,
      normalScale: new Vector2(bump, bump),
      vertexColors: true,
    });
    this.tiled.set(name, material);
    return material;
  }

  /** The same surface, but only its light and dark. The mesh brings the colour. */
  tintedSurface(name: SurfaceName): MeshStandardMaterial {
    const key = `tinted-${name}`;
    const known = this.tiled.get(key) ?? Materials.tintable(this.surface(name).clone(), name === "grass" ? 8.8 : 2);
    this.tiled.set(key, known);
    return known;
  }

  /** What a physics surface looks like, and the size of one tile in metres. */
  road(surface: Surface): { material: MeshStandardMaterial; tile: number } {
    if (surface === Surface.Wet) return { material: this.wetAsphalt(), tile: 4 };
    const { name, tile } = ROADS.get(surface) ?? ROADS.get(Surface.Asphalt)!;
    return { material: this.surface(name), tile };
  }

  /** Darker than dry asphalt, and it mirrors the sky. */
  private wetAsphalt(): MeshStandardMaterial {
    const known = this.tiled.get("wet") ?? this.surface("asphalt").clone();
    known.color.set("#8b929c");
    known.roughness = 0.34;
    known.metalness = 0.12;
    known.envMapIntensity = 1.5;
    known.normalScale.set(0.55, 0.55);
    this.tiled.set("wet", known);
    return known;
  }

  /** Turns the picture grey. `gain` brings its average back to 1. */
  private static tintable(material: MeshStandardMaterial, gain: number): MeshStandardMaterial {
    material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <map_fragment>",
        `vec4 picture = texture2D( map, vMapUv );
        diffuseColor *= vec4( vec3( dot( picture.rgb, vec3( 0.3, 0.6, 0.1 ) ) * ${gain.toFixed(2)} ), picture.a );`,
      );
    };
    material.customProgramCacheKey = () => `tinted-${gain}`;
    return material;
  }

  bumps(name: BumpName): Texture {
    return this.textures.normals(name);
  }
}
