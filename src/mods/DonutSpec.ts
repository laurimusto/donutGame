import { Outline } from "../physics/Outline";
import { TorusShape } from "../physics/TorusShape";
import { FIRST_SHAPE } from "./firstShape";

/** Every number that decides how a donut rolls. Upgrades change these. */
export class DonutSpec {
  ringRadius = 0.36; // m
  tubeRadius = 0.19; // m
  /** The outline the player wants. Round, until the player draws something else. */
  wish = Outline.ROUND;
  /** How much of that wish the dough keeps, 0..1. At 0 it springs back to its first, odd shape. */
  kneading = 0;
  /** Fluffy dough is mostly air. Coffee is 1000, so donuts float. */
  density = 270; // kg/m³
  /** Friction coefficient against dry asphalt. */
  grip = 0.95;
  /** How much of the lost grip on snow and icing comes back, 0..1. */
  hold = 0;
  /** Friction of the flat sides, compared with the edge. Low = slides on after a fall. */
  sideGrip = 1;
  /** Share of the donut's weight that works against rolling. */
  rollingResistance = 0.066;
  /** Share of the impact speed that comes back after a landing. */
  bounciness = 0.18;
  dragCoefficient = 0.7;
  /** Sideways acceleration the steering asks for, m/s². */
  steering = 7;
  /** For a standard donut, N/m. A heavier donut gets a stronger band. */
  bandStiffness = 4700;
  /** How far the band can be pulled back, m. */
  pull = 3;
  /** Length of the hot caramel in front of the slingshot, m. */
  runway = 0;
  /** Upward speed of one jump, m/s. Every donut can jump: this is 0.9 m high. */
  hopSpeed = 4.2;
  fizzCharges = 0;
  fizzThrust = 0; // m/s²
  /** Crashes that the crust survives in one run. */
  crustSaves = 0;
  /** Share of the speed that is left after such a crash. */
  crustKeeps = 0;
  /** Coins closer than this jump to the donut, m. */
  coinReach = 1.15;
  /** Every coin counts this many times, as money and as points. */
  coinWorth = 1;

  get outline(): Outline {
    return FIRST_SHAPE.towards(this.wish, this.kneading);
  }

  get shape(): TorusShape {
    return new TorusShape(this.ringRadius, this.tubeRadius, this.outline);
  }

  get mass(): number {
    return this.density * new TorusShape(this.ringRadius, this.tubeRadius).volume;
  }
}
