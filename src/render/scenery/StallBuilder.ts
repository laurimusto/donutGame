import { Color, SphereGeometry, Vector3 } from "three";
import type { LocalFrame } from "../LocalFrame";
import type { Materials } from "../Materials";
import type { StaticBatch } from "../StaticBatch";

const WOOD = new Color("#8a6242");
const DARK = new Color("#6b4a30");
const CREAM = new Color("#f7efe0");
const WARM = new Color(3.2, 2.1, 1);
const GOODS = ["#d8432f", "#f2b632", "#7fae4a", "#f58db4", "#b8743a", "#f6f1e6"].map((colour) => new Color(colour));
const size = (x: number, y: number, z: number) => new Vector3(x, y, z);

/** A market stall: counter, striped roof, and things to buy. */
export class StallBuilder {
  static readonly WIDTH = 2.6;
  private readonly ball = new SphereGeometry(0.1, 8, 6);

  constructor(
    private readonly batch: StaticBatch,
    private readonly materials: Materials,
    private readonly isLit: boolean,
  ) {}

  /** z of the frame points to the customers. */
  stand(frame: LocalFrame, colour: Color, s: number, random: () => number): void {
    const trim = this.batch.at(s, this.materials.trim);
    const half = StallBuilder.WIDTH / 2;
    for (const x of [-half, half]) {
      for (const z of [-0.85, 0.85]) trim.box(size(0.09, 2.3, 0.09), frame.at(x, 1.15, z), DARK);
    }
    trim.box(size(StallBuilder.WIDTH, 0.92, 0.1), frame.at(0, 0.46, 0.8), WOOD);
    trim.box(size(StallBuilder.WIDTH + 0.16, 0.07, 1), frame.at(0, 0.95, 0.42), DARK);
    trim.box(size(StallBuilder.WIDTH, 2.1, 0.06), frame.at(0, 1.05, -0.85), WOOD);
    this.roof(frame, colour, s);

    for (let row = 0; row < 3; row++) {
      const goods = GOODS[Math.floor(random() * GOODS.length)]!;
      const x = -half + 0.5 + row * 0.8;
      trim.box(size(0.66, 0.12, 0.7), frame.at(x, 1.03, 0.42), CREAM);
      for (let i = 0; i < 9; i++) {
        const at = frame.at(x + ((i % 3) - 1) * 0.19, 1.13 + random() * 0.03, 0.42 + (Math.floor(i / 3) - 1) * 0.2);
        trim.add(this.ball, at, goods);
      }
    }
    if (!this.isLit) return;
    const glow = this.batch.at(s, this.materials.glow, false);
    for (let i = 0; i < 5; i++) glow.add(this.ball, frame.at(-half + 0.25 + i * 0.52, 2.12, 0.95), WARM);
  }

  /** Two sloping halves with stripes, and a hem in front. */
  private roof(frame: LocalFrame, colour: Color, s: number): void {
    const trim = this.batch.at(s, this.materials.trim);
    const stripes = 8;
    const width = StallBuilder.WIDTH + 0.5;
    const step = width / stripes;
    const p = (x: number, y: number, z: number) => frame.point(x, y, z);
    for (let i = 0; i < stripes; i++) {
      const [l, r] = [-width / 2 + i * step, -width / 2 + (i + 1) * step];
      const tint = i % 2 ? CREAM : colour;
      trim.quad([p(l, 2.24, 1.2), p(r, 2.24, 1.2), p(r, 2.78, 0), p(l, 2.78, 0)], tint);
      trim.quad([p(r, 2.24, -1.2), p(l, 2.24, -1.2), p(l, 2.78, 0), p(r, 2.78, 0)], tint);
      trim.quad([p(l, 2.02, 1.2), p(r, 2.02, 1.2), p(r, 2.24, 1.2), p(l, 2.24, 1.2)], tint);
      trim.quad([p(r, 2.02, 1.19), p(l, 2.02, 1.19), p(l, 2.24, 1.19), p(r, 2.24, 1.19)], tint, undefined, [0.6, 0.6, 0.6, 0.6]);
      trim.quad([p(r, 2.23, 1.2), p(l, 2.23, 1.2), p(l, 2.77, 0), p(r, 2.77, 0)], tint, undefined, [0.55, 0.55, 0.55, 0.55]);
    }
  }
}
