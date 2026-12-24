import { BoxGeometry, CatmullRomCurve3, Color, Euler, Matrix4, Quaternion, QuadraticBezierCurve3, SphereGeometry, TorusGeometry, Vector3 } from "three";
import { seededRandom } from "../../seededRandom";
import type { MeshWriter } from "../MeshWriter";
import { Pastry } from "./Pastry";
import { writeRope } from "./rope";

/** The brown picture of the dough lies over everything, so salt and sesame have to be brighter than white. */
const SALT = new Color(2.1, 2.5, 3.2);
const SESAME = new Color(1.7, 1.75, 1.6);
const place = (position: Vector3, turn: Quaternion, scale = 1) => new Matrix4().compose(position, turn, new Vector3().setScalar(scale));

/** A thick ring with sesame. */
export class Bagel extends Pastry {
  constructor() {
    super(0.55, 0.75);
  }

  protected bake(writer: MeshWriter): void {
    const [ring, tube] = [0.335, 0.215];
    writer.add(new TorusGeometry(ring, tube, 18, 36).rotateY(Math.PI / 2), new Matrix4(), new Color("#e3a55c"));
    const seed = new SphereGeometry(0.022, 5, 3).scale(1.5, 0.6, 0.9);
    const random = seededRandom(21);
    const [out, up] = [new Vector3(), new Vector3(0, 1, 0)];
    for (let i = 0; i < 96; i++) {
      const u = random() * Math.PI * 2;
      const v = (random() * 2 - 1) * 1.25; // 0 = the side you see, on both sides of the bagel
      const side = i % 2 ? 1 : -1;
      out.set(side * Math.cos(v), Math.sin(v) * Math.cos(u), Math.sin(v) * Math.sin(u));
      const spot = new Vector3(0, ring * Math.cos(u), ring * Math.sin(u)).addScaledVector(out, tube);
      const turn = new Quaternion().setFromUnitVectors(up, out).multiply(new Quaternion().setFromAxisAngle(up, random() * 6));
      writer.add(seed, place(spot, turn), SESAME);
    }
  }
}

/** The classic knot, with salt. */
export class Pretzel extends Pastry {
  /** Half of it, from the end to the belly: right, up, and towards the viewer. */
  private static readonly HALF: readonly (readonly [number, number, number])[] = [
    [0.24, -0.4, 0.13],
    [0.13, -0.17, 0.11],
    [0.0, 0.0, 0.06],
    [-0.16, 0.2, 0.0],
    [-0.31, 0.37, 0],
    [-0.47, 0.3, 0],
    [-0.52, 0.04, 0],
    [-0.4, -0.27, 0],
    [-0.16, -0.43, 0],
  ];

  constructor() {
    super(0.55, 0.7);
  }

  protected bake(writer: MeshWriter): void {
    const belly: [number, number, number] = [0, -0.46, 0];
    // The other half is the mirror image, and it passes behind the first one in the middle.
    const other = [...Pretzel.HALF].reverse().map(([x, y, z], i, all) => [-x, y, i >= all.length - 4 && i < all.length - 1 ? -z : z]);
    // Its face looks along x, so it rolls like a wheel.
    const points = [...Pretzel.HALF, belly, ...other].map(([x, y, z]) => new Vector3(z, y, -x!));
    const curve = new CatmullRomCurve3(points);
    const thickness = (t: number) => 0.066 + 0.044 * Math.sin(Math.PI * t) ** 3;
    writeRope(writer, {
      curve,
      radiusAt: thickness,
      colourAt: (t, _around, out) => out.set("#b8602a").lerp(new Color("#e09448"), Math.sin(Math.PI * t) ** 8 * 0.5),
      segments: 120,
      sides: 12,
    });
    const salt = new BoxGeometry(0.032, 0.026, 0.026);
    const random = seededRandom(8);
    for (let i = 0; i < 48; i++) {
      const t = 0.04 + random() * 0.92;
      const side = i % 2 ? 1 : -1;
      const spot = curve.getPointAt(t).add(new Vector3(side * thickness(t) * 0.96, (random() - 0.5) * 0.05, (random() - 0.5) * 0.05));
      const turn = new Quaternion().setFromEuler(new Euler(random() * 3, random() * 0.6, random() * 0.6));
      writer.add(salt, place(spot, turn), SALT);
    }
  }
}

/** A crescent in layers. It rolls like a rolling pin. */
export class Croissant extends Pastry {
  private static readonly LAYERS = 4; // on each side of the middle

  constructor() {
    super(0.33, 0.16);
  }

  protected bake(writer: MeshWriter): void {
    const layer = (t: number) => Math.abs(t * 2 - 1) * (Croissant.LAYERS + 0.5) + 0.5;
    const edge = (t: number) => layer(t) % 1; // 0 = the start of a layer, 1 = its edge
    const [pale, brown] = [new Color("#f2bd6b"), new Color("#a8561c")];
    writeRope(writer, {
      curve: new QuadraticBezierCurve3(new Vector3(-0.66, -0.02, 0.22), new Vector3(0, 0, -0.26), new Vector3(0.66, -0.02, 0.22)),
      radiusAt: (t) => {
        const step = Math.floor(layer(t)) / (Croissant.LAYERS + 1);
        return (0.3 * (1 - step ** 1.35) + 0.055) * (1.03 - 0.17 * edge(t) ** 1.6);
      },
      colourAt: (t, around, out) => out.copy(brown).lerp(pale, 0.22 + 0.62 * (1 - edge(t)) ** 0.7 + 0.1 * Math.sin(around * 3 + t * 40)),
      segments: 100,
      sides: 16,
    });
  }
}

/** The donut of an old run: pale, like something you remember. */
export class PaleDonut extends Pastry {
  constructor() {
    super(0.55, 0.6);
  }

  protected bake(writer: MeshWriter): void {
    const ring = new TorusGeometry(0.35, 0.2, 18, 36).rotateY(Math.PI / 2);
    writer.add(ring, new Matrix4(), new Color("#ffe3c4"));
    writer.add(ring, new Matrix4().makeScale(0.8, 1.012, 1.012).setPosition(0.055, 0, 0), new Color("#ffd9ea"));
  }
}
