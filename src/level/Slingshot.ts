import { MathUtils, Vector3 } from "three";
import type { TorusShape } from "../physics/TorusShape";
import { ElasticBand } from "../physics/forces/ElasticBand";
import type { PushZone } from "../physics/forces/SugarRush";
import type { Level } from "./Level";

/** Two posts and a band at the top of the street, and hot caramel in front of them. */
export class Slingshot implements PushZone {
  static readonly HALF_WIDTH = 1.35;
  static readonly MAX_AIM = 1.2; // m to the side
  static readonly RUNWAY_FROM = 1.2; // m
  static readonly RUNWAY_HALF_WIDTH = 2;
  /** The pull that the stiffness of the band is measured at, m. */
  private static readonly STANDARD_PULL = 3;

  readonly leftPost: Vector3;
  readonly rightPost: Vector3;

  constructor(
    private readonly level: Level,
    private readonly shape: TorusShape,
    /** How far the band can be pulled back, m. */
    readonly pull = Slingshot.STANDARD_PULL,
    /** Length of the caramel, m. */
    readonly runway = 0,
  ) {
    const bandHeight = level.placeAt(0, 0).y + shape.outerRadius + shape.sweetSpot;
    this.leftPost = new Vector3(-Slingshot.HALF_WIDTH, bandHeight, 0);
    this.rightPost = new Vector3(Slingshot.HALF_WIDTH, bandHeight, 0);
  }

  /** Donut centre while the player holds it. `pull` is 0..1, `aim` is -1..1. */
  holdPosition(pull: number, aim: number, out: Vector3): Vector3 {
    const back = MathUtils.clamp(pull, 0, 1) * this.pull;
    const sideways = MathUtils.clamp(aim, -1, 1) * Slingshot.MAX_AIM * MathUtils.clamp(pull * 2, 0, 1);
    const s = this.shape.backAt(this.shape.sweetSpot) - back;
    return out.copy(this.level.placeAt(-sideways, s)).setY(this.level.placeAt(0, s).y + this.shape.edgeAt(Math.PI));
  }

  /** @param stiffness N/m. A band for a longer pull is longer, and that makes it softer. */
  hookBand(stiffness: number): ElasticBand {
    const softer = Slingshot.stretch(Slingshot.STANDARD_PULL) / Slingshot.stretch(this.pull);
    return new ElasticBand(this.leftPost, this.rightPost, stiffness * softer);
  }

  /** Is this spot on the caramel? */
  contains(x: number, distance: number): boolean {
    const along = distance - Slingshot.RUNWAY_FROM;
    return along >= 0 && along <= this.runway && Math.abs(x) <= Slingshot.RUNWAY_HALF_WIDTH;
  }

  /** How much longer each half of the band gets, m. */
  private static stretch(pull: number): number {
    return Math.hypot(pull, Slingshot.HALF_WIDTH) - Slingshot.HALF_WIDTH;
  }
}
