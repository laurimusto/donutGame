import {
  BoxGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  IcosahedronGeometry,
  Matrix4,
  Mesh,
  MeshPhysicalMaterial,
  Quaternion,
  Shape,
  SphereGeometry,
  TorusGeometry,
  Vector3,
  type BufferGeometry,
} from "three";
import type { Topping, ToppingShape } from "../looks/Cosmetic";
import { seededRandom } from "../seededRandom";
import type { DonutGeometry } from "./DonutGeometry";
import { MeshWriter } from "./MeshWriter";

const UP = new Vector3(0, 1, 0);
/** How big the pieces are on the donut. */
const SIZES: Partial<Record<ToppingShape, number>> = { berry: 1.25, crown: 1.8, candle: 1.5, cane: 1.6 };
const colour = (hex: string) => new Color(hex);

type Part = readonly [geometry: BufferGeometry, tint: Color, place?: Matrix4];

const move = (x: number, y: number, z: number) => new Matrix4().makeTranslation(x, y, z);

/** A flat star with `points` tips, `size` metres across. */
function star(size: number, thick: number, points = 5): BufferGeometry {
  const shape = new Shape();
  for (let i = 0; i < points * 2; i++) {
    const far = (i % 2 ? 0.46 : 1) * (size / 2);
    const angle = (i / (points * 2)) * Math.PI * 2 + Math.PI / 2;
    if (i === 0) shape.moveTo(Math.cos(angle) * far, Math.sin(angle) * far);
    else shape.lineTo(Math.cos(angle) * far, Math.sin(angle) * far);
  }
  const depth = thick * 0.5;
  return new ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: thick * 0.25, bevelThickness: thick * 0.25, bevelSegments: 2 }).rotateX(-Math.PI / 2);
}

/** The parts of one topping. It stands on y = 0 and points up. */
const SHAPES: Record<Exclude<ToppingShape, "none">, (i: number) => Part[]> = {
  cherry: () => [
    [new SphereGeometry(0.052, 18, 12), colour("#c40f2a"), move(0, 0.042, 0)],
    [new CylinderGeometry(0.0035, 0.005, 0.1, 5).rotateZ(-0.35), colour("#4b6b22"), move(0.016, 0.13, 0)],
  ],
  berry: () => [
    [new SphereGeometry(0.029, 14, 10), colour("#33418f"), move(0, 0.02, 0)],
    [new TorusGeometry(0.011, 0.0045, 6, 10).rotateX(Math.PI / 2), colour("#1f2860"), move(0, 0.047, 0)],
  ],
  marshmallow: (i) => [[new CylinderGeometry(0.036, 0.036, 0.05, 16), colour(["#fff8f2", "#ffc2d6", "#fff8f2"][i % 3]!), move(0, 0.022, 0)]],
  cookie: () => [
    [new CylinderGeometry(0.075, 0.08, 0.022, 22), colour("#c98d4b"), move(0, 0.012, 0)],
    ...[0, 1, 2, 3, 4].map((k): Part => [
      new BoxGeometry(0.02, 0.012, 0.02),
      colour("#4a2414"),
      new Matrix4().makeRotationY(k).setPosition(Math.cos(k * 1.9) * 0.042 * (k % 2 ? 1 : 0.5), 0.026, Math.sin(k * 1.9) * 0.045),
    ]),
  ],
  cane: () => {
    const parts: Part[] = [];
    const red = colour("#d3142f");
    const white = colour("#ffffff");
    for (let k = 0; k < 14; k++) {
      const t = k / 13;
      const bend = Math.max(0, (t - 0.55) / 0.45) * Math.PI;
      const x = t < 0.55 ? 0 : 0.028 - Math.cos(bend) * 0.028;
      const y = t < 0.55 ? t * 0.19 : 0.1045 + Math.sin(bend) * 0.028;
      parts.push([new SphereGeometry(0.0135, 8, 6), k % 2 ? red : white, move(x, y, 0)]);
    }
    return parts;
  },
  star: (i) => [[star(0.11, 0.028), colour(["#ffd447", "#ff8fb3", "#7ddcf2", "#a7e37d"][i % 4]!), move(0, 0.004, 0)]],
  strawberry: () => [
    [new SphereGeometry(0.05, 16, 12).scale(1, 1.25, 1), colour("#e0202e"), move(0, 0.05, 0)],
    [new ConeGeometry(0.036, 0.022, 6).rotateX(Math.PI), colour("#3f8a35"), move(0, 0.112, 0)],
  ],
  candle: (i) => [
    [new CylinderGeometry(0.0095, 0.0095, 0.13, 10), colour(["#58b7f5", "#ff7eb0", "#ffe066", "#8fe08a"][i % 4]!), move(0, 0.06, 0)],
    [new SphereGeometry(0.013, 10, 8).scale(1, 1.9, 1), new Color(4, 2.2, 0.5), move(0, 0.148, 0)],
  ],
  minidonut: (i) => [
    [new TorusGeometry(0.042, 0.023, 12, 22).rotateX(Math.PI / 2), colour("#d9964a"), move(0, 0.02, 0)],
    [new TorusGeometry(0.042, 0.0235, 10, 22).rotateX(Math.PI / 2).scale(1, 0.7, 1), colour(["#f58db4", "#5b2f1f", "#fff1d2", "#9fe5c5"][i % 4]!), move(0, 0.028, 0)],
  ],
  cone: () => [
    [new BoxGeometry(0.07, 0.012, 0.07), colour("#e8590c"), move(0, 0.006, 0)],
    [new CylinderGeometry(0.0085, 0.027, 0.1, 14), colour("#ff6a13"), move(0, 0.06, 0)],
    [new CylinderGeometry(0.0155, 0.0212, 0.03, 14), colour("#ffffff"), move(0, 0.058, 0)],
  ],
  nugget: (i) => [
    [new IcosahedronGeometry(0.034, 0).scale(1.15, 0.85, 0.95), colour(["#ffc53a", "#ffd76a", "#f7b11e"][i % 3]!), move(0, 0.022, 0)],
    [new IcosahedronGeometry(0.018, 0), colour("#ffdf85"), move(0.034, 0.012, 0.018)],
  ],
  crown: (i) => [
    [new BoxGeometry(0.105, 0.035, 0.014), colour("#ffc53a"), move(0, 0.016, 0)],
    [new ConeGeometry(0.036, 0.08, 4), colour("#ffc53a"), move(0, 0.07, 0)],
    [new SphereGeometry(0.014, 10, 8), colour(i % 2 ? "#e2265f" : "#3aa0ff"), move(0, 0.114, 0)],
  ],
};

/** Things stuck into the icing, evenly around the ring. */
export class ToppingView {
  private readonly material = new MeshPhysicalMaterial({ vertexColors: true, roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.12 });

  /** One mesh for the whole topping, or null when there is none. */
  build({ shape, count }: Topping, donut: DonutGeometry): Mesh | null {
    if (shape === "none") return null;
    const writer = new MeshWriter();
    const random = seededRandom(5);
    const point = { position: new Vector3(), normal: new Vector3() };
    const turn = new Quaternion();
    const size = new Vector3().setScalar(SIZES[shape] ?? 1.4);
    for (let i = 0; i < count; i++) {
      const u = ((i + random() * 0.25) / count) * Math.PI * 2;
      const v = Math.PI * (shape === "crown" ? 0.42 : 0.5) + (shape === "berry" ? (random() - 0.5) * 1.1 : 0);
      donut.surface(u, v, 0.018, point);
      turn.setFromUnitVectors(UP, point.normal);
      // The front of each piece looks away from the hole.
      const spin = new Quaternion().setFromAxisAngle(UP, shape === "crown" ? 0 : random() * 6.3);
      const place = new Matrix4().compose(point.position, turn.clone().multiply(spin), size);
      for (const [geometry, tint, offset] of SHAPES[shape](i)) {
        writer.add(geometry, offset ? place.clone().multiply(offset) : place, tint);
        geometry.dispose();
      }
    }
    return new Mesh(writer.build(), this.material);
  }

  /** One piece on its own, for the pictures in the Looks sheet. */
  piece(shape: Exclude<ToppingShape, "none">, variant = 0): Mesh {
    const writer = new MeshWriter();
    for (const [geometry, tint, offset] of SHAPES[shape](variant)) writer.add(geometry, offset ?? new Matrix4(), tint);
    return new Mesh(writer.build(), this.material);
  }
}
