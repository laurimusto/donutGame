import { Vector3 } from "three";
import type { DonutBody } from "../DonutBody";
import type { Footing } from "../Footing";
import type { Force } from "./Force";

/**
 * The slingshot band: two springs from the posts to the back of the donut.
 * Pulling stores energy (½·k·x²); letting go turns it into speed.
 */
export class ElasticBand implements Force {
  private hooked = true;
  private readonly back = new Vector3();
  private readonly pull = new Vector3();

  constructor(
    private readonly leftPost: Vector3,
    private readonly rightPost: Vector3,
    /** Spring stiffness of each half, N/m. */
    private readonly stiffness: number,
  ) {}

  get isHooked(): boolean {
    return this.hooked;
  }

  /** Where the band presses on the dough: the rear edge, at centre height. */
  static pressPoint(body: DonutBody, out: Vector3): Vector3 {
    return out.copy(body.position).setZ(body.position.z + body.shape.outerRadius);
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
    if (stretch > 0) body.applyForce(this.pull.setLength(this.stiffness * stretch), dt);
  }
}
