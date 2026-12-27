/** How something heavy on the road moves away from the place where it was put. */
export abstract class Motion {
  /** Metres down the street, and to the right. */
  along = 0;
  across = 0;
  /** Metres above its place. */
  up = 0;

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
    this.along = this.across = this.up = 0;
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

/** Floats up and down, and to the sides. When it is up, there is room under it. */
export class Hovering extends Motion {
  /** Seconds for once up and down. */
  private static readonly PERIOD = 3.4;
  readonly reachAlong = 0;
  private time = 0;

  constructor(
    private readonly highest: number,
    readonly reachAcross: number,
    private readonly speed: number,
    private readonly start = 0,
  ) {
    super();
    this.reset();
  }

  advance(dt: number): boolean {
    this.time += dt;
    this.place();
    return true;
  }

  override reset(): void {
    this.along = this.time = 0;
    this.place();
  }

  private place(): void {
    const turn = Math.PI * 2;
    this.up = this.highest * (0.5 - 0.5 * Math.cos((this.time / Hovering.PERIOD + this.start) * turn));
    this.across = this.reachAcross > 0 ? this.reachAcross * Math.sin(this.start * turn + (this.time * this.speed) / this.reachAcross) : 0;
  }
}

/** Hangs on a rope and swings across the road, like something from a clock. */
export class Swinging extends Motion {
  readonly reachAlong = 0;
  private time = 0;
  private readonly beat: number;

  constructor(
    private readonly rope: number,
    readonly reachAcross: number,
    private readonly start = 0,
  ) {
    super();
    this.beat = Math.sqrt(9.81 / rope);
    this.reset();
  }

  /** The rope leans this far to the right, radians. */
  get lean(): number {
    return Math.asin(Math.max(-1, Math.min(1, this.across / this.rope)));
  }

  advance(dt: number): boolean {
    this.time += dt;
    this.place();
    return true;
  }

  override reset(): void {
    this.along = this.time = 0;
    this.place();
  }

  private place(): void {
    this.across = this.reachAcross * Math.sin(this.time * this.beat + this.start * Math.PI * 2);
    this.up = this.rope - Math.sqrt(this.rope ** 2 - this.across ** 2);
  }
}
