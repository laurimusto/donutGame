const CHECK_TIME = 1.5; // s of play between two decisions
const SLOW_FRAME = 1 / 48; // s
const STEP = 0.25;

/**
 * Lowers the resolution when the phone cannot keep up.
 *
 * iOS in Low Power Mode always runs at 30 frames per second. Fewer pixels do not
 * help then, so a step that gains nothing is taken back and not tried again.
 */
export class AdaptiveResolution {
  private ratio: number;
  private time = 0;
  private frames = 0;
  private before = 0;
  private isDone = false;

  constructor(
    start: number,
    private readonly lowest = 1,
  ) {
    this.ratio = start;
  }

  get pixelRatio(): number {
    return this.ratio;
  }

  /** Give it every frame time. Returns true when `pixelRatio` has changed. */
  measure(dt: number): boolean {
    if (this.isDone || dt > 0.2) return false; // a pause, not a slow frame
    this.time += dt;
    this.frames++;
    if (this.time < CHECK_TIME) return false;
    const average = this.time / this.frames;
    this.time = 0;
    this.frames = 0;
    return this.decide(average);
  }

  private decide(average: number): boolean {
    if (this.before > 0 && average > this.before * 0.93) {
      this.isDone = true;
      this.ratio += STEP;
      return true;
    }
    this.before = 0;
    if (average < SLOW_FRAME || this.ratio - STEP < this.lowest) return false;
    this.before = average;
    this.ratio -= STEP;
    return true;
  }
}
