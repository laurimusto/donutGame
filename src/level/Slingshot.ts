import { MathUtils, Vector3 } from "three";
import type { TorusShape } from "../physics/TorusShape";
import { ElasticBand } from "../physics/forces/ElasticBand";
import type { Level } from "./Level";

/** Two posts and a band at the top of the street. */
export class Slingshot {
  static readonly HALF_WIDTH = 1.35;
  static readonly MAX_PULL = 3; // m
  static readonly MAX_AIM = 1.2; // m to the side

  readonly leftPost: Vector3;
  readonly rightPost: Vector3;

  constructor(
    private readonly level: Level,
    private readonly shape: TorusShape,
  ) {
    const bandHeight = level.placeAt(0, 0).y + shape.outerRadius;
    this.leftPost = new Vector3(-Slingshot.HALF_WIDTH, bandHeight, 0);
    this.rightPost = new Vector3(Slingshot.HALF_WIDTH, bandHeight, 0);
  }

  /** Donut centre while the player holds it. `pull` is 0..1, `aim` is -1..1. */
  holdPosition(pull: number, aim: number, out: Vector3): Vector3 {
    const back = MathUtils.clamp(pull, 0, 1) * Slingshot.MAX_PULL;
    const sideways = MathUtils.clamp(aim, -1, 1) * Slingshot.MAX_AIM * MathUtils.clamp(pull * 2, 0, 1);
    const s = this.shape.outerRadius - back;
    return out.copy(this.level.placeAt(-sideways, s)).setY(this.level.placeAt(0, s).y + this.shape.outerRadius);
  }

  hookBand(stiffness: number): ElasticBand {
    return new ElasticBand(this.leftPost, this.rightPost, stiffness);
  }
}
