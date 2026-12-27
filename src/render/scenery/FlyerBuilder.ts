import { CapsuleGeometry, Color, ConeGeometry, CylinderGeometry, IcosahedronGeometry, SphereGeometry, TorusGeometry, Vector3, type BufferGeometry } from "three";
import { OBSTACLE_SIZES, type FlyerKind } from "../../level/Obstacle";
import type { LocalFrame } from "../LocalFrame";
import type { Materials } from "../Materials";
import type { StaticBatch } from "../StaticBatch";

const size = (x: number, y: number, z: number) => new Vector3(x, y, z);
const [WHITE, DARK, YELLOW] = [new Color("#fbfaf6"), new Color("#25232b"), new Color("#ffc928")];

/** Draws what flies, swings and rolls over the road. Every shape stands on height 0. */
export class FlyerBuilder {
  private readonly ball = new SphereGeometry(1, 18, 12);
  private readonly lump = new IcosahedronGeometry(1, 1);

  constructor(
    private readonly batch: StaticBatch,
    private readonly materials: Materials,
  ) {}

  /** @param rope length of the rope of a pendulum, m */
  draw(kind: FlyerKind, frame: LocalFrame, s: number, index: number, rope = 0): void {
    const half = OBSTACLE_SIZES[kind];
    const paint = (geometry: BufferGeometry, x: number, y: number, z: number, colour: Color, scale = size(1, 1, 1), turnX = 0, turnY = 0, turnZ = 0, isGlowing = false) =>
      this.batch.at(s, isGlowing ? this.materials.glow : this.materials.carPaint, !isGlowing).add(geometry, frame.at(x, y, z, turnX, turnY, turnZ).clone().scale(scale), colour);
    const blob = (x: number, y: number, z: number, r: readonly [number, number, number], colour: Color) => paint(this.ball, x, y, z, colour, size(...r));
    const draw: Record<FlyerKind, () => void> = {
      ufo: () => {
        blob(0, 0.3, 0, [0.95, 0.17, 0.95], new Color("#b9c6d6"));
        blob(0, 0.42, 0, [0.46, 0.34, 0.46], new Color("#7fe9ff"));
        for (let i = 0; i < 10; i++) {
          const turn = (i / 10) * Math.PI * 2;
          paint(this.ball, Math.cos(turn) * 0.82, 0.24, Math.sin(turn) * 0.82, new Color(i % 2 ? "#ff5fd0" : "#a8ff5a").multiplyScalar(2), size(0.07, 0.07, 0.07), 0, 0, 0, true);
        }
        paint(new ConeGeometry(0.42, 0.22, 16, 1, true), 0, 0.1, 0, new Color("#8dffcf").multiplyScalar(1.6), size(1, 1, 1), 0, 0, 0, true);
      },
      gull: () => {
        blob(0, 0.2, 0, [0.16, 0.15, 0.34], WHITE);
        blob(0, 0.28, 0.32, [0.11, 0.11, 0.12], WHITE);
        paint(new ConeGeometry(0.04, 0.17, 8), 0, 0.26, 0.5, new Color("#ff9a2e"), size(1, 1, 1), Math.PI / 2);
        for (const side of [-1, 1]) {
          paint(this.ball, side * 0.34, 0.29, 0, WHITE, size(0.27, 0.03, 0.14), 0, 0, side * 0.35);
          paint(this.ball, side * 0.68, 0.32, -0.03, new Color("#8d99a6"), size(0.2, 0.025, 0.1), 0, 0, side * -0.2);
          blob(side * 0.07, 0.31, 0.41, [0.022, 0.022, 0.022], DARK);
        }
      },
      bee: () => {
        for (let i = 0; i < 5; i++) blob(0, 0.32, -0.26 + i * 0.12, [0.25 - Math.abs(i - 2) * 0.03, 0.25 - Math.abs(i - 2) * 0.03, 0.085], i % 2 ? DARK : YELLOW);
        blob(0, 0.36, 0.38, [0.17, 0.17, 0.15], YELLOW);
        for (const side of [-1, 1]) {
          blob(side * 0.09, 0.42, 0.5, [0.045, 0.06, 0.03], DARK);
          paint(this.ball, side * 0.26, 0.6, -0.04, new Color("#dff5ff"), size(0.24, 0.02, 0.13), 0, 0, side * 0.5);
        }
      },
      ghost: () => {
        const sheet = new Color("#f1f6ff");
        paint(new CapsuleGeometry(0.4, 0.45, 8, 20), 0, 0.82, 0, sheet);
        for (let i = 0; i < 7; i++) {
          const turn = (i / 7) * Math.PI * 2;
          blob(Math.cos(turn) * 0.29, 0.3, Math.sin(turn) * 0.29, [0.14, 0.24, 0.14], sheet);
        }
        for (const side of [-1, 1]) blob(side * 0.14, 1.02, 0.34, [0.06, 0.1, 0.05], DARK);
        blob(0, 0.78, 0.38, [0.08, 0.11, 0.05], DARK);
      },
      snowball: () => {
        paint(this.lump, 0, half.y, 0, new Color("#f4f9ff"), size(0.72, 0.72, 0.72));
        for (const [x, y, z] of [[0.4, 0.4, 0.4], [-0.5, 0.2, 0.3], [0.1, -0.5, 0.45], [-0.2, 0.6, -0.3], [0.5, -0.3, -0.35]] as const) blob(x, half.y + y, z, [0.17, 0.17, 0.17], new Color("#dbe9f7"));
      },
      tumbleweed: () => {
        for (let i = 0; i < 9; i++) paint(new TorusGeometry(0.34 + (i % 3) * 0.08, 0.02, 4, 16), 0, half.y, 0, new Color(i % 2 ? "#a9793d" : "#8a5e2b"), size(1, 1, 1), i * 0.9, i * 1.7, i * 0.6);
      },
      pendulum: () => {
        const colours = [["#e0254f", "#fffaf5"], ["#36c6b0", "#f6fff9"], ["#8d62e0", "#ffd1ec"]][index % 3]!;
        for (let i = 0; i < 6; i++) {
          const slice = new SphereGeometry(0.62, 8, 14, (i / 6) * Math.PI * 2, Math.PI / 3);
          paint(slice, 0, half.y, 0, new Color(colours[i % 2]!));
        }
        paint(new CylinderGeometry(0.035, 0.035, rope - 0.5, 6), 0, half.y + 0.55 + (rope - 0.5) / 2, 0, new Color("#6b4a3c"));
        paint(new CylinderGeometry(0.14, 0.18, 0.14, 12), 0, half.y + 0.64, 0, YELLOW);
      },
      storm: () => {
        const grey = new Color("#6f7a94");
        for (const [x, y, z, r] of [[0, 0.55, 0, 0.5], [-0.58, 0.45, 0.05, 0.38], [0.58, 0.45, 0, 0.4], [-0.25, 0.78, -0.1, 0.36], [0.28, 0.72, 0.1, 0.36], [0, 0.42, 0.35, 0.3]] as const) blob(x, y, z, [r, r * 0.8, r], grey);
        for (const side of [-1, 1]) blob(side * 0.18, 0.62, 0.52, [0.05, 0.08, 0.04], DARK);
        const bolt = new Color("#ffe14d").multiplyScalar(2);
        for (const [x, y, turn] of [[0.05, 0.12, 0.5], [-0.04, -0.06, -0.5], [0.04, -0.24, 0.5]] as const) paint(new CylinderGeometry(0.045, 0.045, 0.26, 4), x, y, 0.3, bolt, size(1, 1, 1), 0, 0, turn, true);
      },
    };
    draw[kind]();
  }

  /** What the rope of a pendulum hangs from: two striped poles and a beam over the road. */
  gantry(frame: LocalFrame, s: number, x: number, high: number): void {
    const trim = this.batch.at(s, this.materials.trim);
    const [red, white] = [new Color("#e0254f"), new Color("#fff6ee")];
    const wide = 7;
    const rows = 12;
    for (const side of [-1, 1]) {
      for (let i = 0; i < rows; i++) trim.add(new CylinderGeometry(0.13, 0.13, high / rows, 10), frame.at(side * wide - x, ((i + 0.5) * high) / rows, 0), i % 2 ? red : white);
    }
    trim.box(size(wide * 2 + 0.4, 0.2, 0.2), frame.at(-x, high, 0), white);
  }
}
