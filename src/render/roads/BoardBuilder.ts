import { Color, CylinderGeometry, Matrix4, Vector3 } from "three";
import type { BoardPlan } from "../../level/BoardPlan";
import type { Level } from "../../level/Level";
import type { Materials } from "../Materials";
import { SignPainter } from "../SignPainter";
import type { StaticBatch } from "../StaticBatch";
import { MOOD_TINTS } from "./moods";
import type { RoadPaint } from "./RoadPaint";

const LOW = 3.15; // m from the road to the board
const HIGH = 0.92; // m, the board itself
const POLE = new Color("#fffaf2");
const ARROWS = 5;
const ARROW_EVERY = 4; // m

/** Boards over the special roads, and the arrows that lead there. */
export class BoardBuilder {
  private readonly signs: SignPainter;

  constructor(
    private readonly level: Level,
    private readonly materials: Materials,
    private readonly batch: StaticBatch,
    private readonly paint: RoadPaint,
    boards: readonly BoardPlan[],
  ) {
    this.signs = new SignPainter([...new Set(boards.map(({ text }) => text))]);
  }

  build({ at, x, width, text, mood }: BoardPlan): void {
    const { hills } = this.level;
    const road = hills.heightAt(at);
    const tint = MOOD_TINTS[mood];
    const trim = this.batch.at(at, this.materials.trim);
    const half = width / 2 + 0.12;
    const pole = new CylinderGeometry(0.075, 0.09, LOW + HIGH + 0.15, 10);
    const knob = new CylinderGeometry(0.02, 0.17, 0.2, 10);
    for (const side of [-1, 1]) {
      const place = new Matrix4().setPosition(x + side * half, road + (LOW + HIGH) / 2, -at);
      trim.add(pole, place, POLE);
      trim.add(knob, new Matrix4().setPosition(x + side * half, road + LOW + HIGH + 0.2, -at), tint);
    }
    const board = this.batch.at(at, this.materials.carPaint);
    board.box(new Vector3(half * 2 + 0.36, HIGH + 0.16, 0.1), new Matrix4().setPosition(x, road + LOW + HIGH / 2, -at + 0.05), POLE);
    board.box(new Vector3(half * 2 + 0.2, HIGH, 0.12), new Matrix4().setPosition(x, road + LOW + HIGH / 2, -at + 0.07), tint);
    const letters = Math.min(HIGH * 0.94, (half * 2) / (text.length * 0.44));
    this.signs.hang(this.batch.at(at, this.signs.material, false), text, new Matrix4().setPosition(x, road + LOW + HIGH / 2, -at + 0.14), letters);
    for (let i = 0; i < ARROWS; i++) this.paint.arrow(x, at - 4 - i * ARROW_EVERY, tint);
  }
}
