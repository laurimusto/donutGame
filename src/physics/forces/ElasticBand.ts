import { Vector3 } from "three";
import type { DonutBody } from "../DonutBody";
import type { Footing } from "../Footing";
import type { Force } from "./Force";

/**
 * The slingshot band: two springs from the posts to the back of the donut.
 * Pulling stores energy (½·k·x²); letting go turns it into speed and spin.
 */
export class ElasticBand implements Force {
  private hooked = true;
  private readonly back = new Vector3();
  private readonly pull = new Vector3();
  private readonly arm = new Vector3();

  constructor(
    private readonly leftPost: Vector3,
    private readonly rightPost: Vector3,
    /** Spring stiffness of each half, N/m. */
    private readonly stiffness: number,
  ) {}

  get isHooked(): boolean {
    return this.hooked;
  }

  /**
   * Where the band presses on the dough: on the back, a bit above the middle.
   * There the donut leaves the band already rolling. A push at the middle would
   * only make it slide, and the road would eat a third of the speed.
   */
  static pressPoint({ position, shape }: DonutBody, out: Vector3): Vector3 {
    const height = shape.sweetSpot;
    return out.set(position.x, position.y + height, position.z + shape.backAt(height));
  }

  apply(body: DonutBody, _footing: Footing, dt: number): void {
    if (!this.hooked) return;
    ElasticBand.pressPoint(body, this.back);
    if (this.back.z <= this.leftPost.z) {
      this.hooked = false;
      return;
    }
    this.springForce(body, this.leftPost, dt);
    this.springForce(body, this.rightPost, dt);
  }

  private springForce(body: DonutBody, post: Vector3, dt: number): void {
    const restLength = Math.abs(this.leftPost.x - this.rightPost.x) / 2;
    this.pull.subVectors(post, this.back);
    const stretch = this.pull.length() - restLength;
    if (stretch <= 0) return;
    const { sweetSpot, outerRadius } = body.shape;
    this.arm.set(0, sweetSpot, 0);
    // The band has to turn the donut too, so it feels heavier than it is.
    const share = 1 / (1 + sweetSpot / outerRadius);
    body.applyImpulse(this.pull.setLength(this.stiffness * stretch * share * dt), this.arm);
  }
}
