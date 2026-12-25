/** How something heavy on the road moves away from the place where it was put. */
export abstract class Motion {
  /** Metres down the street, and to the right. */
  along = 0;
  across = 0;

  /**
   * @param ahead metres from the donut to the thing. Nothing moves off before the donut can see it.
   * @returns true when it has moved
   */
  abstract advance(dt: number, ahead: number): boolean;

  /** The furthest it gets along the road, m. Below 0 = towards the slingshot. */
  abstract readonly reachAlong: number;
  /** The furthest it gets to each side, m. */
  abstract readonly reachAcross: number;

  reset(): void {
    this.along = this.across = 0;
  }
}

/** Drives down the street, or towards the donut. */
export class Driving extends Motion {
  /** Drives off when the donut is this close, m. */
  private static readonly WAKE_UP = 105;
  /** And stops for good after this distance, m. */
  static readonly LONGEST = 130;

  readonly reachAlong: number;
  readonly reachAcross = 0;

  /** @param speed m/s. Below 0 it comes towards the donut */
  constructor(
    private readonly speed: number,
    private readonly furthest = Driving.LONGEST,
  ) {
    super();
    this.reachAlong = Math.sign(speed) * furthest;
  }

  advance(dt: number, ahead: number): boolean {
    if (Math.abs(this.along) >= this.furthest) return false;
    if (this.along === 0 && ahead > Driving.WAKE_UP) return false;
    this.along += this.speed * dt;
    return true;
  }
}

/** Rolls from side to side, the whole time. */
export class Sweeping extends Motion {
  readonly reachAlong = 0;
  private phase: number;

  constructor(
    /** To each side, m. */
    readonly reachAcross: number,
    /** The highest speed, in the middle of the way. m/s */
    private readonly speed: number,
    /** Where it starts: 0 = in the middle, 0.25 = far on the right. */
    private readonly start = 0,
  ) {
    super();
    this.phase = start;
    this.reset();
  }

  advance(dt: number): boolean {
    this.phase += (dt * this.speed) / (this.reachAcross * Math.PI * 2);
    this.place();
    return true;
  }

  override reset(): void {
    this.phase = this.start;
    this.along = 0;
    this.place();
  }

  private place(): void {
    this.across = this.reachAcross * Math.sin(this.phase * Math.PI * 2);
  }
}
