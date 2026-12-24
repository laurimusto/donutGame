import { TorusShape } from "../physics/TorusShape";

/** Every number that decides how a donut rolls. Upgrades change these. */
export class DonutSpec {
  ringRadius = 0.36; // m
  tubeRadius = 0.19; // m
  /** Fluffy dough is mostly air. Coffee is 1000, so donuts float. */
  density = 270; // kg/m³
  /** Friction coefficient against dry asphalt. */
  grip = 0.95;
  /** How much of the lost grip on snow and icing comes back, 0..1. */
  hold = 0;
  /** Friction of the flat sides, compared with the edge. Low = slides on after a fall. */
  sideGrip = 1;
  /** Share of the donut's weight that works against rolling. */
  rollingResistance = 0.13;
  /** Share of the impact speed that comes back after a landing. */
  bounciness = 0.2;
  dragCoefficient = 0.8;
  /** Sideways acceleration the steering asks for, m/s². */
  steering = 7;
  /** For a standard donut, N/m. A heavier donut gets a stronger band. */
  bandStiffness = 3000;
  /** Upward speed of a jelly hop, m/s. 0 = no jelly inside. */
  hopSpeed = 0;
  fizzCharges = 0;
  fizzThrust = 0; // m/s²
  /** Crashes that the crust survives in one run. */
  crustSaves = 0;
  /** Share of the speed that is left after such a crash. */
  crustKeeps = 0;
  /** Coins closer than this jump to the donut, m. */
  coinReach = 1.15;

  get shape(): TorusShape {
    return new TorusShape(this.ringRadius, this.tubeRadius);
  }

  get mass(): number {
    return this.density * this.shape.volume;
  }
}
