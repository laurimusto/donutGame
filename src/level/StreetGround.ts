import type { Ground, GroundSample } from "../physics/Ground";
import { Surface } from "../physics/Surface";
import type { Bridge } from "./Bridge";
import type { HeightProfile } from "./HeightProfile";
import type { IcingLane } from "./IcingLane";
import type { Ramp } from "./Ramp";
import { StreetSection } from "./StreetSection";
import type { SyrupPuddle } from "./SyrupPuddle";

export interface PavingPlan {
  from: number;
  to: number;
  surface: Surface;
}

/** Height, tilt and material of the street at any spot. */
export class StreetGround implements Ground {
  constructor(
    private readonly hills: HeightProfile,
    private readonly road: Surface,
    private readonly paving: readonly PavingPlan[],
    private readonly lanes: readonly IcingLane[],
    private readonly syrup: readonly SyrupPuddle[],
    private readonly lava: readonly SyrupPuddle[],
    private readonly ramps: readonly Ramp[],
    private readonly bridges: readonly Bridge[],
    private readonly length: number,
    private readonly pitFloor: number,
  ) {}

  sample(x: number, z: number, out: GroundSample, feet = Infinity): GroundSample {
    const s = -z;
    if (s > this.length) {
      out.height = this.pitFloor;
      out.surface = Surface.Wall;
      out.normal.set(0, 1, 0);
      return out;
    }

    const bridge = this.bridges.find((one) => one.carries(x, s) && one.isHighEnough(s, feet));
    if (bridge) {
      out.height = bridge.floorAt(s);
      out.surface = Surface.Waffle;
      out.normal.set(0, 1, this.hills.slopeAt(s) + bridge.slopeAt(s)).normalize();
      return out;
    }

    let height = this.hills.heightAt(s) + StreetSection.heightAt(x);
    let slopeX = StreetSection.slopeAt(x);
    let slopeS = this.hills.slopeAt(s);
    let surface = this.surfaceAt(x, s);

    for (const ramp of this.ramps) {
      if (s < ramp.plan.at || s > ramp.end) continue;
      const lift = ramp.heightAt(x, s);
      if (lift <= 0) continue;
      height += lift;
      slopeX += ramp.slopeX;
      slopeS += ramp.slopeS;
      surface = Surface.Waffle;
    }

    out.height = height;
    out.surface = surface;
    out.normal.set(-slopeX, 1, slopeS).normalize();
    return out;
  }

  private surfaceAt(x: number, s: number): Surface {
    if (!StreetSection.isRoad(x)) return Surface.Pavement;
    if (this.syrup.some((puddle) => puddle.contains(x, s))) return Surface.Syrup;
    if (this.lava.some((puddle) => puddle.contains(x, s))) return Surface.Lava;
    for (const lane of this.lanes) {
      if (lane.contains(x, s)) return Surface.Icing;
    }
    return this.paving.find(({ from, to }) => s >= from && s < to)?.surface ?? this.road;
  }
}
