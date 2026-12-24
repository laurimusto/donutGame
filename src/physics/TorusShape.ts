import { Outline } from "./Outline";

/** A solid donut. All lengths are in metres. */
export class TorusShape {
  /**
   * @param ringRadius centre of the hole to the centre of the dough tube
   * @param tubeRadius half the thickness of the dough tube
   * @param outline seen from the side. Weight and inertia still count it as round.
   */
  constructor(
    readonly ringRadius: number,
    readonly tubeRadius: number,
    readonly outline: Outline = Outline.ROUND,
  ) {}

  /** The same donut, `factor` times as big. */
  scaled(factor: number): TorusShape {
    return new TorusShape(this.ringRadius * factor, this.tubeRadius * factor, this.outline);
  }

  /** Centre of the hole to the edge, at an angle of the dough. */
  edgeAt(angle: number, firmness = 1): number {
    return this.outerRadius * this.outline.at(angle, firmness);
  }

  /** A push this far above the centre makes the donut roll away without sliding. */
  get sweetSpot(): number {
    return this.axialInertia(1) / this.outerRadius;
  }

  /** How far behind the centre the round edge is, `height` above the centre. */
  backAt(height: number): number {
    return Math.sqrt(this.outerRadius ** 2 - height ** 2);
  }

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
