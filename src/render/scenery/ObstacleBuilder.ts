import { Color, CylinderGeometry, OctahedronGeometry, Vector3 } from "three";
import { OBSTACLE_SIZES, type Obstacle } from "../../level/Obstacle";
import { LocalFrame } from "../LocalFrame";
import type { Materials } from "../Materials";
import type { StaticBatch } from "../StaticBatch";
import { TreeBuilder } from "../TreeBuilder";
import { VehicleBuilder } from "../VehicleBuilder";
import type { Theme } from "../themes/Theme";
import { FlyerBuilder } from "./FlyerBuilder";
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
  private readonly flyers: FlyerBuilder;
  private readonly trees: TreeBuilder;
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
    this.flyers = new FlyerBuilder(batch, materials);
    this.trees = new TreeBuilder(batch, materials, theme.plants, random);
  }

  /** @param slope height change per metre down the street */
  place({ plan, foot, half }: Obstacle, slope: number, index: number): void {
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
    else if (kind === "pillar") this.pillar(frame, at);
    else if (kind === "planter") this.planter(frame, index, at);
    else if (kind === "roller") this.roller(frame, at);
    else if (kind === "brick") this.brick(frame, index, at, half);
    else if (kind === "cabinet") this.cabinet(frame, index, at, half);
    else if (kind !== "stall") this.flyers.draw(kind, frame, at, index, plan.rope);
    else this.stalls.stand(frame, new Color(CAR_COLOURS[index % CAR_COLOURS.length]!), at, this.random);
  }

  /** Two bricks of a toy with knobs on top. */
  private brick(frame: LocalFrame, index: number, s: number, half: Vector3): void {
    const paint = this.batch.at(s, this.materials.carPaint);
    const colours = ["#e8483f", "#3f8fe0", "#ffc531", "#4fb768"];
    const high = half.y - 0.06;
    for (let row = 0; row < 2; row++) {
      const tint = new Color(colours[(index + row) % 4]!);
      const wide = half.x * 2 - row * 0.5;
      paint.box(size(wide, high, half.z * 2), frame.at(0, high * (row + 0.5), 0), tint);
      const knobs = 4 - row;
      for (let i = 0; i < knobs; i++) for (const z of [-0.3, 0.3]) paint.add(new CylinderGeometry(0.15, 0.15, 0.12, 14), frame.at(((i + 0.5) / knobs - 0.5) * wide, high * (row + 1) + 0.05, z), tint);
    }
  }

  /** An arcade machine. The screen faces the player. */
  private cabinet(frame: LocalFrame, index: number, s: number, half: Vector3): void {
    const paint = this.batch.at(s, this.materials.carPaint);
    const glow = this.batch.at(s, this.materials.glow, false);
    const tint = new Color(["#ff3fc8", "#36e6ff", "#a24dff", "#ffe14d"][index % 4]!);
    const lit = tint.clone().multiplyScalar(1.8);
    paint.box(size(half.x * 2, half.y * 2, half.z * 1.7), frame.at(0, half.y, -0.08), new Color("#241a3c"));
    paint.box(size(half.x * 1.9, 0.12, 0.5), frame.at(0, 0.92, half.z - 0.22, 0.25), new Color("#3a2c5c"));
    glow.box(size(half.x * 1.5, 0.58, 0.04), frame.at(0, 1.4, half.z * 0.77), lit);
    glow.box(size(half.x * 1.8, 0.24, 0.05), frame.at(0, 1.95, half.z * 0.78), new Color("#fff2b0").multiplyScalar(1.4));
    for (const x of [-1, 1]) glow.box(size(0.05, half.y * 1.96, 0.05), frame.at(x * half.x, half.y, half.z * 0.72), lit);
    paint.box(size(0.36, 0.36, 0.02), frame.at(0, 1.4, half.z * 0.77 + 0.03, 0, 0, Math.PI / 4), new Color("#241a3c"));
  }

  /** A round tub with a bush and a few flowers. */
  private planter(frame: LocalFrame, index: number, s: number): void {
    const trim = this.batch.at(s, this.materials.trim);
    const [clay, rim, soil] = [new Color("#b8694a"), new Color("#d48a66"), new Color("#4a3426")];
    trim.add(new CylinderGeometry(0.47, 0.37, 0.52, 18), frame.at(0, 0.26, 0), clay);
    trim.add(new CylinderGeometry(0.52, 0.5, 0.1, 18), frame.at(0, 0.53, 0), rim);
    trim.add(new CylinderGeometry(0.45, 0.45, 0.02, 14), frame.at(0, 0.585, 0), soil);
    this.trees.bush(frame.point(0, 0.86, 0), 0.4, s);
    const petals = new Color(["#ffd447", "#ff7fae", "#ffffff"][index % 3]!);
    const bud = new OctahedronGeometry(0.055, 1);
    for (let i = 0; i < 9; i++) {
      const [angle, up] = [i * 2.4, 0.25 + ((i * 7) % 9) / 12];
      const out = Math.sqrt(1 - up ** 2) * 0.46;
      trim.add(bud, frame.at(Math.cos(angle) * out, 0.86 + up * 0.44, Math.sin(angle) * out), petals);
    }
  }

  /** A stick of striped sugar with a foot and a head. */
  private pillar(frame: LocalFrame, s: number): void {
    const { x: radius, y: half } = OBSTACLE_SIZES.pillar;
    const glossy = this.batch.at(s, this.materials.carPaint);
    const [red, white] = [new Color("#e02a4c"), new Color("#fffaf2")];
    const [turns, around, rows] = [3.2, 14, 26];
    const p = (i: number, k: number) => {
      const angle = (k / around) * Math.PI * 2;
      return frame.point(Math.cos(angle) * radius * 0.86, (i / rows) * half * 2, -Math.sin(angle) * radius * 0.86);
    };
    for (let i = 0; i < rows; i++) {
      for (let k = 0; k < around; k++) {
        const isRed = (((i / rows) * turns + k / around) % 0.5) < 0.25;
        glossy.quad([p(i, k), p(i, k + 1), p(i + 1, k + 1), p(i + 1, k)], isRed ? red : white);
      }
    }
    const plate = new CylinderGeometry(radius * 1.35, radius * 1.6, 0.12, 18);
    glossy.add(plate, frame.at(0, 0.06, 0), white);
    glossy.add(plate, frame.at(0, half * 2 - 0.05, 0, Math.PI), white);
  }

  /** A rolling pin. Light and dark stripes show that it turns. */
  private roller(frame: LocalFrame, s: number): void {
    const { y: radius, z: half } = OBSTACLE_SIZES.roller;
    const wood = this.batch.at(s, this.materials.carPaint);
    const [light, dark, grip] = [new Color("#e6b273"), new Color("#a8652f"), new Color("#c8324f")];
    const [around, body] = [20, half * 0.72];
    const p = (k: number, z: number, r = radius) => {
      const angle = (k / around) * Math.PI * 2;
      return frame.point(Math.cos(angle) * r, radius + Math.sin(angle) * r, z);
    };
    for (let k = 0; k < around; k++) {
      const tint = k % 5 === 0 ? dark : light;
      wood.quad([p(k + 1, body), p(k, body), p(k, -body), p(k + 1, -body)], tint);
      for (const end of [body, -body]) {
        const [a, b] = end > 0 ? [k, k + 1] : [k + 1, k];
        wood.quad([p(a, end), p(b, end), p(b, end, 0.12), p(a, end, 0.12)], tint);
      }
    }
    const handle = new CylinderGeometry(0.13, 0.16, half - body, 14).rotateX(Math.PI / 2);
    const knob = new CylinderGeometry(0.17, 0.17, 0.07, 14).rotateX(Math.PI / 2);
    for (const side of [-1, 1]) {
      wood.add(handle, frame.at(0, radius, (side * (half + body)) / 2), grip);
      wood.add(knob, frame.at(0, radius, side * (half - 0.03)), light);
    }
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
        paint.quad([point(i, k), point(i + 1, k), point(i + 1, k + 1), point(i, k + 1)], isStripe ? white : colour);
      }
    }
    for (const i of [0, ribs]) {
      const middle = frame.point(0, 0.03, -1.9 + (3.8 * i) / ribs);
      for (let k = 0; k < around; k++) {
        const [a, b] = i === 0 ? [point(i, k), point(i, k + 1)] : [point(i, k + 1), point(i, k)];
        paint.quad([middle.clone(), a, b, b.clone()], colour, undefined, [0.8, 0.8, 0.8, 0.8]);
      }
    }
    trim.box(size(0.07, 0.09, 2.7), frame.at(0, 0.79, 0), white);
    for (const side of [-1, 1]) {
      const oar = new CylinderGeometry(0.022, 0.022, 1.9, 6).rotateX(Math.PI / 2);
      trim.add(oar, frame.at(side * 0.52, 0.68, 0.1, 0.02, side * 0.12), new Color("#d7b27c"));
      trim.box(size(0.15, 0.02, 0.5), frame.at(side * 0.42, 0.68, 1.05, 0.02, side * 0.12), new Color("#d7b27c"));
    }
  }
}
