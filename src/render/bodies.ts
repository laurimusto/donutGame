import { BoxGeometry, Color, CylinderGeometry, LatheGeometry, Matrix4, SphereGeometry, TorusGeometry, Vector2, Vector3, CatmullRomCurve3 } from "three";
import type { BodyShape } from "../looks/Cosmetic";
import { seededRandom } from "../seededRandom";
import { Bagel } from "./ghosts/pastries";
import { Pastry } from "./ghosts/Pastry";
import { writeRope } from "./ghosts/rope";
import type { MeshWriter } from "./MeshWriter";

const R = 0.55; // m, same size as the donut
const HERE = new Matrix4();
const TAU = Math.PI * 2;
const put = (x: number, y: number, z: number) => new Matrix4().makeTranslation(x, y, z);

/** A round thing on its side. `outline` is a list of [radius, distance from the middle along the axle]. */
const disc = (outline: readonly (readonly [number, number])[], segments = 56) =>
  new LatheGeometry(outline.map(([r, x]) => new Vector2(r, x)), segments).rotateZ(-Math.PI / 2);

/** Thin and crunchy, with chocolate on both sides. */
class CookieBody extends Pastry {
  constructor() {
    super(R, 0.6);
  }

  protected bake(writer: MeshWriter): void {
    writer.add(disc([[0, -0.1], [0.3, -0.105], [0.46, -0.09], [0.53, -0.05], [R, 0], [0.53, 0.05], [0.46, 0.09], [0.3, 0.105], [0, 0.1]]), HERE, new Color("#d49a55"));
    const random = seededRandom(5);
    const chip = new SphereGeometry(0.058, 8, 6);
    for (let i = 0; i < 34; i++) {
      const [angle, r, side] = [random() * TAU, 0.08 + 0.38 * Math.sqrt(random()), i % 2 ? 1 : -1];
      writer.add(chip, new Matrix4().makeScale(0.6, 0.8 + random() * 0.5, 0.8 + random() * 0.5).setPosition(side * 0.1, Math.cos(angle) * r, Math.sin(angle) * r), new Color("#3f1f10"));
    }
  }
}

/** Dough rolled up with cinnamon, and sugar glaze on both faces. */
class CinnamonBody extends Pastry {
  constructor() {
    super(R, 0.65);
  }

  protected bake(writer: MeshWriter): void {
    const turns = 3.2;
    const spiral = (offset: number, x: number) =>
      new CatmullRomCurve3(Array.from({ length: 90 }, (_, i) => {
        const t = i / 89;
        const angle = t * turns * TAU + offset;
        const r = 0.04 + t * 0.4;
        return new Vector3(x, Math.cos(angle) * r, Math.sin(angle) * r);
      }));
    writer.add(disc([[0, -0.15], [0.46, -0.15], [0.52, -0.1], [R, 0], [0.52, 0.1], [0.46, 0.15], [0, 0.15]]), HERE, new Color("#c98540"));
    for (const side of [-1, 1]) {
      const [dough, spice, glaze] = [new Color("#e6b06a"), new Color("#6a3010"), new Color("#fff6ea")];
      writeRope(writer, { curve: spiral(0, side * 0.13), radiusAt: () => 0.062, colourAt: (_t, _around, out) => out.copy(dough), segments: 220, sides: 8 });
      writeRope(writer, { curve: spiral(Math.PI, side * 0.15), radiusAt: () => 0.03, colourAt: (_t, _around, out) => out.copy(spice), segments: 220, sides: 6 });
      writeRope(writer, { curve: spiral(0.2, side * 0.185), radiusAt: (t) => 0.02 + 0.014 * Math.sin(t * 60), colourAt: (_t, _around, out) => out.copy(glaze), segments: 220, sides: 6 });
    }
  }
}

/** Vastlakukkel: a soft bun, cut open, with far too much cream. */
class BunBody extends Pastry {
  constructor() {
    super(R, 0.7);
  }

  protected bake(writer: MeshWriter): void {
    const crust = new Color("#c47a34");
    writer.add(disc([[0, -0.36], [0.2, -0.35], [0.4, -0.27], [0.52, -0.15], [0.54, -0.06], [0.5, -0.04]]), HERE, crust);
    writer.add(disc([[0.5, 0.08], [0.53, 0.1], [0.5, 0.2], [0.38, 0.32], [0.2, 0.39], [0, 0.41]]), HERE, crust);
    const cream = new Color("#fffaf0");
    writer.add(new CylinderGeometry(0.46, 0.46, 0.16, 40).rotateZ(Math.PI / 2), put(0.02, 0, 0), cream);
    const blob = new SphereGeometry(0.1, 12, 9);
    for (let i = 0; i < 18; i++) {
      const angle = (i / 18) * TAU;
      writer.add(blob, put(0.02, Math.cos(angle) * 0.455, Math.sin(angle) * 0.455), cream);
    }
    const random = seededRandom(9);
    const sugar = new SphereGeometry(0.014, 5, 4);
    for (let i = 0; i < 90; i++) {
      const [angle, r] = [random() * TAU, 0.4 * Math.sqrt(random())];
      writer.add(sugar, put(0.4 - r * r * 0.75, Math.cos(angle) * r, Math.sin(angle) * r), new Color("#ffffff"));
    }
  }
}

/** A whole wheel, stolen from the moon. */
class CheeseBody extends Pastry {
  constructor() {
    super(R, 0.55);
  }

  protected bake(writer: MeshWriter): void {
    writer.add(disc([[0, -0.19], [0.49, -0.19], [0.54, -0.15], [R, 0], [0.54, 0.15], [0.49, 0.19], [0, 0.19]]), HERE, new Color("#ffc93c"));
    const random = seededRandom(31);
    for (let i = 0; i < 22; i++) {
      const [angle, r, side, size] = [random() * TAU, 0.08 + 0.36 * Math.sqrt(random()), i % 2 ? 1 : -1, 0.035 + random() * 0.05];
      writer.add(new CylinderGeometry(size, size, 0.012, 14).rotateZ(Math.PI / 2), put(side * 0.188, Math.cos(angle) * r, Math.sin(angle) * r), new Color("#d08f12"));
    }
  }
}

/** Not food. */
class TyreBody extends Pastry {
  constructor() {
    super(R, 0.6);
  }

  protected bake(writer: MeshWriter): void {
    const [rubber, tread, steel] = [new Color("#26252c"), new Color("#17161b"), new Color("#aeb8c2")];
    writer.add(new TorusGeometry(0.39, 0.15, 16, 44).rotateY(Math.PI / 2), HERE, rubber);
    const block = new BoxGeometry(0.1, 0.05, 0.05);
    for (let i = 0; i < 46; i++) {
      const angle = (i / 46) * TAU;
      for (const side of [-1, 1]) {
        writer.add(block, new Matrix4().makeRotationX(angle).multiply(put(side * 0.065, 0.527, i % 2 ? 0.02 : -0.02)), tread);
      }
    }
    writer.add(new CylinderGeometry(0.25, 0.25, 0.14, 32).rotateZ(Math.PI / 2), HERE, steel);
    writer.add(new CylinderGeometry(0.075, 0.075, 0.18, 20).rotateZ(Math.PI / 2), HERE, rubber);
    const bolt = new CylinderGeometry(0.02, 0.02, 0.17, 8).rotateZ(Math.PI / 2);
    for (let i = 0; i < 5; i++) writer.add(bolt, put(0, Math.cos((i / 5) * TAU) * 0.15, Math.sin((i / 5) * TAU) * 0.15), tread);
  }
}

/** Everything that can roll instead of the donut. The donut itself is made in `DonutModel`. */
export const BODY_BAKERS: Readonly<Record<Exclude<BodyShape, "donut" | "cosmic">, () => Pastry>> = {
  bagel: () => new Bagel(),
  cookie: () => new CookieBody(),
  cinnamon: () => new CinnamonBody(),
  bun: () => new BunBody(),
  cheese: () => new CheeseBody(),
  tyre: () => new TyreBody(),
};
