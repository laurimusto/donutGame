import { Color, MeshPhysicalMaterial, MeshStandardMaterial, Vector2 } from "three";
import type { TextureLibrary } from "./TextureLibrary";

/** Dough, icing and rolling pins. They stay when the street changes. */
export class KitchenMaterials {
  constructor(private readonly textures: TextureLibrary) {}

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

  /** Baked things in any colour. The colour comes from the mesh. */
  crumb(): MeshPhysicalMaterial {
    return new MeshPhysicalMaterial({ normalMap: this.textures.normals("dough"), normalScale: new Vector2(0.8, 0.8), vertexColors: true, roughness: 0.6, clearcoat: 0.2, clearcoatRoughness: 0.4 });
  }

  /** Dough you can look through, with a glowing edge. The glow has the colour of `emissive`. */
  ghost(): MeshStandardMaterial {
    const { map, normalMap } = this.textures.surface("dough");
    const material = new MeshStandardMaterial({ map, normalMap, normalScale: new Vector2(0.7, 0.7), vertexColors: true, roughness: 0.55, transparent: true });
    material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <emissivemap_fragment>",
        "totalEmissiveRadiance *= 0.06 + 1.1 * pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 2.6);",
      );
    };
    return material;
  }

  wood(): MeshStandardMaterial {
    const { map, normalMap } = this.textures.surface("wood");
    return new MeshStandardMaterial({ map, normalMap, roughness: 0.6, color: new Color("#f3dcb8") });
  }

  icing(): MeshPhysicalMaterial {
    return new MeshPhysicalMaterial({
      normalMap: this.textures.normals("icing"),
      normalScale: new Vector2(0.55, 0.55),
      vertexColors: true,
      roughness: 0.34,
      clearcoat: 0.7,
      clearcoatRoughness: 0.16,
      iridescenceIOR: 1.9,
      iridescenceThicknessMinimum: 180,
      iridescenceThicknessMaximum: 520,
    });
  }
}
