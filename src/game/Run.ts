import { Quaternion, Vector3 } from "three";
import type { Coin } from "../level/CoinField";
import type { Level } from "../level/Level";
import type { Prop } from "../level/Prop";
import { Slingshot } from "../level/Slingshot";
import { StreetSection } from "../level/StreetSection";
import type { DonutSpec } from "../mods/DonutSpec";
import type { Contact } from "../physics/Contact";
import { DonutBody } from "../physics/DonutBody";
import { PhysicsWorld } from "../physics/PhysicsWorld";
import { AirDrag } from "../physics/forces/AirDrag";
import type { ElasticBand } from "../physics/forces/ElasticBand";
import { FizzJet } from "../physics/forces/FizzJet";
import { Gravity } from "../physics/forces/Gravity";
import { JellyHop } from "../physics/forces/JellyHop";
import type { Pool } from "../physics/forces/Pool";
import { SteeringAssist } from "../physics/forces/SteeringAssist";

const STANDARD_MASS = 69; // kg, the donut without mods
const STUCK_TIME = 1.6; // s without getting further = the run is over
/**
 * The street runs a bit faster than real life. At normal speed a donut this big
 * looks slow on a small screen.
 */
const PLAY_SPEED = 1.35;
const METRES_PER_COIN = 7;
const COINS_PER_SMASH = 3;

export type RunPhase = "held" | "rolling" | "over";

export interface RunListener {
  onCoin(coin: Coin): void;
  onSmash(prop: Prop, coins: number): void;
  onImpact(speed: number, contact: Contact): void;
  onSplash(): void;
}

/** One launch: from the pulled-back band until the donut stops. */
export class Run {
  readonly donut: DonutBody;
  readonly world: PhysicsWorld;
  readonly slingshot: Slingshot;
  readonly steering: SteeringAssist;
  readonly fizz: FizzJet;
  readonly hop: JellyHop;
  readonly band: ElasticBand;
  listener: RunListener | null = null;

  private readonly pool: Pool;
  private readonly smashed = new Set<Prop>();
  private readonly previousPosition = new Vector3();
  private readonly previousOrientation = new Quaternion();
  private phaseNow: RunPhase = "held";
  private leftover = 0;
  private furthest = 0;
  private stuckFor = 0;
  private coinsFound = 0;
  private topSpeedSeen = 0;
  private splashed = false;

  constructor(
    readonly level: Level,
    readonly spec: DonutSpec,
  ) {
    this.donut = new DonutBody(spec.shape, spec.mass);
    this.slingshot = new Slingshot(level, spec.shape);
    this.band = this.slingshot.hookBand(spec.bandStiffness);
    this.steering = new SteeringAssist(spec.steering);
    this.fizz = new FizzJet(spec.fizzCharges, spec.fizzThrust * STANDARD_MASS);
    this.hop = new JellyHop(spec.hopSpeed);
    this.pool = level.cup.pour();
    const drag = new AirDrag(spec.dragCoefficient);
    const forces = [new Gravity(), drag, this.band, this.fizz, this.hop, this.steering, this.pool];
    this.world = new PhysicsWorld(this.donut, spec, level.ground, forces, level, StreetSection.WALL);
    this.world.listener = { onImpact: (speed, contact) => this.listener?.onImpact(speed, contact) };
    this.hold(0, 0);
  }

  get phase(): RunPhase {
    return this.phaseNow;
  }

  /** Metres from the slingshot, never going back. */
  get distance(): number {
    return Math.min(this.furthest, this.level.plan.length);
  }

  get progress(): number {
    return this.distance / this.level.plan.length;
  }

  get reachedCup(): boolean {
    return this.splashed;
  }

  get pickedCoins(): number {
    return this.coinsFound;
  }

  get distanceCoins(): number {
    return Math.floor(this.distance / METRES_PER_COIN);
  }

  /** Highest speed so far, as seen on the screen, m/s. */
  get topSpeed(): number {
    return this.topSpeedSeen * PLAY_SPEED;
  }

  /** Speed as seen on the screen, m/s. */
  get speed(): number {
    return this.donut.speed * PLAY_SPEED;
  }

  /** Holds the donut in the band. `pull` 0..1, `aim` -1..1. */
  hold(pull: number, aim: number): void {
    if (this.phaseNow !== "held") return;
    this.donut.reset(this.slingshot.holdPosition(pull, aim, this.previousPosition));
    this.previousOrientation.copy(this.donut.orientation);
  }

  release(): void {
    if (this.phaseNow === "held") this.phaseNow = "rolling";
  }

  /** Moves the run forward. Real time goes in, equal small steps come out. */
  advance(seconds: number): void {
    if (this.phaseNow === "held") return;
    this.leftover += Math.min(seconds, 0.1) * PLAY_SPEED;
    while (this.leftover >= PhysicsWorld.STEP) {
      this.leftover -= PhysicsWorld.STEP;
      this.step(PhysicsWorld.STEP);
    }
  }

  /** Smooth position between two physics steps, for drawing. */
  readPose(position: Vector3, orientation: Quaternion): void {
    const t = this.phaseNow === "held" ? 1 : this.leftover / PhysicsWorld.STEP;
    position.lerpVectors(this.previousPosition, this.donut.position, t);
    orientation.slerpQuaternions(this.previousOrientation, this.donut.orientation, t);
  }

  /** Velocity as seen on the screen, for the camera and the effects. */
  readVelocity(out: Vector3): Vector3 {
    return out.copy(this.donut.velocity).multiplyScalar(PLAY_SPEED);
  }

  private step(dt: number): void {
    this.previousPosition.copy(this.donut.position);
    this.previousOrientation.copy(this.donut.orientation);
    this.world.step(dt);
    this.updateProps(dt);
    for (const coin of this.level.coins.collect(this.donut.position)) {
      this.coinsFound++;
      this.listener?.onCoin(coin);
    }
    this.topSpeedSeen = Math.max(this.topSpeedSeen, this.donut.speed);
    if (this.pool.isTouched && !this.splashed) {
      this.splashed = true;
      this.listener?.onSplash();
    }
    this.checkEnd(dt);
  }

  private updateProps(dt: number): void {
    for (const prop of this.level.props) {
      prop.update(dt, this.level.ground);
      if (!prop.isKnocked || this.smashed.has(prop)) continue;
      this.smashed.add(prop);
      this.coinsFound += COINS_PER_SMASH;
      this.listener?.onSmash(prop, COINS_PER_SMASH);
    }
  }

  private checkEnd(dt: number): void {
    const reached = -this.donut.position.z;
    if (reached > this.furthest + 0.02) {
      this.furthest = reached;
      this.stuckFor = 0;
    } else if (!this.band.isHooked || this.donut.speed < 0.5) {
      this.stuckFor += dt;
    }
    if (this.stuckFor > STUCK_TIME) this.phaseNow = "over";
  }
}
