import type { Vector3 } from "three";
import { SideWall } from "./LongWall";
import { StreetSection } from "./StreetSection";

export interface TunnelPlan {
  /** Metres from the slingshot. */
  from: number;
  to: number;
}

/** A Swiss roll over the road, hollow inside. Its walls are smooth, so nobody crashes into them. */
export class Tunnel {
  /** Inside, metres from the middle of the road. It is round, so this is also how high it is. */
  static readonly RADIUS = StreetSection.ROAD + 0.35;
  static readonly THICKNESS = 0.45;
  /** So far before the end of a street the donut leaves it, m. */
  static readonly WAY_IN = 24;
  /** So far after the start of the next one it comes out again, m. */
  static readonly WAY_OUT = 16;

  readonly walls: readonly SideWall[];

  constructor(readonly plan: TunnelPlan, streetAt: (s: number) => number) {
    this.walls = [new Lining(plan, streetAt), new Rind(plan, streetAt)];
  }
}

abstract class TunnelWall extends SideWall {
  constructor(
    { from, to }: TunnelPlan,
    protected readonly streetAt: (s: number) => number,
  ) {
    super(from, to);
  }

  protected middleAt(): number {
    return 0;
  }

  protected bendAt(): number {
    return 0;
  }

  protected flareAt(): number {
    return 0;
  }
}

/** Keeps the donut in. */
class Lining extends TunnelWall {
  protected readonly facing = -1;

  protected blocks({ x }: Vector3, s: number, feet: number): boolean {
    return Math.abs(x) < Tunnel.RADIUS + 0.1 && feet < this.streetAt(s) + Tunnel.RADIUS * 0.6;
  }

  protected halfWidthAt(): number {
    return Tunnel.RADIUS - 0.15;
  }
}

/** Keeps a donut on the pavement out. */
class Rind extends TunnelWall {
  protected readonly facing = 1;

  protected blocks({ x }: Vector3, s: number, feet: number, margin: number): boolean {
    const far = Math.abs(x);
    return far > Tunnel.RADIUS + 0.1 && far < this.halfWidthAt() + margin && feet < this.streetAt(s) + Tunnel.RADIUS * 0.6;
  }

  protected halfWidthAt(): number {
    return Tunnel.RADIUS + Tunnel.THICKNESS;
  }
}
