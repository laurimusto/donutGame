import { Color, CylinderGeometry, Vector3 } from "three";
import type { Obstacle } from "../../level/Obstacle";
import { LocalFrame } from "../LocalFrame";
import type { Materials } from "../Materials";
import type { StaticBatch } from "../StaticBatch";
import { VehicleBuilder } from "../VehicleBuilder";
import { StallBuilder } from "./StallBuilder";
import { StrawBale } from "./StrawBale";

const CAR_COLOURS = ["#c2412d", "#2f6fa3", "#e9e4d8", "#4d7a5a", "#e0a72e", "#7a8791"];
const HULLS = ["#c7402f", "#2c6d8f", "#f0ece0", "#3f8a6b"];
const size = (x: number, y: number, z: number) => new Vector3(x, y, z);

/** Draws everything solid on the road. Sizes match the colliders. */
export class ObstacleBuilder {
  private readonly vehicles: VehicleBuilder;
  private readonly stalls: StallBuilder;
  private readonly bales: StrawBale;

  constructor(
    private readonly batch: StaticBatch,
    private readonly materials: Materials,
    isNight: boolean,
    private readonly random: () => number,
  ) {
    this.vehicles = new VehicleBuilder(batch, materials);
    this.stalls = new StallBuilder(batch, materials, isNight);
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
    else if (kind === "boat") this.boat(frame, new Color(HULLS[index % HULLS.length]!), at);
    else this.stalls.stand(frame, new Color(CAR_COLOURS[index % CAR_COLOURS.length]!), at, this.random);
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
