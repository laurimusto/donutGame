import { Color, ConeGeometry, CylinderGeometry, Matrix4, SphereGeometry, TorusGeometry, Vector3 } from "three";
import { FRONT, SceneryPart, type Site } from "./SceneryPart";

const TOYS = ["#e8483f", "#3f8fe0", "#ffc531", "#4fb768", "#f08a2c", "#9a6be0", "#ff8fb8"].map((hex) => new Color(hex));
const CREAM = new Color("#f6e3c0");
const TAU = Math.PI * 2;

/** The floor of a child's room, seen by a donut: blocks as big as houses, crayons as tall as trees. */
export class ToyRoom extends SceneryPart {
  private readonly ball = new SphereGeometry(1, 24, 16);

  build(site: Site): void {
    const { level, random } = site;
    for (const side of [-1, 1] as const) {
      for (let s = -26; s < level.plan.length + 20; s += 0.95) this.domino(site, side, s);
      for (let s = side > 0 ? -14 : -20; s < level.plan.length + 30; s += 11 + random() * 8) {
        const kind = random();
        const x = side * (FRONT + 3.6 + random() * 3);
        if (kind < 0.42) this.blocks(site, x, s);
        else if (kind < 0.68) this.crayons(site, x, s);
        else if (kind < 0.84) this.rings(site, x, s);
        else this.beachBall(site, x, s);
        // The far end of the room.
        if (random() < 0.7) this.blocks(site, side * (30 + random() * 22), s, 2.4);
      }
    }
  }

  private put(site: Site, x: number, s: number, up: number, turn = 0): Matrix4 {
    return new Matrix4().makeRotationY(turn).setPosition(x, this.height(site, s) + up, -s);
  }

  /** A fence of dominoes. */
  private domino(site: Site, side: number, s: number): void {
    const writer = site.batch.at(s, site.materials.trim);
    writer.box(new Vector3(0.62, 1.1, 0.16), this.put(site, side * (FRONT + 0.1), s, 0.62), CREAM);
    const pip = new SphereGeometry(0.06, 6, 5);
    const count = 1 + (Math.abs(Math.round(s * 1.7)) % 3);
    for (let i = 0; i < count; i++) writer.add(pip, this.put(site, side * (FRONT + 0.1) + (i - (count - 1) / 2) * 0.17, s, 0.88 + (i % 2) * 0.08).multiply(new Matrix4().makeTranslation(0, 0, 0.08)), new Color("#2b2430"));
  }

  private blocks(site: Site, x: number, s: number, scale = 1): void {
    const writer = site.batch.at(s, site.materials.carPaint);
    const count = 1 + Math.floor(site.random() * 3);
    let up = 0;
    for (let i = 0; i < count; i++) {
      const size = (2.9 - i * 0.45 + site.random() * 0.5) * scale;
      const place = this.put(site, x + (site.random() - 0.5) * 0.5, s, up + size / 2, (site.random() - 0.5) * 0.8);
      const tint = this.pick(site, TOYS);
      writer.box(new Vector3(size, size, size), place, tint);
      // A pale square on every side, like on wooden blocks.
      const plate = size * 0.7;
      for (const [w, h, d] of [[plate, plate, size * 1.02], [size * 1.02, plate, plate]] as const) writer.box(new Vector3(w, h, d), place, CREAM);
      writer.box(new Vector3(plate * 0.5, plate * 0.5, size * 1.035), place, tint);
      up += size;
    }
  }

  private crayons(site: Site, x: number, s: number): void {
    const writer = site.batch.at(s, site.materials.trim);
    for (let i = 0; i < 3; i++) {
      const tint = this.pick(site, TOYS);
      const high = 4.5 + site.random() * 3.5;
      const at = (up: number) => this.put(site, x + (i - 1) * 1.1, s + (i % 2) * 0.9, up);
      writer.add(new CylinderGeometry(0.5, 0.5, high, 16), at(high / 2), tint);
      for (const up of [0.5, high - 0.4]) writer.add(new CylinderGeometry(0.515, 0.515, 0.22, 16), at(up), new Color("#2b2430"));
      writer.add(new ConeGeometry(0.42, 1, 16), at(high + 0.5), tint);
    }
  }

  /** Rings on a stick, the biggest one below. */
  private rings(site: Site, x: number, s: number): void {
    const writer = site.batch.at(s, site.materials.carPaint);
    for (let i = 0; i < 5; i++) writer.add(new TorusGeometry(1.35 - i * 0.18, 0.42, 14, 30).rotateX(Math.PI / 2), this.put(site, x, s, 0.42 + i * 0.78), TOYS[i]!);
    writer.add(this.ball, this.put(site, x, s, 4.5).scale(new Vector3(0.5, 0.5, 0.5)), TOYS[6]!);
  }

  private beachBall(site: Site, x: number, s: number): void {
    const writer = site.batch.at(s, site.materials.carPaint);
    const turn = site.random() * TAU;
    for (let i = 0; i < 6; i++) writer.add(new SphereGeometry(1.9, 10, 18, (i / 6) * TAU, TAU / 6), this.put(site, x, s, 1.9, turn), i % 2 ? CREAM : TOYS[i]!);
  }
}
