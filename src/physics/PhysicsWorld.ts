import { Vector3 } from "three";
import type { Collider } from "./Collider";
import type { Contact } from "./Contact";
import { ContactFinder, type DonutFeel } from "./ContactFinder";
import type { DonutBody } from "./DonutBody";
import { EnergyLedger } from "./EnergyLedger";
import { Footing } from "./Footing";
import type { Ground } from "./Ground";
import type { Force } from "./forces/Force";

const SOLVER_ROUNDS = 8;
const ALLOWED_OVERLAP = 0.002; // m
const SEPARATION_RATE = 0.25;

/** Finds solid things near a spot, so the solver can skip the rest. */
export interface ColliderSource {
  near(z: number): readonly Collider[];
}

export interface PhysicsListener {
  onImpact(speed: number, contact: Contact): void;
}

/** Runs the donut forward in small, equal steps. Same input = same result. */
export class PhysicsWorld {
  static readonly STEP = 1 / 240;

  readonly footing = new Footing();
  energy = new EnergyLedger();
  listener: PhysicsListener | null = null;

  private readonly finder: ContactFinder;
  private readonly moved = new Vector3();
  private rollingShare = 1;

  constructor(
    readonly donut: DonutBody,
    private readonly feel: DonutFeel,
    ground: Ground,
    private readonly forces: readonly Force[],
    private readonly colliders: ColliderSource = { near: () => [] },
    wallDistance = Infinity,
  ) {
    this.finder = new ContactFinder(ground, wallDistance);
  }

  /** From now on the donut loses only this share of the usual speed as it rolls. */
  easeRolling(share: number): void {
    this.rollingShare = share;
  }

  /** The same donut, on other ground. */
  goOnFrom({ energy, rollingShare }: PhysicsWorld): void {
    this.energy = energy;
    this.rollingShare = rollingShare;
  }

  step(dt = PhysicsWorld.STEP): void {
    for (const force of this.forces) {
      this.energy.add("wind", (force.lostPower?.(this.donut) ?? 0) * dt);
      force.apply(this.donut, this.footing, dt);
    }

    const contacts = this.finder.find(this.donut, this.colliders.near(this.donut.position.z), this.feel);
    this.solve(contacts);

    this.donut.integrate(dt);
    this.separate(contacts);
    this.updateFooting(contacts, dt);
    this.report(contacts);
  }

  private solve(contacts: readonly Contact[]): void {
    if (contacts.length === 0) return;
    const before = this.donut.kineticEnergy;
    for (const contact of contacts) contact.prepare(this.donut);
    for (let round = 0; round < SOLVER_ROUNDS; round++) {
      for (const contact of contacts) contact.solve(this.donut);
    }
    const after = this.donut.kineticEnergy;
    this.energy.add(contacts.every((contact) => contact.isGround) ? "sliding" : "crashes", before - after);

    for (const contact of contacts) contact.resistRolling(this.donut, this.rollingShare);
    this.energy.add("rolling", after - this.donut.kineticEnergy);
  }

  /** Gently pushes overlapping shapes apart, without adding speed. */
  private separate(contacts: readonly Contact[]): void {
    this.moved.set(0, 0, 0);
    for (const { normal, depth } of contacts) {
      const left = depth - ALLOWED_OVERLAP - this.moved.dot(normal);
      if (left > 0) this.moved.addScaledVector(normal, left * SEPARATION_RATE);
    }
    this.donut.position.add(this.moved);
  }

  private updateFooting(contacts: readonly Contact[], dt: number): void {
    let strongest: Contact | null = null;
    for (const contact of contacts) {
      if (contact.isGround && contact.normalImpulse > (strongest?.normalImpulse ?? 0)) strongest = contact;
    }
    const { footing } = this;
    footing.airTime = strongest ? 0 : footing.airTime + dt;
    footing.grounded = footing.airTime < 0.06;
    if (strongest) {
      footing.normal.copy(strongest.normal);
      footing.slipSpeed = strongest.slipSpeed;
      footing.surface = strongest.surface;
    } else if (!footing.grounded) {
      footing.normal.lerp(this.moved.set(0, 1, 0), Math.min(1, dt * 4)).normalize();
      footing.slipSpeed = 0;
    }
  }

  private report(contacts: readonly Contact[]): void {
    if (!this.listener) return;
    for (const contact of contacts) {
      if (contact.impactSpeed > 1) this.listener.onImpact(contact.impactSpeed, contact);
    }
  }
}
