/** A solid donut. All lengths are in metres. */
export class TorusShape {
  /**
   * @param ringRadius centre of the hole to the centre of the dough tube
   * @param tubeRadius half the thickness of the dough tube
   */
  constructor(
    readonly ringRadius: number,
    readonly tubeRadius: number,
  ) {}

  /** Centre of the hole to the outer edge: the "wheel" radius when it rolls. */
  get outerRadius(): number {
    return this.ringRadius + this.tubeRadius;
  }

  get volume(): number {
    return 2 * Math.PI ** 2 * this.ringRadius * this.tubeRadius ** 2;
  }

  /** Moment of inertia for rolling (spin around the hole). */
  axialInertia(mass: number): number {
    return mass * (this.ringRadius ** 2 + 0.75 * this.tubeRadius ** 2);
  }

  /** Moment of inertia for tumbling (spin across the hole). */
  transverseInertia(mass: number): number {
    return mass * (0.5 * this.ringRadius ** 2 + 0.625 * this.tubeRadius ** 2);
  }

  /** Area facing the wind when the donut rolls edge-on. */
  get edgeArea(): number {
    return 2 * this.outerRadius * 2 * this.tubeRadius * 0.85;
  }

  /** Area facing the wind when the hole points forward. */
  get faceArea(): number {
    return Math.PI * (this.outerRadius ** 2 - (this.ringRadius - this.tubeRadius) ** 2);
  }
}
