import { Color, CylinderGeometry, ExtrudeGeometry, Matrix4, Shape, Vector3, type BufferGeometry } from "three";
import type { ObstacleKind } from "../level/Obstacle";
import { LocalFrame } from "./LocalFrame";
import type { Materials } from "./Materials";
import type { StaticBatch } from "./StaticBatch";

const RUBBER = new Color("#1b1c1e");
const RIM = new Color("#c3c7ca");
const GLASS = new Color(0.03, 0.04, 0.05);
const LAMP = new Color("#f6f1dc");
const TAIL = new Color("#b3121b");
const PLASTIC = new Color("#2a2c2f");
const WHITE = new Color("#f2f0ea");

type VehicleKind = Extract<ObstacleKind, "van" | "hatchback">;
type Outline = readonly [number, number][];

/** Side view of a vehicle, in metres: z forward, y up. */
interface Drawing {
  body: Outline;
  cabin: Outline;
  roof: Outline;
  width: number;
  belt: number;
  taper: number;
  wheels: readonly [number, number];
  wheelRadius: number;
  front: number;
  back: number;
}

const DRAWINGS: Record<VehicleKind, Drawing> = {
  hatchback: {
    body: [[-1.88, 0.34], [-1.92, 0.62], [-1.86, 0.93], [0.62, 0.95], [1.62, 0.82], [1.88, 0.66], [1.92, 0.4], [1.86, 0.28], [-1.8, 0.28]],
    cabin: [[-1.8, 0.9], [-1.58, 1.4], [-1.36, 1.47], [-0.06, 1.47], [0.12, 1.42], [0.82, 0.92]],
    roof: [[-1.58, 1.4], [-1.36, 1.485], [-0.06, 1.485], [0.13, 1.42], [-0.06, 1.44], [-1.36, 1.44]],
    width: 1.7,
    belt: 0.93,
    taper: 0.3,
    wheels: [-1.18, 1.2],
    wheelRadius: 0.31,
    front: 1.92,
    back: -1.92,
  },
  van: {
    body: [[-2.56, 0.36], [-2.58, 2.12], [-2.48, 2.24], [0.86, 2.24], [1.02, 2.2], [1.72, 1.24], [2.42, 1.02], [2.56, 0.8], [2.58, 0.42], [2.5, 0.32], [-2.5, 0.32]],
    cabin: [[0.4, 1.28], [0.46, 2.02], [1.0, 2.04], [1.62, 1.26]],
    roof: [[0.4, 2.02], [0.4, 2.1], [1.0, 2.1], [1.02, 2.02]],
    width: 1.96,
    belt: 1.2,
    taper: 0.1,
    wheels: [-1.62, 1.62],
    wheelRadius: 0.35,
    front: 2.58,
    back: -2.58,
  },
};

/** Parked vehicles, drawn from a side view and rounded at the edges. */
export class VehicleBuilder {
  private readonly shapes = new Map<string, BufferGeometry>();

  constructor(
    private readonly batch: StaticBatch,
    private readonly materials: Materials,
  ) {}

  park(kind: VehicleKind, foot: Vector3, yaw: number, slope: number, colour: Color, s: number): void {
    const drawing = DRAWINGS[kind];
    const frame = LocalFrame.onHill(foot, yaw, slope);
    const paint = this.batch.at(s, this.materials.carPaint);
    const glass = this.batch.at(s, this.materials.glass, false);
    const trim = this.batch.at(s, this.materials.trim);
    const here = () => frame.at(0, 0, 0);

    paint.add(this.solid(kind, "body", drawing, 0), here(), colour);
    glass.add(this.solid(kind, "cabin", drawing, kind === "van" ? -0.03 : 0.1), here(), GLASS);
    if (kind === "hatchback") paint.add(this.solid(kind, "roof", drawing, 0.07), here(), colour);
    this.pillars(kind, drawing, frame, paint, colour);

    const { width, front, back, wheels, wheelRadius } = drawing;
    for (const z of wheels) for (const side of [-1, 1]) this.wheel(frame, side * (width / 2 - 0.09), z, wheelRadius, s);

    const box = (w: number, h: number, d: number, x: number, y: number, z: number, tint: Color) =>
      trim.box(new Vector3(w, h, d), frame.at(x, y, z), tint);
    const high = kind === "van" ? 0.86 : 0.68;
    for (const side of [-1, 1]) {
      box(0.34, 0.17, 0.08, side * (width / 2 - 0.3), high, front - (kind === "van" ? 0.05 : 0.14), LAMP);
      box(kind === "van" ? 0.14 : 0.24, kind === "van" ? 0.44 : 0.18, 0.05, side * (width / 2 - 0.17), kind === "van" ? 1 : 0.78, back + 0.01, TAIL);
      box(0.16, 0.13, 0.1, side * (width / 2 + 0.06), drawing.belt + 0.1, kind === "van" ? 1.5 : 0.62, PLASTIC);
    }
    box(width - 0.06, 0.17, 0.12, 0, 0.42, front - 0.02, PLASTIC);
    box(width - 0.06, 0.17, 0.12, 0, 0.42, back + 0.02, PLASTIC);
    box(0.52, 0.12, 0.03, 0, kind === "van" ? 0.62 : 0.56, back - 0.03, WHITE);
    if (kind === "van") {
      for (const side of [-1, 1]) box(0.015, 0.34, 2.7, side * (width / 2 + 0.028), 1.3, -1.02, WHITE);
      box(0.02, 1.7, 0.03, 0, 1.22, back - 0.025, PLASTIC);
    }
  }

  private solid(kind: string, part: "body" | "cabin" | "roof", drawing: Drawing, inset: number): BufferGeometry {
    const key = `${kind}-${part}`;
    const known = this.shapes.get(key);
    if (known) return known;
    const [first, ...rest] = drawing[part];
    const shape = new Shape().moveTo(first![0], first![1]);
    for (const [z, y] of rest) shape.lineTo(z, y);
    const round = part === "roof" ? 0.01 : 0.045;
    const depth = drawing.width - inset * 2 - round * 2;
    const geometry = new ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: round * 0.8, bevelThickness: round, bevelSegments: 2, curveSegments: 1 });
    // Drawn along x, pushed along z. Turn it so x is the width and z points forward.
    geometry.translate(0, 0, -depth / 2).rotateY(-Math.PI / 2);
    const position = geometry.getAttribute("position");
    const top = Math.max(...drawing.cabin.map(([, y]) => y));
    for (let i = 0; i < position.count; i++) {
      const up = Math.max(0, (position.getY(i) - drawing.belt) / (top - drawing.belt));
      position.setX(i, position.getX(i) * (1 - (drawing.taper * up) / drawing.width));
    }
    geometry.computeVertexNormals();
    this.shapes.set(key, geometry);
    return geometry;
  }

  private pillars(kind: VehicleKind, { width, belt }: Drawing, frame: LocalFrame, paint: { box: (s: Vector3, m: Matrix4, c: Color) => void }, colour: Color): void {
    if (kind !== "hatchback") return;
    for (const side of [-1, 1]) {
      const x = side * (width / 2 - 0.115);
      paint.box(new Vector3(0.05, 0.56, 0.09), frame.at(x, belt + 0.24, -0.5, 0, 0, side * 0.24), colour);
      paint.box(new Vector3(0.05, 0.6, 0.12), frame.at(x, belt + 0.23, -1.66, 0.42, 0, side * 0.24), colour);
      paint.box(new Vector3(0.05, 0.84, 0.07), frame.at(x, belt + 0.24, 0.47, -0.95, 0, side * 0.2), colour);
    }
  }

  private wheel(frame: LocalFrame, x: number, z: number, radius: number, s: number): void {
    const trim = this.batch.at(s, this.materials.trim);
    const tyre = this.cached(`tyre${radius}`, () => new CylinderGeometry(radius, radius, 0.21, 20).rotateZ(Math.PI / 2));
    const rim = this.cached(`rim${radius}`, () => new CylinderGeometry(radius * 0.62, radius * 0.62, 0.225, 14).rotateZ(Math.PI / 2));
    trim.add(tyre, frame.at(x, radius, z), RUBBER);
    trim.add(rim, frame.at(x, radius, z), RIM);
  }

  private cached(key: string, make: () => BufferGeometry): BufferGeometry {
    const known = this.shapes.get(key) ?? make();
    this.shapes.set(key, known);
    return known;
  }
}
