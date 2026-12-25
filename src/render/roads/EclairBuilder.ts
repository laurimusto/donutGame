import { Color, Vector3 } from "three";
import { EclairWall } from "../../level/EclairWall";
import type { Level } from "../../level/Level";
import type { Materials } from "../Materials";
import type { StaticBatch } from "../StaticBatch";

const STEP = 0.8; // m
const AROUND = 10;
/** Below 1 the oval is fuller than a circle. */
const FULL = 0.8;
const DOUGH = new Color("#d99a4e");
const CHOCOLATE = new Color("#3b1d10");
const SUGAR = new Color("#fff3e0");
const normal = new Vector3();
const spot = new Vector3();

/** Bakes the éclairs that split the road: light dough, dark glaze, and a line of sugar in a zigzag. */
export class EclairBuilder {
  constructor(
    private readonly level: Level,
    private readonly materials: Materials,
    private readonly batch: StaticBatch,
  ) {}

  build(wall: EclairWall): void {
    const { from, to } = wall;
    const rows = Math.ceil((to - from) / STEP);
    let before: number[] = [];
    let writer = this.batch.at(from, this.materials.trim);
    for (let r = 0; r <= rows; r++) {
      const s = Math.min(from + r * STEP, to);
      const next = this.batch.at(s + 0.001, this.materials.trim);
      const row = this.ring(wall, s, writer);
      for (let k = 0; k < AROUND && r > 0; k++) {
        writer.triangle(before[k]!, before[k + 1]!, row[k + 1]!);
        writer.triangle(before[k]!, row[k + 1]!, row[k]!);
      }
      before = next === writer ? row : this.ring(wall, s, next);
      writer = next;
    }
    this.zigzag(wall);
  }

  /** Half an oval over the road, from left to right. */
  private ring(wall: EclairWall, s: number, writer: ReturnType<StaticBatch["at"]>): number[] {
    const { half, high } = EclairBuilder.sizeAt(wall, s);
    const road = this.level.hills.heightAt(s) - 0.03;
    return Array.from({ length: AROUND + 1 }, (_, k) => {
      const angle = Math.PI * (1 - k / AROUND);
      const [x, y] = [Math.cos(angle), Math.sin(angle)];
      normal.set(x * high, y * half, 0).normalize();
      spot.set(wall.plan.x + x * half, road + y ** FULL * high, -s);
      return writer.vertex(spot, normal, 0, 0, y > 0.62 ? CHOCOLATE : DOUGH);
    });
  }

  /** It is pointed at its nose and round at its end. */
  private static sizeAt(wall: EclairWall, s: number): { half: number; high: number } {
    const toEnd = Math.min(1, Math.sqrt(Math.max(0, wall.to - s) / 1.2) + 0.05);
    const half = wall.halfWidthAt(s) * toEnd + 0.03;
    return { half, high: (EclairWall.HEIGHT * half) / (EclairWall.HALF_WIDTH + 0.03) };
  }

  private zigzag(wall: EclairWall): void {
    const [step, wide] = [0.36, 0.09];
    const swing = [-0.18, 0, 0.18, 0];
    const p = (i: number, more: number) => {
      const s = wall.from + EclairWall.NOSE * 0.7 + i * step + more;
      const { half, high } = EclairBuilder.sizeAt(wall, s);
      const x = swing[i % 4]! * (half / 0.37);
      const top = Math.sqrt(1 - (x / half) ** 2) ** FULL * high;
      return new Vector3(wall.plan.x + x, this.level.hills.heightAt(s) - 0.015 + top, -s);
    };
    const count = Math.floor((wall.to - 1.5 - wall.from - EclairWall.NOSE * 0.7) / step);
    for (let i = 0; i < count; i++) {
      const writer = this.batch.at(-p(i, 0).z, this.materials.trim, false);
      const goesRight = swing[i % 4]! < swing[(i + 1) % 4]!;
      const [l, r] = goesRight ? [i, i + 1] : [i + 1, i];
      writer.quad([p(l, 0), p(r, 0), p(r, wide), p(l, wide)], SUGAR);
    }
  }
}
