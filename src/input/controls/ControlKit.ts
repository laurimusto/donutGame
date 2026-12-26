import type { Keyboard } from "../Keyboard";
import type { Tilt } from "../Tilt";
import { ButtonControl } from "./ButtonControl";
import type { Control, ControlId, ControlWords } from "./Control";
import type { Ride } from "./Helmsman";
import { SwipeControl } from "./SwipeControl";
import { TiltControl } from "./TiltControl";

/** How much one move of the hand does. */
export const FEELS = [
  { name: "Calm", times: 0.7 },
  { name: "Normal", times: 1 },
  { name: "Quick", times: 1.35 },
] as const;

const KEY_WORDS: ControlWords = { steer: "Use the arrow keys", jump: "Press arrow up" };
const HAS_FINGERS = typeof matchMedia === "undefined" || matchMedia("(pointer: coarse)").matches;

/** All ways to steer, and the one that is used now. */
export class ControlKit {
  readonly swipe = new SwipeControl();
  readonly buttons: ButtonControl;
  readonly all: readonly Control[];
  private chosen: Control = this.swipe;

  constructor(
    private readonly tilt: Tilt,
    private readonly keyboard: Pick<Keyboard, "steer">,
  ) {
    this.buttons = new ButtonControl(keyboard);
    this.all = [this.swipe, this.buttons, new TiltControl(tilt)];
  }

  /** A phone that does not tell how it is tilted is steered with the finger. */
  get current(): Control {
    return this.chosen.id === "tilt" && !this.tilt.isActive ? this.swipe : this.chosen;
  }

  /** Explains the controls to whoever plays right now. */
  get words(): ControlWords {
    return HAS_FINGERS ? this.current.words : KEY_WORDS;
  }

  /** Takes another way to steer. Call it from a tap. @returns false when the phone does not allow it */
  async choose(id: ControlId): Promise<boolean> {
    if (id === "tilt" && !(await this.tilt.turnOn())) return false;
    if (id !== "tilt") this.tilt.turnOff();
    this.set(id);
    return true;
  }

  /** What was chosen before. The tilt still waits for the first tap. */
  set(id: ControlId): void {
    this.chosen = this.all.find((control) => control.id === id) ?? this.swipe;
  }

  set feel(level: number) {
    for (const control of this.all) control.feel = (FEELS[level] ?? FEELS[1]).times;
  }

  /** The arrow keys always work, whatever was chosen. */
  steer(ride: Ride, dt: number): number {
    return (this.keyboard.steer !== 0 ? this.buttons : this.current).steer(ride, dt);
  }
}
