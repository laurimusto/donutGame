import { Color, CylinderGeometry } from "three";
import type { LocalFrame } from "../LocalFrame";
import type { Materials } from "../Materials";
import type { StaticBatch } from "../StaticBatch";

const STRAW = new Color("#d9b45f");
const STRAW_END = new Color("#c49b4a");
const TWINE = new Color("#7a5a34");

/** A round bale of straw, lying on its side. */
export class StrawBale {
  static readonly RADIUS = 0.68;
  private readonly drum = StrawBale.cylinder(StrawBale.RADIUS, 1.42, 26);
  private readonly core = StrawBale.cylinder(StrawBale.RADIUS * 0.62, 1.45, 20);
  private readonly ring = new CylinderGeometry(StrawBale.RADIUS + 0.008, StrawBale.RADIUS + 0.008, 0.03, 26, 1, true).rotateZ(Math.PI / 2);

  constructor(
    private readonly batch: StaticBatch,
    private readonly materials: Materials,
  ) {
    const uv = this.drum.getAttribute("uv");
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 1.5, uv.getY(i) * 0.5);
  }

  put(frame: LocalFrame, s: number): void {
    const straw = this.batch.at(s, this.materials.tintedSurface("grass"));
    const middle = () => frame.at(0, StrawBale.RADIUS, 0);
    straw.add(this.drum, middle(), STRAW);
    straw.add(this.core, middle(), STRAW_END);
    const trim = this.batch.at(s, this.materials.trim);
    for (const x of [-0.45, 0, 0.45]) trim.add(this.ring, frame.at(x, StrawBale.RADIUS, 0), TWINE);
  }

  private static cylinder(radius: number, width: number, sides: number): CylinderGeometry {
    return new CylinderGeometry(radius, radius, width, sides).rotateZ(Math.PI / 2);
  }
}
