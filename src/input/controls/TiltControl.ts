import type { Tilt } from "../Tilt";
import { Control } from "./Control";
import type { Ride } from "./Helmsman";

const FASTEST = 4.2; // m/s
/** Above 1 = small tilts do less, so a hand that shakes does not matter. */
const CURVE = 1.4;

/** The donut goes to the side that hangs down. Level = straight on. */
export class TiltControl extends Control {
  readonly id = "tilt";
  readonly name = "Tilt";
  readonly about = "Lean the phone like a steering wheel. Tap to jump";
  readonly words = { steer: "Tilt left or right", jump: "Tap the screen" };

  constructor(private readonly tilt: Pick<Tilt, "steer" | "calibrate">) {
    super();
  }

  override begin(): void {
    this.tilt.calibrate();
  }

  override press(): boolean {
    return true;
  }

  steer(ride: Ride): number {
    const lean = Math.max(-1, Math.min(1, this.tilt.steer * this.feel));
    return this.helmsman.hold(ride, Math.sign(lean) * Math.abs(lean) ** CURVE * FASTEST);
  }
}
