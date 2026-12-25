const DISTANCE = 42; // px
const TIME = 0.16; // s
/** It has to go up much more than to the side, or steering would set it off. */
const STEEPNESS = 1.6;

interface Touch {
  time: number;
  x: number;
  y: number;
}

/** Notices when a finger that is already on the screen flicks up. */
export class Flick {
  private trail: Touch[] = [];

  /** The finger is down again, or gone. */
  reset(): void {
    this.trail = [];
  }

  /** @returns true once for every flick. @param time in seconds */
  follow(time: number, x: number, y: number): boolean {
    this.trail = this.trail.filter((touch) => time - touch.time <= TIME);
    this.trail.push({ time, x, y });
    const isUp = this.trail.some((touch) => touch.y - y > DISTANCE && touch.y - y > Math.abs(touch.x - x) * STEEPNESS);
    if (isUp) this.reset();
    return isUp;
  }
}
