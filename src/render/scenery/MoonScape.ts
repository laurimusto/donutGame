import { Color, CylinderGeometry, Matrix4, Mesh, MeshPhysicalMaterial, SphereGeometry, TorusGeometry, Vector3 } from "three";
import { RockBuilder } from "./RockBuilder";
import { FRONT, SceneryPart, type Site } from "./SceneryPart";

const DUST = new Color("#c9c9d2");
const FOIL = new Color("#e8b64a");
const WHITE = new Color("#f4f4f8");
const DARK = new Color("#3a3d48");
const PINK = new Color("#ff5fa2");
const LIT = new Color(2.6, 1.9, 1);
const size = (x: number, y: number, z: number) => new Vector3(x, y, z);

/** Craters, boulders, a base with glass domes, and a lander now and then. */
export class MoonScape extends SceneryPart {
  build(site: Site): void {
    const { length } = site.level.plan;
    for (const side of [-1, 1] as const) {
      this.craters(site, side);
      this.boulders(site, side);
      for (let s = side > 0 ? 60 : 130; s < length - 20; s += 150) this.dome(site, side, s);
      for (let s = side > 0 ? 125 : 215; s < length - 20; s += 260) this.lander(site, side, s);
      for (let s = side > 0 ? 24 : 40; s < length; s += 74) this.flag(site, side, s);
    }
  }

  private craters(site: Site, side: number): void {
    const { level, batch, materials, random } = site;
    const stone = materials.surface("moondust");
    for (let s = -10; s < level.plan.length + 20; s += 15 + random() * 22) {
      const radius = 1.6 + random() ** 2 * 6;
      const far = FRONT + 1.5 + radius + random() * 18;
      const foot = new Vector3(side * far, this.height(site, s) + 0.1 + Math.max(0, far - 12) * 0.05, -s);
      const rim = new TorusGeometry(radius, radius * 0.22, 10, 34).rotateX(Math.PI / 2).scale(1, 0.62, 1);
      const uv = rim.getAttribute("uv");
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * radius * 1.5, uv.getY(i) * 0.6);
      batch.at(s, stone).add(rim, new Matrix4().makeRotationX(Math.atan(-level.hills.slopeAt(s))).setPosition(foot), DUST);
    }
  }

  private boulders(site: Site, side: number): void {
    const { level, batch, materials, random } = site;
    const stone = materials.surface("moondust");
    for (let s = -26; s < level.plan.length + 20; s += 3.5 + random() * 7) {
      const far = random() ** 1.3 * 24;
      const big = 0.4 + random() ** 3 * 4;
      const place = new Matrix4()
        .makeRotationY(random() * 6)
        .scale(size(big, big * (0.7 + random() * 0.6), big))
        .setPosition(side * (FRONT + 0.6 + far), this.height(site, s) + Math.max(0, far - 3) * 0.05 - big * 0.08, -s);
      batch.at(s, stone).add(RockBuilder.rock(Math.floor(random() * 9), 1.3, false), place, DUST.clone().multiplyScalar(0.75 + random() * 0.35));
    }
  }

  /** A greenhouse for strawberries. */
  private dome(site: Site, side: number, s: number): void {
    const { batch, materials } = site;
    const radius = 5.2;
    const foot = new Vector3(side * (FRONT + radius + 2), this.height(site, s) + 0.5, -s);
    const at = (x: number, y: number, z: number) => new Matrix4().setPosition(foot.x + x, foot.y + y, foot.z + z);
    const trim = batch.at(s, materials.trim);
    trim.add(new CylinderGeometry(radius + 0.25, radius + 0.7, 1.5, 36), at(0, 0, 0), WHITE);
    trim.add(new TorusGeometry(radius, 0.13, 8, 48).rotateX(Math.PI / 2), at(0, 0.8, 0), PINK);
    for (let i = 0; i < 6; i++) {
      trim.add(new TorusGeometry(radius, 0.07, 6, 40, Math.PI), new Matrix4().makeRotationY((i / 6) * Math.PI).setPosition(foot.x, foot.y + 0.75, foot.z), WHITE);
    }
    const plants = [new Color("#3f8f4a"), new Color("#5cab52"), new Color("#d9263f")];
    for (let i = 0; i < 40; i++) {
      const angle = i * 2.4;
      const far = Math.sqrt(i / 40) * (radius - 0.8);
      trim.add(new SphereGeometry(i % 3 === 2 ? 0.2 : 0.55, 8, 6), at(Math.cos(angle) * far, 1 + (i % 3 === 2 ? 0.55 : 0), Math.sin(angle) * far), plants[i % 3]!);
    }
    batch.at(s, materials.glow, false).add(new CylinderGeometry(0.5, 0.5, 0.12, 20), at(0, 4.4, 0), LIT);
    const glass = new Mesh(
      new SphereGeometry(radius - 0.05, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2),
      new MeshPhysicalMaterial({ color: "#cfe6ff", roughness: 0.05, metalness: 0, transparent: true, opacity: 0.22, clearcoat: 1, depthWrite: false }),
    );
    glass.position.set(foot.x, foot.y + 0.75, foot.z);
    site.add(glass);
  }

  private lander(site: Site, side: number, s: number): void {
    const { batch, materials } = site;
    const foot = new Vector3(side * (FRONT + 5), this.height(site, s) + 0.1, -s);
    const trim = batch.at(s, materials.trim);
    const metal = batch.at(s, materials.carPaint);
    const at = (x: number, y: number, z: number) => new Matrix4().setPosition(foot.x + x, foot.y + y, foot.z + z);
    metal.add(new CylinderGeometry(1.7, 1.7, 1.2, 8), at(0, 2, 0), FOIL);
    trim.add(new CylinderGeometry(1.05, 1.35, 1.5, 8), at(0, 3.3, 0), WHITE);
    trim.add(new SphereGeometry(0.75, 16, 10), at(0, 4.05, 0), WHITE);
    trim.box(size(0.7, 0.5, 0.1), at(0, 3.5, 1.2), DARK);
    trim.add(new CylinderGeometry(0.35, 0.75, 0.7, 16), at(0, 1.1, 0), DARK);
    for (let i = 0; i < 4; i++) {
      const angle = Math.PI / 4 + (i * Math.PI) / 2;
      const [x, z] = [Math.cos(angle), Math.sin(angle)];
      const leg = new CylinderGeometry(0.07, 0.07, 2.5, 8);
      trim.add(leg, new Matrix4().makeRotationY(-angle).multiply(new Matrix4().makeRotationZ(0.5)).setPosition(foot.x + x * 2, foot.y + 1.15, foot.z + z * 2), WHITE);
      trim.add(new CylinderGeometry(0.42, 0.48, 0.1, 16), at(x * 2.6, 0.08, z * 2.6), FOIL);
    }
  }

  /** A flag with a donut on it. */
  private flag(site: Site, side: number, s: number): void {
    const trim = site.batch.at(s, site.materials.trim);
    const foot = site.level.placeAt(side * (FRONT + 0.3), s);
    const at = (x: number, y: number, z: number) => new Matrix4().setPosition(foot.x + x, foot.y + y, foot.z + z);
    trim.add(new CylinderGeometry(0.035, 0.035, 3.1, 8), at(0, 1.55, 0), WHITE);
    trim.box(size(1.35, 0.9, 0.03), at(side * 0.7, 2.6, 0), PINK);
    trim.add(new TorusGeometry(0.2, 0.09, 8, 24), at(side * 0.7, 2.6, 0.02), WHITE);
  }
}
