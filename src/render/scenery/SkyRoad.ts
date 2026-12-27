import { Color, ConeGeometry, CylinderGeometry, Group, Matrix4, Mesh, SphereGeometry, TorusGeometry, Vector3 } from "three";
import { FRONT, SceneryPart, type Site } from "./SceneryPart";

const RAINBOW = ["#ff6b6b", "#ffa94d", "#ffe066", "#69db7c", "#4dabf7", "#b197fc"].map((hex) => new Color(hex));
const PUFFS = ["#ffffff", "#fff4fb", "#f1f5ff"].map((hex) => new Color(hex));
const BALLOONS: readonly (readonly [string, string])[] = [["#ff6b8a", "#fff3f6"], ["#4dabf7", "#fff8dc"], ["#ffc531", "#ff8a4d"], ["#69c7a5", "#ffffff"]];
const TAU = Math.PI * 2;

/** A road above the clouds: heaps of cloud, islands that float, balloons, and rainbows to roll through. */
export class SkyRoad extends SceneryPart {
  private readonly puff = new SphereGeometry(1, 14, 10);

  build(site: Site): void {
    const { level, random } = site;
    for (const side of [-1, 1] as const) {
      for (let s = -30; s < level.plan.length + 40; s += 3.4 + random() * 2) this.cloud(site, side * (FRONT + 1.2 + random() * 1.4), s, 0.9 + random() * 0.8, -0.3);
      for (let s = -20; s < level.plan.length + 60; s += 13 + random() * 9) this.cloud(site, side * (22 + random() * 45), s, 3 + random() * 4.5, -4 + random() * 9);
      for (let s = side > 0 ? 40 : 96; s < level.plan.length; s += 105 + random() * 30) this.island(site, side * (20 + random() * 9), s);
      for (let s = side > 0 ? 88 : 30; s < level.plan.length; s += 120 + random() * 50) this.balloon(site, side * (15 + random() * 12), s);
    }
    for (let s = 118; s < level.plan.length - 70; s += 190) this.rainbow(site, s);
  }

  private spot(site: Site, x: number, s: number, up: number): Matrix4 {
    return new Matrix4().setPosition(x, this.height(site, s) + up, -s);
  }

  private cloud(site: Site, x: number, s: number, size: number, up: number): void {
    const writer = site.batch.at(s, site.materials.trim, false);
    const tint = this.pick(site, PUFFS);
    for (const [dx, dy, dz, r] of [[0, 0.3, 0, 1], [-0.9, 0, 0.2, 0.7], [0.9, 0.05, -0.2, 0.75], [0.3, 0.1, 0.8, 0.65]] as const) {
      writer.add(this.puff, this.spot(site, x + dx * size, s - dz * size, up + dy * size).scale(new Vector3(r * size, r * size * 0.72, r * size)), tint);
    }
  }

  /** A piece of land with a tree on it. Nobody knows what holds it. */
  private island(site: Site, x: number, s: number): void {
    const { batch, materials, trees, random } = site;
    const up = 1 + random() * 5;
    const writer = batch.at(s, materials.trim);
    writer.add(new ConeGeometry(4.2, 6, 9).rotateX(Math.PI), this.spot(site, x, s, up - 3), new Color("#a5764f"));
    writer.add(new CylinderGeometry(4.5, 4.2, 0.9, 18), this.spot(site, x, s, up + 0.2), new Color("#7ccf6a"));
    for (const [dx, high] of [[-1.4, 5], [1.5, 6.5]] as const) trees.tree(new Vector3(x + dx, this.height(site, s) + up + 0.5, -s), high, s);
  }

  private balloon(site: Site, x: number, s: number): void {
    const { materials, random } = site;
    const group = new Group();
    const [a, b] = this.pick(site, BALLOONS).map((hex) => new Color(hex)) as [Color, Color];
    for (let i = 0; i < 8; i++) {
      const paint = materials.carPaint.clone();
      paint.vertexColors = false;
      paint.color.copy(i % 2 ? a : b);
      group.add(new Mesh(new SphereGeometry(2.6, 6, 16, (i / 8) * TAU, TAU / 8).scale(1, 1.15, 1), paint));
    }
    const basket = materials.carPaint.clone();
    basket.vertexColors = false;
    basket.color.set("#a8733a");
    group.add(new Mesh(new CylinderGeometry(0.75, 0.6, 1, 12).translate(0, -4.6, 0), basket));
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) group.add(new Mesh(new CylinderGeometry(0.03, 0.03, 2.2, 4).translate(dx * 0.55, -3.2, dz * 0.55), basket));
    const high = this.height(site, s) + 7 + random() * 6;
    const phase = random() * TAU;
    let time = 0;
    site.add(group, (dt, viewer) => {
      group.visible = viewer.z + s > -12 && viewer.z + s < 330;
      if (!group.visible) return;
      time += dt;
      group.position.set(x + Math.sin(time * 0.23 + phase) * 1.6, high + Math.sin(time * 0.6 + phase) * 0.9, -s);
    });
  }

  private rainbow(site: Site, s: number): void {
    const writer = site.batch.at(s, site.materials.trim, false);
    RAINBOW.forEach((tint, i) => writer.add(new TorusGeometry(12.4 - i * 0.52, 0.27, 8, 48, Math.PI), this.spot(site, 0, s, -0.6), tint));
  }
}
