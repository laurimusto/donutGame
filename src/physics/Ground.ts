import { Vector3 } from "three";
import { Surface } from "./Surface";

/** Result of asking the ground about one spot. Reused to avoid garbage. */
export class GroundSample {
  height = 0;
  surface: Surface = Surface.Asphalt;
  readonly normal = new Vector3(0, 1, 0);
}

export interface Ground {
  /** @param feet height of the lowest point of whatever asks. A floor above it does not count. */
  sample(x: number, z: number, out: GroundSample, feet?: number): GroundSample;
}

/** Endless flat slope. Handy for checking physics against formulas. */
export class SlopeGround implements Ground {
  private readonly rise: number;
  private readonly normal: Vector3;

  /** @param angle downhill angle in radians, falling towards -z */
  constructor(
    angle: number,
    private readonly surface: Surface = Surface.Asphalt,
  ) {
    this.rise = Math.tan(angle);
    this.normal = new Vector3(0, Math.cos(angle), -Math.sin(angle));
  }

  sample(_x: number, z: number, out: GroundSample): GroundSample {
    out.height = z * this.rise;
    out.surface = this.surface;
    out.normal.copy(this.normal);
    return out;
  }
}
