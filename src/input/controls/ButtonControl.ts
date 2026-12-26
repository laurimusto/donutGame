import { MathUtils } from "three";
import type { Keyboard } from "../Keyboard";
import { Control } from "./Control";
import type { Ride } from "./Helmsman";

export type Side = "left" | "right";

const FASTEST = 3.8; // m/s
/** A short tap is a small step. It takes this long until the donut goes to the side at full speed, seconds. */
const BUILD_UP = 0.7;
/** Share of the full speed that a tap has at once. */
const TAP = 0.35;

/** Two big buttons, or the arrow keys. As long as one is held, the donut goes to that side. */
export class ButtonControl extends Control {
  readonly id = "buttons";
  readonly name = "Buttons";
  readonly about = "Hold left or right. Let go to roll straight";
  readonly words = { steer: "Hold left or right", jump: "Tap the jump button" };

  private readonly held = new Set<Side>();
  private since = 0;
  private side = 0;

  constructor(private readonly keyboard: Pick<Keyboard, "steer">) {
    super();
  }

  hold(side: Side, isHeld: boolean): void {
    if (isHeld) this.held.add(side);
    else this.held.delete(side);
  }

  override begin(): void {
    this.held.clear();
    this.side = this.since = 0;
  }

  steer(ride: Ride, dt: number): number {
    const side = this.keyboard.steer || Number(this.held.has("right")) - Number(this.held.has("left"));
    this.since = side === this.side ? this.since + dt : 0;
    this.side = side;
    const share = TAP + (1 - TAP) * MathUtils.clamp(this.since / BUILD_UP, 0, 1);
    return this.helmsman.hold(ride, side * share * FASTEST * this.feel);
  }
}
