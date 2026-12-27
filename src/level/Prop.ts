import { Quaternion, Vector3 } from "three";
import { PostCollider } from "../physics/Collider";
import { GroundSample, type Ground } from "../physics/Ground";
import type { Pushable } from "../physics/Pushable";
import { GRAVITY } from "../physics/forces/Gravity";

export type PropKind = "cup" | "cone" | "crate" | "milk" | "snowman" | "gift" | "barrel" | "pumpkin" | "popcorn" | "cactus" | "gumdrop" | "chest";

interface PropBuild {
  mass: number;
  radius: number;
  height: number;
}

/** Light things on the road. Metres and kilograms. */
export const PROP_BUILDS: Record<PropKind, PropBuild> = {
  cup: { mass: 5, radius: 0.34, height: 1.05 },
  cone: { mass: 4, radius: 0.26, height: 0.8 },
  crate: { mass: 14, radius: 0.42, height: 0.74 },
  milk: { mass: 18, radius: 0.36, height: 1.15 },
  snowman: { mass: 9, radius: 0.36, height: 1.25 },
  gift: { mass: 5, radius: 0.36, height: 0.66 },
  barrel: { mass: 20, radius: 0.36, height: 1 },
  pumpkin: { mass: 7, radius: 0.38, height: 0.62 },
  popcorn: { mass: 3, radius: 0.3, height: 0.86 },
  cactus: { mass: 7, radius: 0.24, height: 1.2 },
  /** Full of coins. */
  chest: { mass: 12, radius: 0.42, height: 0.72 },
  gumdrop: { mass: 4, radius: 0.36, height: 0.62 },
};

const turn = new Quaternion();
const spinAxis = new Vector3();

/** A thing the donut can knock away. It costs the donut some speed. */
export class Prop implements Pushable {
  readonly mass: number;
  readonly velocity = new Vector3();
  readonly position: Vector3;
  readonly orientation = new Quaternion();
  readonly collider: PostCollider;

  private readonly spin = new Vector3();
  private readonly sample = new GroundSample();
  private readonly home: Vector3;
  private flying = false;

  constructor(
    readonly kind: PropKind,
    foot: Vector3,
  ) {
    const { mass, radius, height } = PROP_BUILDS[kind];
    this.mass = mass;
    this.position = new Vector3(foot.x, foot.y + height / 2, foot.z);
    this.home = this.position.clone();
    this.collider = new PostCollider(this.position, radius, height / 2);
    this.collider.target = this;
  }

  get isKnocked(): boolean {
    return this.flying;
  }

  receive(impulse: Vector3): void {
    this.velocity.addScaledVector(impulse, 1 / this.mass);
    if (this.velocity.lengthSq() > 0.05) this.flying = true;
  }

  reset(): void {
    this.position.copy(this.home);
    this.velocity.set(0, 0, 0);
    this.orientation.identity();
    this.flying = false;
    this.collider.enabled = true;
  }

  /** Simple flight and bounce. Only runs after the donut has hit it. */
  update(dt: number, ground: Ground, gravity = GRAVITY): void {
    if (!this.flying) return;
    if (this.collider.enabled) this.takeOff();

    this.velocity.y -= gravity * dt;
    this.position.addScaledVector(this.velocity, dt);
    const rate = this.spin.length();
    if (rate > 0.01) {
      turn.setFromAxisAngle(spinAxis.copy(this.spin).divideScalar(rate), rate * dt);
      this.orientation.premultiply(turn).normalize();
    }

    const { radius } = PROP_BUILDS[this.kind];
    this.ground(ground, radius, dt);
  }

  private takeOff(): void {
    this.collider.enabled = false;
    this.velocity.y += 1.5 + this.velocity.length() * 0.22;
    this.spin.set(this.velocity.z, this.velocity.x * 0.3, -this.velocity.x).multiplyScalar(0.7);
  }

  private ground(ground: Ground, radius: number, dt: number): void {
    const { height, normal } = ground.sample(this.position.x, this.position.z, this.sample, this.position.y - radius);
    const depth = height + radius - this.position.y;
    if (depth <= 0) return;
    this.position.y += depth;
    const closing = this.velocity.dot(normal);
    if (closing < 0) this.velocity.addScaledVector(normal, -closing * (closing < -1 ? 1.35 : 1));
    const drag = Math.exp(-2.2 * dt);
    this.velocity.multiplyScalar(drag);
    this.spin.multiplyScalar(Math.exp(-3 * dt));
  }
}
