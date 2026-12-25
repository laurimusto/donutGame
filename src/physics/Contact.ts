import { Vector3 } from "three";
import type { DonutBody } from "./DonutBody";
import type { Pushable } from "./Pushable";
import { Surface } from "./Surface";

/** Impacts slower than this (m/s) do not bounce. Stops endless tiny hops. */
const RESTING_SPEED = 0.8;
/** Size of the contact patch in metres. Slows a donut that spins on the spot. */
const PATCH_RADIUS = 0.03;

const slip = new Vector3();
const push = new Vector3();
const roll = new Vector3();

/** How the two touching things rub and bounce. */
export interface ContactFeel {
  /** Coulomb friction coefficient. */
  grip: number;
  /** Rolling resistance coefficient × wheel radius, in metres. */
  rollingLever: number;
  /** 0 = lands dead, 1 = perfect bounce. */
  bounciness: number;
}

/** One touching point. It knows how to stop sinking, sliding and rolling. */
export class Contact {
  readonly point = new Vector3();
  readonly normal = new Vector3(0, 1, 0);
  depth = 0;
  surface: Surface = Surface.Asphalt;
  feel: ContactFeel = { grip: 0, rollingLever: 0, bounciness: 0 };
  target: Pushable | null = null;
  isGround = false;

  /** Total push along the normal in this step, N·s. */
  normalImpulse = 0;
  /** How fast the surfaces hit each other, m/s. */
  impactSpeed = 0;
  /** How fast the dough slides over the surface, m/s. */
  slipSpeed = 0;

  private readonly arm = new Vector3();
  private readonly frictionImpulse = new Vector3();
  private bounceSpeed = 0;
  private normalMobility = 0;

  prepare(body: DonutBody): void {
    this.arm.subVectors(this.point, body.position);
    this.normalMobility = body.mobilityAt(this.arm, this.normal) + this.targetMobility;
    this.normalImpulse = 0;
    this.frictionImpulse.set(0, 0, 0);

    this.relativeVelocity(body, slip);
    const closing = -slip.dot(this.normal);
    this.impactSpeed = Math.max(0, closing);
    this.slipSpeed = slip.addScaledVector(this.normal, closing).length();
    this.bounceSpeed = closing > RESTING_SPEED ? closing * this.feel.bounciness : 0;
  }

  solve(body: DonutBody): void {
    this.solveNormal(body);
    this.solveFriction(body);
  }

  /** Dough bends as it rolls. That costs energy: rolling resistance. */
  resistRolling(body: DonutBody, share = 1): void {
    if (this.normalImpulse <= 0) return;
    const spinAboutNormal = body.angularVelocity.dot(this.normal);
    roll.copy(body.angularVelocity).addScaledVector(this.normal, -spinAboutNormal);
    this.brakeSpin(body, roll, this.feel.rollingLever * share * this.normalImpulse);

    roll.copy(this.normal).multiplyScalar(spinAboutNormal);
    this.brakeSpin(body, roll, this.feel.grip * PATCH_RADIUS * this.normalImpulse);
  }

  private solveNormal(body: DonutBody): void {
    this.relativeVelocity(body, slip);
    const wanted = (this.bounceSpeed - slip.dot(this.normal)) / this.normalMobility;
    const before = this.normalImpulse;
    this.normalImpulse = Math.max(0, before + wanted);
    this.apply(body, push.copy(this.normal).multiplyScalar(this.normalImpulse - before));
  }

  private solveFriction(body: DonutBody): void {
    this.relativeVelocity(body, slip);
    slip.addScaledVector(this.normal, -slip.dot(this.normal));
    const speed = slip.length();
    if (speed < 1e-7) return;

    slip.divideScalar(speed);
    const mobility = body.mobilityAt(this.arm, slip) + this.targetMobility;
    push.copy(this.frictionImpulse);
    this.frictionImpulse.addScaledVector(slip, -speed / mobility);
    const limit = this.feel.grip * this.normalImpulse;
    this.frictionImpulse.clampLength(0, limit);
    this.apply(body, push.subVectors(this.frictionImpulse, push));
  }

  private brakeSpin(body: DonutBody, spin: Vector3, maxImpulse: number): void {
    const rate = spin.length();
    if (rate < 1e-6) return;
    spin.divideScalar(rate);
    const fullStop = rate / body.angularMobility(spin);
    body.applyAngularImpulse(spin.multiplyScalar(-Math.min(maxImpulse, fullStop)));
  }

  private apply(body: DonutBody, impulse: Vector3): void {
    body.applyImpulse(impulse, this.arm);
    this.target?.receive(impulse.negate());
  }

  private relativeVelocity(body: DonutBody, out: Vector3): void {
    body.velocityAt(this.arm, out);
    if (this.target) out.sub(this.target.velocity);
  }

  private get targetMobility(): number {
    return this.target ? 1 / this.target.mass : 0;
  }
}
