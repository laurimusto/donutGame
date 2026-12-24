import { Color, CylinderGeometry, Vector3 } from "three";
import type { Obstacle } from "../../level/Obstacle";
import { LocalFrame } from "../LocalFrame";
import type { Materials } from "../Materials";
import type { StaticBatch } from "../StaticBatch";
import { VehicleBuilder } from "../VehicleBuilder";
import type { Theme } from "../themes/Theme";
import { RockBuilder } from "./RockBuilder";
import { StallBuilder } from "./StallBuilder";
import { StrawBale } from "./StrawBale";
import { cupcake } from "./sweets";

const CAR_COLOURS = ["#c2412d", "#2f6fa3", "#e9e4d8", "#4d7a5a", "#e0a72e", "#7a8791"];
const HULLS = ["#c7402f", "#2c6d8f", "#f0ece0", "#3f8a6b"];
const CREAMS: readonly (readonly [cream: string, paper: readonly [string, string]])[] = [
  ["#ff9cc4", ["#fff6fa", "#ff5f9a"]],
  ["#fff3df", ["#7a4a2c", "#a56a3f"]],
  ["#a9ecd6", ["#ffffff", "#36bfa0"]],
  ["#cdb4ff", ["#ffe9a8", "#8a62e0"]],
];
const PLAIN = new Color("#ffffff");
const size = (x: number, y: number, z: number) => new Vector3(x, y, z);

/** Draws everything solid on the road. Sizes match the colliders. */
export class ObstacleBuilder {
  private readonly vehicles: VehicleBuilder;
  private readonly stalls: StallBuilder;
  private readonly bales: StrawBale;
  private readonly cakes = CREAMS.map(([cream, paper]) => cupcake(0.95, cream, paper));

  constructor(
    private readonly batch: StaticBatch,
    private readonly materials: Materials,
    private readonly theme: Theme,
    private readonly random: () => number,
  ) {
    this.vehicles = new VehicleBuilder(batch, materials);
    this.stalls = new StallBuilder(batch, materials, theme.lampsLit);
    this.bales = new StrawBale(batch, materials);
  }

  /** @param slope height change per metre down the street */
  place({ plan, foot }: Obstacle, slope: number, index: number): void {
    const { kind, at, x, yaw = 0 } = plan;
    if (kind === "van" || kind === "hatchback") {
      const colour = new Color(CAR_COLOURS[(index * 5 + (kind === "van" ? 2 : 0)) % CAR_COLOURS.length]!);
      this.vehicles.park(kind, foot, yaw + (x < 0 ? Math.PI : 0), -slope, colour, at);
      return;
    }
    const frame = LocalFrame.onHill(foot, yaw, -slope);
    if (kind === "bale") this.bales.put(frame, at);
    else if (kind === "rock") this.rock(frame, index, at);
    else if (kind === "cheese") this.cheese(frame, at);
    else if (kind === "cupcake") this.batch.at(at, this.materials.carPaint).add(this.cakes[index % this.cakes.length]!, frame.at(0, 0, 0), PLAIN);
    else if (kind === "boat") this.boat(frame, new Color(HULLS[index % HULLS.length]!), at);
    else this.stalls.stand(frame, new Color(CAR_COLOURS[index % CAR_COLOURS.length]!), at, this.random);
  }

  /** Made of whatever the ground is made of here. */
  private rock(frame: LocalFrame, index: number, s: number): void {
    const { land, landTint } = this.theme.ground;
    const stone = frame.at(0, -0.04, 0, 0, index * 1.7).scale(size(2.05, 2, 2.05));
    this.batch.at(s, this.materials.surface(land)).add(RockBuilder.rock(index, 0.8), stone, landTint.clone().multiplyScalar(0.92));
  }

  /** A wedge with holes. What else would the Moon be made of? One long side faces the player. */
  private cheese(frame: LocalFrame, s: number): void {
    const [yellow, deep, rind] = [new Color("#ffd257"), new Color("#c98a12"), new Color("#ef9a2c")];
    const trim = this.batch.at(s, this.materials.carPaint);
    const high = 1.18;
    const p = ([x, z]: readonly [number, number], y: number) => frame.point(x, y, z);
    const [tip, near, far] = [[-0.95, 0.72], [0.95, 1.05], [0.88, -0.95]] as const;
    const wall = (from: readonly [number, number], to: readonly [number, number], tint: Color) =>
      trim.quad([p(from, 0), p(to, 0), p(to, high), p(from, high)], tint);
    wall(tip, near, yellow);
    wall(near, far, rind);
    wall(far, tip, yellow);
    trim.quad([p(tip, high), p(near, high), p(far, high), p(far, high)], new Color("#ffe07a"));

    const turn = Math.atan2(near[0] - tip[0], tip[1] - near[1]) - Math.PI / 2;
    for (const [t, y, radius] of [[0.2, 0.42, 0.13], [0.36, 0.82, 0.18], [0.5, 0.3, 0.17], [0.66, 0.74, 0.12], [0.8, 0.36, 0.2], [0.9, 0.92, 0.09]] as const) {
      const hole = new CylinderGeometry(radius, radius, 0.014, 22).rotateX(Math.PI / 2);
      trim.add(hole, frame.at(tip[0] + (near[0] - tip[0]) * t, y, tip[1] + (near[1] - tip[1]) * t, 0, turn), deep);
    }
    for (const [x, z, radius] of [[-0.25, 0.55, 0.13], [0.45, 0.3, 0.2], [0.5, -0.35, 0.12]] as const) {
      trim.add(new CylinderGeometry(radius, radius, 0.014, 22), frame.at(x, high, z), deep);
    }
  }

  /** A rowing boat, pulled ashore and turned over. */
  private boat(frame: LocalFrame, colour: Color, s: number): void {
    const paint = this.batch.at(s, this.materials.carPaint);
    const trim = this.batch.at(s, this.materials.trim);
    const white = new Color("#f4efe4");
    const ribs = 12;
    const around = 10;
    const point = (i: number, k: number): Vector3 => {
      const t = i / ribs;
      const z = -1.9 + 3.8 * t;
      const slim = Math.sin(Math.PI * (0.1 + 0.8 * t) ** 0.85) ** 0.55;
      const angle = (k / around) * Math.PI;
      return frame.point(-Math.cos(angle) * 0.84 * slim, 0.03 + Math.sin(angle) ** 0.75 * 0.78 * (0.55 + 0.45 * slim), z);
    };
    for (let i = 0; i < ribs; i++) {
      for (let k = 0; k < around; k++) {
        const isStripe = k === 0 || k === around - 1;
        paint.quad([point(i + 1, k), point(i, k), point(i, k + 1), point(i + 1, k + 1)], isStripe ? white : colour);
      }
    }
    for (const i of [0, ribs]) {
      const middle = frame.point(0, 0.03, -1.9 + (3.8 * i) / ribs);
      for (let k = 0; k < around; k++) {
        const [a, b] = i === 0 ? [point(i, k), point(i, k + 1)] : [point(i, k + 1), point(i, k)];
        paint.quad([middle.clone(), b, a, a.clone()], colour, undefined, [0.8, 0.8, 0.8, 0.8]);
      }
    }
    trim.box(size(0.07, 0.09, 3.6), frame.at(0, 0.8, 0), white);
    for (const side of [-1, 1]) {
      const oar = new CylinderGeometry(0.022, 0.022, 2.3, 6).rotateX(Math.PI / 2);
      trim.add(oar, frame.at(side * 0.55, 0.72, 0.1, 0.02, side * 0.12), new Color("#d7b27c"));
      trim.box(size(0.15, 0.02, 0.5), frame.at(side * 0.42, 0.7, 1.35, 0.02, side * 0.12), new Color("#d7b27c"));
    }
  }
}
