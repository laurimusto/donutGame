import { MathUtils, Vector3 } from "three";
import type { Collider } from "./Collider";
import { Contact } from "./Contact";
import type { DonutBody } from "./DonutBody";
import { GroundSample, type Ground } from "./Ground";
import { Surface } from "./Surface";

/** The dough tube is checked as this many balls around the ring. */
const RING_SAMPLES = 16;
const REFINE_STEPS = 4;
/** Points of the ring this close to the deepest one touch at the same time as it, m. */
const TOGETHER = 0.02;
/** Soft dough: above this speed (m/s) a lump has less and less time to push back. */
const LUMP_SPEED = 7;

export interface DonutFeel {
  grip: number;
  /** How much of the lost grip on slippery ground comes back, 0..1. */
  hold: number;
  /** Friction of the flat sides, compared with the edge. */
  sideGrip: number;
  rollingResistance: number;
  bounciness: number;
}

/** Finds every place where the donut touches the ground, a wall or a prop. */
export class ContactFinder {
  private readonly pool: Contact[] = [];
  private used = 0;

  private readonly sample = new GroundSample();
  private readonly down = new Vector3();
  private readonly side = new Vector3();
  private readonly spot = new Vector3();
  private readonly normal = new Vector3();
  /** Angle of the dough that points down right now. */
  private lowest = 0;
  /** How much of a lump the road can feel, 1..0. */
  private firmness = 1;
  /** Height of the lowest point of the donut, m. */
  private feet = 0;

  constructor(
    private readonly ground: Ground,
    private readonly wallDistance = Infinity,
  ) {}

  find(body: DonutBody, colliders: readonly Collider[], feel: DonutFeel): readonly Contact[] {
    this.used = 0;
    this.feet = body.lowest;
    this.aimRing(body);
    this.touchGround(body, feel);
    this.touchWalls(body, feel);
    for (const collider of colliders) {
      if (collider.enabled) this.touchCollider(body, collider, feel);
    }
    return this.pool.slice(0, this.used);
  }

  /** Lines up sample 0 with the point that touches first, so rolling is smooth. */
  private aimRing(body: DonutBody): void {
    this.ground.sample(body.position.x, body.position.z, this.sample, this.feet);
    const lean = this.sample.normal.dot(body.axis);
    this.down.copy(this.sample.normal).negate().addScaledVector(body.axis, lean);
    if (this.down.lengthSq() < 1e-6) this.down.set(0, 0, 1).addScaledVector(body.axis, -body.axis.z);
    this.down.normalize();
    this.side.crossVectors(body.axis, this.down);
    this.lowest = body.angleOf(this.down);
    this.firmness = Math.min(1, LUMP_SPEED / Math.max(body.speed, 1));
  }

  /** The middle of the dough tube, `angle` away from straight down. */
  private ringPoint(body: DonutBody, angle: number): Vector3 {
    const reach = body.shape.edgeAt(this.lowest + angle, this.firmness) - body.shape.tubeRadius;
    return this.spot
      .copy(body.position)
      .addScaledVector(this.down, Math.cos(angle) * reach)
      .addScaledVector(this.side, Math.sin(angle) * reach);
  }

  private touchGround(body: DonutBody, feel: DonutFeel): void {
    const { tubeRadius, outline } = body.shape;
    const foot = outline.footing(this.lowest, this.firmness);
    for (let i = 0; i < RING_SAMPLES; i++) {
      const ball = this.ringPoint(body, foot + (i / RING_SAMPLES) * Math.PI * 2);
      const { height, normal, surface } = this.ground.sample(ball.x, ball.z, this.sample, this.feet);
      const depth = tubeRadius - (ball.y - height) * normal.y;
      if (depth <= 0) continue;
      const contact = this.add(ball, normal, tubeRadius, depth);
      contact.isGround = true;
      this.setFeel(contact, body, feel, surface);
    }
    this.keepFirstTouch();
  }

  /**
   * After a high flight a whole piece of the ring is under the road at once. In real life
   * only its lowest point has touched. The rest would throw a spinning donut up like a gear.
   */
  private keepFirstTouch(): void {
    const { pool } = this;
    let deepest = 0;
    for (let i = 0; i < this.used; i++) deepest = Math.max(deepest, pool[i]!.depth);
    let kept = 0;
    for (let i = 0; i < this.used; i++) {
      const contact = pool[i]!;
      if (contact.depth < deepest - TOGETHER) continue;
      pool[i] = pool[kept]!;
      pool[kept++] = contact;
    }
    this.used = kept;
  }

  private touchWalls(body: DonutBody, feel: DonutFeel): void {
    const { ringRadius, tubeRadius } = body.shape;
    const gap = this.wallDistance - Math.abs(body.position.x);
    if (gap > ringRadius + tubeRadius) return;
    this.normal.set(-Math.sign(body.position.x), 0, 0);
    for (let i = 0; i < 4; i++) {
      const ball = this.ringPoint(body, (i / 4) * Math.PI * 2);
      const depth = tubeRadius - (this.wallDistance - Math.abs(ball.x));
      if (depth > 0) this.setFeel(this.add(ball, this.normal, tubeRadius, depth), body, feel, Surface.Wall);
    }
  }

  private touchCollider(body: DonutBody, collider: Collider, feel: DonutFeel): void {
    const { outerRadius, tubeRadius } = body.shape;
    if (!collider.isNear(body.position, outerRadius, this.feet)) return;

    this.moveSpotTowards(body, collider.guess(body.position));
    for (let i = 0; i < REFINE_STEPS; i++) {
      const distance = collider.distanceTo(this.spot, this.normal);
      if (!Number.isFinite(distance)) return;
      this.moveSpotTowards(body, this.spot.addScaledVector(this.normal, -distance));
    }
    const depth = tubeRadius - collider.distanceTo(this.spot, this.normal);
    if (depth <= 0) return;
    const contact = this.add(this.spot, this.normal, tubeRadius, depth);
    contact.target = collider.target;
    this.setFeel(contact, body, feel, collider.surface);
  }

  /** Puts `spot` on the ring, as close as possible to `goal`. */
  private moveSpotTowards(body: DonutBody, goal: Vector3): void {
    this.spot.subVectors(goal, body.position);
    this.spot.addScaledVector(body.axis, -this.spot.dot(body.axis));
    if (this.spot.lengthSq() < 1e-8) this.spot.copy(this.down);
    this.spot.setLength(body.shape.ringRadius).add(body.position);
  }

  private add(ball: Vector3, normal: Vector3, tubeRadius: number, depth: number): Contact {
    const contact = (this.pool[this.used] ??= new Contact());
    this.used++;
    contact.normal.copy(normal);
    contact.point.copy(ball).addScaledVector(normal, depth - tubeRadius);
    contact.depth = depth;
    contact.target = null;
    contact.isGround = false;
    return contact;
  }

  private setFeel(contact: Contact, body: DonutBody, feel: DonutFeel, surface: Surface): void {
    contact.surface = surface;
    const { gripFactor } = surface;
    const held = gripFactor < 1 && contact.isGround ? MathUtils.lerp(gripFactor, 1, feel.hold) : gripFactor;
    const lying = MathUtils.smoothstep(Math.abs(body.axis.y), 0.5, 0.85);
    contact.feel.grip = feel.grip * held * MathUtils.lerp(1, feel.sideGrip, lying);
    contact.feel.rollingLever = feel.rollingResistance * surface.dragFactor * body.shape.outerRadius;
    contact.feel.bounciness = feel.bounciness * surface.bounceFactor;
  }
}
