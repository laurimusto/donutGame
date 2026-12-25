import { Quaternion, Vector3 } from "three";
import type { TorusShape } from "./TorusShape";

const precession = new Quaternion();
const selfSpin = new Quaternion();
const scratch = new Vector3();

/**
 * Rigid body of the donut.
 *
 * It stores angular momentum instead of spin rate. A donut looks the same from
 * every angle around its hole, so its free motion has an exact solution
 * (precession + self spin). That keeps the gyroscope effect stable at any speed.
 */
export class DonutBody {
  readonly position = new Vector3();
  readonly velocity = new Vector3();
  readonly orientation = new Quaternion();
  /** Direction through the hole, in world space. */
  readonly axis = new Vector3(1, 0, 0);

  private readonly momentum = new Vector3();
  private readonly spin = new Vector3();
  private shapeNow: TorusShape;
  private massNow: number;
  private axialInertia = 0;
  private transverseInertia = 0;
  private scale = 1;

  constructor(
    private readonly normalShape: TorusShape,
    private readonly normalMass: number,
  ) {
    this.shapeNow = normalShape;
    this.massNow = normalMass;
    this.weigh();
  }

  get shape(): TorusShape {
    return this.shapeNow;
  }

  get mass(): number {
    return this.massNow;
  }

  /** 1 = as big as it was baked. */
  get size(): number {
    return this.scale;
  }

  /** Height of its lowest point, m. Lumps do not count. */
  get lowest(): number {
    const { ringRadius, tubeRadius } = this.shapeNow;
    return this.position.y - tubeRadius - ringRadius * Math.sqrt(Math.max(0, 1 - this.axis.y ** 2));
  }

  /** Jumps up at `speed` m/s, whatever it was doing before. */
  leap(speed: number): void {
    this.velocity.y = Math.max(this.velocity.y, 0) + speed;
  }

  /** Grows or shrinks. It goes on at the same speed, and rolls instead of sliding. */
  resize(size: number): void {
    if (size === this.scale) return;
    const spin = this.spin.clone().multiplyScalar(this.scale / size);
    this.scale = size;
    this.shapeNow = this.normalShape.scaled(size);
    this.massNow = this.normalMass * size ** 3;
    this.weigh();
    this.setMotion(this.velocity, spin);
  }

  /** Spin rate in rad/s, world space. Read only: change it with impulses. */
  get angularVelocity(): Readonly<Vector3> {
    return this.spin;
  }

  get speed(): number {
    return this.velocity.length();
  }

  get kineticEnergy(): number {
    return 0.5 * this.mass * this.velocity.lengthSq() + 0.5 * this.momentum.dot(this.spin);
  }

  /** Puts the donut upright on its edge, not moving, hole pointing sideways. */
  reset(position: Vector3): void {
    this.position.copy(position);
    this.velocity.set(0, 0, 0);
    this.orientation.identity();
    this.momentum.set(0, 0, 0);
    this.refresh();
  }

  setMotion(velocity: Vector3, angularVelocity: Vector3): void {
    this.velocity.copy(velocity);
    const axialPart = angularVelocity.dot(this.axis);
    this.momentum
      .copy(angularVelocity)
      .multiplyScalar(this.transverseInertia)
      .addScaledVector(this.axis, axialPart * (this.axialInertia - this.transverseInertia));
    this.refresh();
  }

  applyForce(force: Vector3, dt: number): void {
    this.velocity.addScaledVector(force, dt / this.mass);
  }

  /** Push of `impulse` (N·s) at `arm`, measured from the donut centre. */
  applyImpulse(impulse: Vector3, arm: Vector3): void {
    this.velocity.addScaledVector(impulse, 1 / this.mass);
    this.momentum.add(scratch.crossVectors(arm, impulse));
    this.refreshSpin();
  }

  applyAngularImpulse(impulse: Vector3): void {
    this.momentum.add(impulse);
    this.refreshSpin();
  }

  /** Which angle of the dough points in this direction. The direction must lie in the plane of the ring. */
  angleOf(direction: Vector3): number {
    const up = scratch.set(0, 1, 0).applyQuaternion(this.orientation).dot(direction);
    const back = scratch.set(0, 0, 1).applyQuaternion(this.orientation).dot(direction);
    return Math.atan2(back, up);
  }

  /** Velocity of the point of the dough that sits at `arm` from the centre. */
  velocityAt(arm: Vector3, out: Vector3): Vector3 {
    return out.crossVectors(this.spin, arm).add(this.velocity);
  }

  /** How easily a push along `direction` at `arm` moves that point (1/kg). */
  mobilityAt(arm: Vector3, direction: Vector3): number {
    scratch.crossVectors(arm, direction);
    return 1 / this.mass + this.angularMobility(scratch);
  }

  /** v · I⁻¹ · v, for a world-space vector v. */
  angularMobility(v: Vector3): number {
    const along = v.dot(this.axis);
    const across = v.lengthSq() - along * along;
    return across / this.transverseInertia + (along * along) / this.axialInertia;
  }

  /** Moves the body forward in time with no forces acting on it. */
  integrate(dt: number): void {
    this.position.addScaledVector(this.velocity, dt);

    const along = this.momentum.dot(this.axis);
    const spinAngle = (1 / this.axialInertia - 1 / this.transverseInertia) * along * dt;
    selfSpin.setFromAxisAngle(this.axis, spinAngle);
    this.orientation.premultiply(selfSpin);

    const size = this.momentum.length();
    if (size > 1e-9) {
      scratch.copy(this.momentum).divideScalar(size);
      precession.setFromAxisAngle(scratch, (size / this.transverseInertia) * dt);
      this.orientation.premultiply(precession);
    }
    this.orientation.normalize();
    this.refresh();
  }

  private weigh(): void {
    this.axialInertia = this.shapeNow.axialInertia(this.massNow);
    this.transverseInertia = this.shapeNow.transverseInertia(this.massNow);
  }

  private refresh(): void {
    this.axis.set(1, 0, 0).applyQuaternion(this.orientation);
    this.refreshSpin();
  }

  private refreshSpin(): void {
    const along = this.momentum.dot(this.axis);
    this.spin
      .copy(this.momentum)
      .divideScalar(this.transverseInertia)
      .addScaledVector(this.axis, along * (1 / this.axialInertia - 1 / this.transverseInertia));
  }
}
