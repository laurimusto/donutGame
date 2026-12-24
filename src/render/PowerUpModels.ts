import {
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  ExtrudeGeometry,
  LatheGeometry,
  Matrix4,
  Shape,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  type BufferGeometry,
} from "three";
import type { PowerUpKind } from "../level/PowerUpField";
import { MeshWriter } from "./MeshWriter";

const CREAM = "#fff6ea";
const at = (x: number, y: number, z = 0) => new Matrix4().makeTranslation(x, y, z);
const lathe = (outline: readonly (readonly [number, number])[], around = 32) =>
  new LatheGeometry(outline.map(([r, y]) => new Vector2(r, y)), around);
const tube = (points: readonly (readonly [number, number, number])[], thick: number) =>
  new TubeGeometry(new CatmullRomCurve3(points.map((p) => new Vector3(...p)), false, "centripetal"), points.length * 7, thick, 10);

type Part = readonly [geometry: BufferGeometry, colour: string, place?: Matrix4];

const shield = (size: number): Shape =>
  new Shape()
    .moveTo(0, 0.36 * size)
    .bezierCurveTo(0.12 * size, 0.28 * size, 0.24 * size, 0.27 * size, 0.31 * size, 0.27 * size)
    .bezierCurveTo(0.32 * size, 0, 0.24 * size, -0.24 * size, 0, -0.38 * size)
    .bezierCurveTo(-0.24 * size, -0.24 * size, -0.32 * size, 0, -0.31 * size, 0.27 * size)
    .bezierCurveTo(-0.24 * size, 0.27 * size, -0.12 * size, 0.28 * size, 0, 0.36 * size);
const slab = (shape: Shape, depth: number) =>
  new ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 3, curveSegments: 14 }).translate(0, 0, -depth / 2);

/** What hangs in the bubble. Every model fits into a ball of half a metre. */
const PARTS: Record<PowerUpKind, () => Part[]> = {
  espresso: () => [
    [lathe([[0, -0.27], [0.15, -0.27], [0.17, -0.24], [0.27, 0.06], [0.29, 0.24], [0.275, 0.26], [0.255, 0.24], [0.24, 0.08], [0, 0.08]]), CREAM],
    [lathe([[0.284, 0.13], [0.293, 0.13], [0.29, 0.02], [0.262, 0.02]]), "#ff7a1a"],
    [new CylinderGeometry(0.25, 0.24, 0.02, 32), "#4a2512", at(0, 0.17)],
    [new CylinderGeometry(0.12, 0.12, 0.024, 24), "#c98a55", at(0.04, 0.17, 0.02)],
    [new TorusGeometry(0.105, 0.032, 10, 24), CREAM, at(0.33, 0.03)],
  ],
  magnet: () => [
    [new TorusGeometry(0.2, 0.092, 16, 30, Math.PI).rotateZ(Math.PI), "#ffb01f", at(0, -0.06)],
    ...[-0.2, 0.2].flatMap((x): Part[] => [
      [new CylinderGeometry(0.092, 0.092, 0.2, 20), "#ffb01f", at(x, 0.04)],
      [new CylinderGeometry(0.094, 0.094, 0.13, 20), CREAM, at(x, 0.2)],
      [new SphereGeometry(0.045, 12, 8).scale(1, 1.7, 1), "#ffc84a", at(x * 0.7, -0.33 + Math.abs(x) * 0.2)],
    ]),
  ],
  shield: () => [
    [slab(shield(1), 0.09), "#2aa9ec"],
    [slab(shield(0.74), 0.15), "#d9f5ff"],
  ],
  giant: () => [
    [new TorusGeometry(0.23, 0.135, 20, 40), "#d9964a"],
    [new TorusGeometry(0.23, 0.138, 16, 40).scale(1, 1, 0.78), "#ff5fa8", at(0, 0, 0.045)],
    ...Array.from({ length: 14 }, (_, i): Part => {
      const angle = i * 2.4;
      const far = 0.23 + 0.07 * Math.sin(i * 5.1);
      const sprinkle = new CylinderGeometry(0.013, 0.013, 0.06, 6).rotateZ(i * 1.7);
      return [sprinkle, [CREAM, "#ffe066", "#7ddcf2"][i % 3]!, at(Math.cos(angle) * far, Math.sin(angle) * far, 0.155)];
    }),
  ],
  bounce: () => [
    [lathe([[0, 0.02], [0.2, 0.02], [0.235, 0.06], [0.235, 0.27], [0.2, 0.31], [0, 0.31]]), CREAM],
    [lathe([[0.23, 0.11], [0.243, 0.12], [0.243, 0.2], [0.23, 0.21]]), "#ff9cc4"],
    [tube(Array.from({ length: 26 }, (_, i) => [Math.cos(i * 0.75) * 0.17, -0.36 + i * 0.0145, Math.sin(i * 0.75) * 0.17] as const), 0.026), "#5fe07a"],
  ],
  double: () => [
    [new CylinderGeometry(0.042, 0.042, 0.27, 10).rotateZ(Math.PI / 4), CREAM, at(-0.23, -0.1)],
    [new CylinderGeometry(0.042, 0.042, 0.27, 10).rotateZ(-Math.PI / 4), CREAM, at(-0.23, -0.1)],
    [tube([[0.0, 0.14, 0], [0.04, 0.25, 0], [0.15, 0.29, 0], [0.25, 0.23, 0], [0.26, 0.12, 0], [0.19, 0, 0], [0.09, -0.11, 0], [0, -0.2, 0], [0.005, -0.215, 0], [0.14, -0.215, 0], [0.28, -0.215, 0]], 0.052), "#ffd447"],
  ],
};

/** The model of one power-up, as one mesh. */
export function powerUpModel(kind: PowerUpKind): BufferGeometry {
  const writer = new MeshWriter();
  const still = new Matrix4();
  for (const [geometry, colour, place] of PARTS[kind]()) {
    writer.add(geometry, place ?? still, new Color(colour));
    geometry.dispose();
  }
  return writer.build();
}
