import type { Vector3 } from "three";
import { SideWall } from "./LongWall";

export interface WallPlan {
  /** Metres from the slingshot. */
  from: number;
  to: number;
  x: number;
}

/** A long éclair on the road. It splits the street into smaller roads. Its nose is pointed, so nobody crashes into it. */
export class EclairWall extends SideWall {
  static readonly HEIGHT = 0.8; // m
  static readonly HALF_WIDTH = 0.34; // m
  static readonly NOSE = 4; // m
  protected readonly facing = 1;

  /** @param streetAt height of the street, for a distance from the slingshot */
  constructor(
    readonly plan: WallPlan,
    private readonly streetAt: (s: number) => number,
  ) {
    super(plan.from, plan.to);
  }

  protected blocks({ x }: Vector3, s: number, feet: number, margin: number): boolean {
    return Math.abs(x - this.plan.x) < EclairWall.HALF_WIDTH + margin && feet < this.streetAt(s) + EclairWall.HEIGHT;
  }

  protected middleAt(): number {
    return this.plan.x;
  }

  protected bendAt(): number {
    return 0;
  }

  halfWidthAt(s: number): number {
    return EclairWall.HALF_WIDTH * Math.min(1, Math.max(0, (s - this.from) / EclairWall.NOSE));
  }

  protected flareAt(s: number): number {
    return s < this.from + EclairWall.NOSE ? EclairWall.HALF_WIDTH / EclairWall.NOSE : 0;
  }
}
