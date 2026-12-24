import { Jet } from "./Jet";

const BURN_TIME = 0.9; // s

/** A shaken soda bottle in the hole. Each charge pushes for almost a second. */
export class FizzJet extends Jet {
  constructor(
    private chargesLeft: number,
    acceleration: number,
  ) {
    super(acceleration);
  }

  get charges(): number {
    return this.chargesLeft;
  }

  fire(): boolean {
    if (this.chargesLeft <= 0 || this.isBurning) return false;
    this.chargesLeft--;
    this.light(BURN_TIME);
    return true;
  }
}
