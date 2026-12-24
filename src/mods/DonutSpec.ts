import { TorusShape } from "../physics/TorusShape";

/** Every number that decides how a donut rolls. Mods change these. */
export class DonutSpec {
  ringRadius = 0.36; // m
  tubeRadius = 0.19; // m
  /** Fluffy dough is mostly air. Coffee is 1000, so donuts float. */
  density = 270; // kg/m³
  /** Friction coefficient against dry asphalt. */
  grip = 0.8;
  /** Share of the donut's weight that works against rolling. */
  rollingResistance = 0.13;
  /** Share of the impact speed that comes back after a landing. */
  bounciness = 0.2;
  dragCoefficient = 0.8;
  /** Sideways acceleration the steering asks for, m/s². */
  steering = 5;
  bandStiffness = 1600; // N/m
  /** Upward speed of a jelly hop, m/s. 0 = no jelly inside. */
  hopSpeed = 0;
  fizzCharges = 0;
  fizzThrust = 5.5; // m/s² on a standard donut

  get shape(): TorusShape {
    return new TorusShape(this.ringRadius, this.tubeRadius);
  }

  get mass(): number {
    return this.density * this.shape.volume;
  }
}
