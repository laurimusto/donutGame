import { MathUtils } from "three";
import { StreetSection } from "../../level/StreetSection";
import { Flick } from "../Flick";
import { Control } from "./Control";
import type { Ride } from "./Helmsman";

/** The finger moves this far for one metre of road, px. */
const METRE = 42;
/** The place can be at most this far away, so the donut answers at once when the finger turns back. Metres. */
const LEASH = 3;
/** Fingers are never quite still, px. */
const STILL = 5;
const FASTEST = 5.5; // m/s
const ARRIVED = 0.15; // m

/** Moves the donut as far as the finger moves, like pushing it over a table. Then it rolls straight on. */
export class SwipeControl extends Control {
  readonly id = "swipe";
  readonly name = "Swipe";
  readonly about = "The donut moves as far as your finger. Swipe up to jump";
  readonly words = { steer: "Slide left or right", jump: "Swipe up" };

  private readonly flick = new Flick();
  private goal: number | null = null;
  private isDown = false;
  private hasMoved = false;
  private seen = 0;
  /** Metres that the finger has asked for since the last picture. */
  private asked = 0;

  override begin(): void {
    this.goal = null;
    this.isDown = this.hasMoved = false;
    this.asked = 0;
  }

  override press(): boolean {
    this.flick.reset();
    this.isDown = true;
    this.hasMoved = false;
    this.seen = 0;
    return false;
  }

  override drag(time: number, dx: number, x: number, y: number): boolean {
    if (!this.hasMoved && Math.abs(dx) >= STILL) {
      this.hasMoved = true;
      this.seen = Math.sign(dx) * STILL;
    }
    if (this.hasMoved) {
      this.asked += ((dx - this.seen) / METRE) * this.feel;
      this.seen = dx;
    }
    return this.flick.follow(time, x, y);
  }

  override lift(): void {
    this.isDown = false;
  }

  steer(ride: Ride): number {
    if (this.asked !== 0) {
      const edge = StreetSection.ROAD + 1.5;
      const wish = (this.goal ?? ride.x) + this.asked;
      this.goal = MathUtils.clamp(MathUtils.clamp(wish, ride.x - LEASH, ride.x + LEASH), -edge, edge);
      this.asked = 0;
    }
    if (this.goal === null) return this.helmsman.hold(ride, 0);
    // The move ends when the donut is there, not when the finger is gone.
    if (!this.isDown && Math.abs(this.goal - ride.x) < ARRIVED) this.goal = null;
    return this.helmsman.goTo(ride, this.goal ?? ride.x, FASTEST);
  }
}
