import { CapsuleGeometry, Color, CylinderGeometry, Matrix4, Quaternion, SphereGeometry, Vector3, type BufferGeometry } from "three";
import { MeshWriter } from "../MeshWriter";
import { RockBuilder } from "./RockBuilder";
import { FRONT, SceneryPart, type Site } from "./SceneryPart";

const GREEN = new Color("#5f8f4e");
const FLOWER = new Color("#ff6fa8");
const BANDS = ["#e0a084", "#ffcfae", "#cf8a6c", "#ffe2c6", "#e6ac8c"].map((hex) => new Color(hex));
const UP = new Vector3(0, 1, 0);

/** A tall cactus with arms, one metre high. Also stands on the road, only smaller. */
export function cactus(): BufferGeometry {
  const writer = new MeshWriter();
  const still = new Matrix4();
  const limb = (radius: number, from: Vector3, to: Vector3) => {
    const along = to.clone().sub(from);
    const turn = new Quaternion().setFromUnitVectors(UP, along.clone().normalize());
    writer.add(new CapsuleGeometry(radius, along.length(), 6, 12), new Matrix4().makeRotationFromQuaternion(turn).setPosition(from.clone().lerp(to, 0.5)), GREEN);
  };
  const p = (x: number, y: number, z = 0) => new Vector3(x, y, z);
  limb(0.11, p(0, 0), p(0, 0.88));
  limb(0.062, p(0.05, 0.36), p(0.25, 0.4));
  limb(0.062, p(0.25, 0.4), p(0.27, 0.68));
  limb(0.055, p(-0.05, 0.5), p(-0.22, 0.54));
  limb(0.055, p(-0.22, 0.54), p(-0.24, 0.78));
  for (const [x, y, z] of [[0, 1, 0], [0.27, 0.75, 0], [-0.24, 0.84, 0]] as const) writer.add(new SphereGeometry(0.035, 8, 6), still.makeTranslation(x, y, z), FLOWER);
  return writer.build();
}

/** Red walls of stone, boulders and cacti. */
export class CanyonWalls extends SceneryPart {
  private readonly cactus = cactus();

  build(site: Site): void {
    for (const side of [-1, 1] as const) {
      this.towers(site, side);
      this.boulders(site, side);
    }
  }

  /** Round towers in front of the wall, made of layers, so the canyon never looks like a trench. */
  private towers(site: Site, side: number): void {
    const { level, batch, materials, random } = site;
    const stone = materials.surface("sand");
    for (let s = -20; s < level.plan.length + 40; s += 17 + random() * 20) {
      const writer = batch.at(s, stone);
      const wide = 3 + random() * 4.5;
      const middle = new Vector3(side * (FRONT + 8.5 + random() * 7 + wide * 0.4), this.height(site, s) - 3, -s);
      const layers = 6 + Math.floor(random() * 6);
      const first = Math.floor(random() * BANDS.length);
      let y = 0;
      let radius = wide;
      for (let i = 0; i < layers; i++) {
        const high = 1.4 + random() * 2.6;
        const next = radius * (0.88 + random() * 0.13);
        const geometry = new CylinderGeometry(next * (i % 2 ? 0.93 : 1), radius, high, 13);
        const uv = geometry.getAttribute("uv");
        for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * wide * 2, (uv.getY(k) * high) / 3);
        const place = new Matrix4().makeRotationY(random() * 6).scale(new Vector3(1, 1, 0.8 + random() * 0.5)).setPosition(middle.x, middle.y + y + high / 2, middle.z);
        writer.add(geometry, place, BANDS[(i + first) % BANDS.length]!.clone().multiplyScalar(0.9 + random() * 0.25));
        y += high * 0.97;
        radius = next;
      }
    }
  }

  private boulders(site: Site, side: number): void {
    const { level, batch, materials, random } = site;
    for (let s = -26; s < level.plan.length + 10; s += 3 + random() * 6) {
      const far = random() ** 1.5 * 4.5;
      const foot = new Vector3(side * (FRONT + 0.7 + far), this.height(site, s) + 0.02 + far * 0.1, -s);
      if (random() < 0.42) {
        const size = 1.7 + random() * 2.4;
        const place = new Matrix4().makeRotationY(random() * 6).scale(new Vector3(size, size, size)).setPosition(foot);
        batch.at(s, materials.trim).add(this.cactus, place, new Color(1, 1, 1).multiplyScalar(0.8 + random() * 0.35));
        continue;
      }
      const size = 0.7 + random() ** 2 * 3;
      const place = new Matrix4().makeRotationY(random() * 6).scale(new Vector3(size, size * (0.7 + random() * 0.6), size)).setPosition(foot);
      const tint = BANDS[Math.floor(random() * BANDS.length)]!.clone().multiplyScalar(0.95 + random() * 0.3);
      batch.at(s, materials.surface("sand")).add(RockBuilder.rock(Math.floor(random() * 9), 0.9, false), place, tint);
    }
  }
}
