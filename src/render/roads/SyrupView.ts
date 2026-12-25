import { Color, Group, Mesh, MeshPhysicalMaterial, Vector2 } from "three";
import type { Level } from "../../level/Level";
import type { SyrupPuddle } from "../../level/SyrupPuddle";
import type { Materials } from "../Materials";
import { pourSpill } from "../spill";

/** Dark, sticky puddles. Those behind a lucky gate only show up when the luck is bad. */
export class SyrupView {
  readonly group = new Group();
  private readonly puddles = new Map<SyrupPuddle, Mesh>();

  constructor(level: Level, materials: Materials) {
    const syrup = new MeshPhysicalMaterial({
      color: new Color("#8a3b06"),
      emissive: new Color("#5a2200"),
      emissiveIntensity: 0.55,
      // Seen from the road, a glossy puddle would only mirror the sky.
      envMapIntensity: 0.3,
      specularIntensity: 0.35,
      normalMap: materials.bumps("icing"),
      normalScale: new Vector2(0.9, 0.9),
      roughness: 0.16,
    });
    for (const puddle of level.syrup) {
      const mesh = new Mesh(pourSpill(level, puddle), syrup);
      mesh.receiveShadow = true;
      this.puddles.set(puddle, mesh);
      this.group.add(mesh);
    }
  }

  update(): void {
    for (const [puddle, mesh] of this.puddles) mesh.visible = puddle.isThere;
  }
}
