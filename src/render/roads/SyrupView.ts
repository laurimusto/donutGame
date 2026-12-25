import { Color, Group, Mesh, MeshPhysicalMaterial, Vector2 } from "three";
import type { Level } from "../../level/Level";
import type { SyrupPuddle } from "../../level/SyrupPuddle";
import type { Materials } from "../Materials";
import { pourSpill } from "../spill";

/** Dark, sticky puddles, and glowing ones. Those behind a lucky gate only show up when the luck is bad. */
export class SyrupView {
  readonly group = new Group();
  private readonly lava: MeshPhysicalMaterial;
  private time = 0;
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
    const lava = new MeshPhysicalMaterial({
      color: new Color("#3a0d02"),
      emissive: new Color("#ff5a12"),
      emissiveIntensity: 2.1,
      // The picture of the hot basalt lets the light through its cracks.
      emissiveMap: materials.bumps("icing"),
      normalMap: materials.bumps("icing"),
      normalScale: new Vector2(1.6, 1.6),
      roughness: 0.5,
    });
    this.lava = lava;
    for (const puddle of level.syrup) this.pour(level, puddle, syrup);
    for (const puddle of level.lava) this.pour(level, puddle, lava);
  }

  private pour(level: Level, puddle: SyrupPuddle, material: MeshPhysicalMaterial): void {
    const mesh = new Mesh(pourSpill(level, puddle), material);
    mesh.receiveShadow = true;
    this.puddles.set(puddle, mesh);
    this.group.add(mesh);
  }

  update(dt: number): void {
    this.time += dt;
    this.lava.emissiveIntensity = 2.1 + 0.5 * Math.sin(this.time * 3.1); // it breathes
    for (const [puddle, mesh] of this.puddles) mesh.visible = puddle.isThere;
  }
}
