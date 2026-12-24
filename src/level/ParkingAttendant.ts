import type { LevelPlan } from "./LevelPlan";
import type { ObstacleKind, ObstaclePlan } from "./Obstacle";
import { SugarPad } from "./SugarPad";

const FIRST = 70; // m from the slingshot
const LAST = 75; // m before the cup
const FURTHEST_OUT = 3.9; // m from the middle
const ROOM = 9.5; // m along the road between two things. The donut needs that to change sides
const TRIES = 14; // for each thing
/** Extra things on a kilometre of road that is twice as full as normal. */
const PER_KILOMETRE = 17;

/** Tows parked things away from a finished street, or parks more, only where a way past them stays free. */
export class ParkingAttendant {
  constructor(
    private readonly street: LevelPlan,
    private readonly kinds: readonly ObstacleKind[],
    private readonly random: () => number,
  ) {}

  /** @param fullness 1 = as it is, 0.5 = half of the things are gone, 2 = twice as full */
  fill(fullness: number): LevelPlan {
    if (fullness >= 1) return this.park(Math.round(((fullness - 1) * PER_KILOMETRE * this.street.length) / 1000));
    return { ...this.street, obstacles: this.street.obstacles.filter(() => this.random() < fullness) };
  }

  /** The street with up to `count` more things on it. */
  private park(count: number): LevelPlan {
    const parked = [...this.street.obstacles];
    for (let left = count * TRIES, wanted = count; left > 0 && wanted > 0; left--) {
      const at = FIRST + this.random() * (this.street.length - FIRST - LAST);
      const x = (this.random() * 2 - 1) * FURTHEST_OUT;
      if (parked.some((other) => Math.abs(other.at - at) < ROOM) || !this.isFree(at, x)) continue;
      const kind = this.kinds[Math.floor(this.random() * this.kinds.length)]!;
      parked.push({ kind, at, x, yaw: (this.random() * 2 - 1) * 0.5 } satisfies ObstaclePlan);
      wanted--;
    }
    return { ...this.street, obstacles: parked };
  }

  /** Nothing the donut wants to roll over is here. */
  private isFree(at: number, x: number): boolean {
    const { lanes, ramps, pads, powerUps } = this.street;
    return !(
      lanes.some((lane) => at > lane.from - 3 && at < lane.to + 3 && Math.abs(lane.x - x) < lane.halfWidth + 1.4) ||
      ramps.some((ramp) => at > ramp.at - 12 && at < ramp.at + ramp.length + 4 && Math.abs(ramp.x - x) < 2.8) ||
      pads.some((pad) => at > pad.at - 10 && at < pad.at + SugarPad.LENGTH + 8 && Math.abs(pad.x - x) < 2.4) ||
      powerUps.some((bubble) => Math.abs(bubble.at - at) < 7 && Math.abs(bubble.x - x) < 2.4)
    );
  }
}
