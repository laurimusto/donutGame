import { Color, Group, MathUtils, Vector3, type Object3D, type PerspectiveCamera } from "three";
import type { Run, RunListener } from "../game/Run";
import type { Bridge } from "../level/Bridge";
import type { Coin } from "../level/CoinField";
import type { Crumb } from "../level/CrumbField";
import type { LuckyGate, LuckyLane } from "../level/LuckyGate";
import type { Obstacle } from "../level/Obstacle";
import type { Bubble } from "../level/PowerUpField";
import type { Prop } from "../level/Prop";
import { POWER_UP_TINTS } from "../looks/powerUpTints";
import type { Contact } from "../physics/Contact";
import { Surface } from "../physics/Surface";
import { Aura } from "./Aura";
import type { CameraRig } from "./CameraRig";
import { BURSTS, Particles, popIn, type Burst } from "./Particles";
import { Shockwave } from "./Shockwave";
import { SpeedLines } from "./SpeedLines";
import type { Squash } from "./Squash";
import type { StreetSet } from "./StreetSet";

/** Something that pushes the donut, as the player sees it. */
interface Rush {
  strength: number;
  tint: Color;
  burst: Burst;
  /** Bursts per second. */
  rate: number;
}

const PINK: Rush = { strength: 0.75, tint: new Color("#ff8fc0"), burst: BURSTS.icing, rate: 44 };
const COFFEE: Rush = { strength: 1, tint: new Color("#ffb469"), burst: BURSTS.steam, rate: 58 };
const SODA: Rush = { strength: 0.9, tint: new Color("#d9f3ff"), burst: BURSTS.foam, rate: 62 };
const LOOSE = new Map<Surface, Burst>([
  [Surface.Snow, BURSTS.snow],
  [Surface.Gravel, BURSTS.dust],
  [Surface.Sand, BURSTS.sand],
  [Surface.MoonDust, BURSTS.ash],
  [Surface.Wet, BURSTS.spray],
  [Surface.Ice, BURSTS.snow],
  [Surface.Lava, BURSTS.steam],
  [Surface.Syrup, BURSTS.syrup],
]);

/** From this speed on, a hit looks as if something huge came down. Small jumps stay below it. m/s */
export const HEAVY = 8.8;
const HEAVIEST = 14;
const PAUSE = 0.35; // s between two of them
const PUFFS = 10;

/** Splashes, sparks, shakes and glow: everything that reacts to a run. */
export class RunEffects implements RunListener {
  readonly group = new Group();
  private readonly crumbs = Particles.crumbs();
  private readonly drops = Particles.drops();
  private readonly shockwave = new Shockwave();
  private lastHeavy = -PAUSE;
  private readonly speedLines = new SpeedLines();
  private readonly shield = new Aura(0.8, POWER_UP_TINTS.shield, 0.015);
  private readonly glow = new Aura(0.74, "#ffffff", 0.02);
  private readonly spot = new Vector3();
  private readonly drift = new Vector3();
  private readonly velocity = new Vector3();
  private rushNow = 0;
  private lastRush: Rush = PINK;
  private time = 0;
  private run!: Run;
  street!: StreetSet;

  constructor(
    private readonly camera: CameraRig,
    private readonly squash: Squash,
  ) {
    const parts: Object3D[] = [this.crumbs.mesh, this.drops.mesh, this.speedLines.mesh, this.shield, this.glow, this.shockwave.group];
    this.group.add(...parts);
  }

  /** How strongly something pushes the donut right now, 0..1. */
  get rush(): number {
    return this.rushNow;
  }

  follow(run: Run): void {
    this.run = run;
    this.rushNow = 0;
  }

  /** Sprinkles jump off the donut. */
  celebrate(donut: Vector3): void {
    this.squash.hit(0.8);
    this.crumbs.burst(BURSTS.sprinkles, donut, this.drift.set(0, 2.4, 0), 1.6);
  }

  /** The band lets go: the harder the pull, the bigger the kick. */
  launch(pull: number): void {
    this.camera.kick(6 + pull * 12);
    this.camera.shake(0.25 + pull * 0.45);
  }

  onCoin(coin: Coin): void {
    this.street.popCoin(coin);
  }

  onSmash({ position }: Prop): void {
    this.crumbs.burst(BURSTS.crumbs, position, this.behind(0.5));
    this.camera.shake(0.32);
  }

  onTreasure({ position }: Prop): void {
    for (const up of [0.6, 1]) this.crumbs.burst(popIn("#ffcf3a"), position, this.behind(up), 2.6);
    this.squash.hit(0.8);
    this.camera.kick(10);
  }

  onPad(): void {
    this.crumbs.burst(BURSTS.caramel, this.run.donut.position, this.behind(0.7), 1.6);
    this.camera.kick(12);
  }

  onPowerUp(_powerUp: unknown, _points: number, { kind, position }: Bubble): void {
    this.crumbs.burst(popIn(POWER_UP_TINTS[kind]), position, this.behind(0.75));
    this.squash.hit(0.7);
    this.camera.kick(8);
  }

  onCrumb({ position }: Crumb): void {
    this.crumbs.burst(popIn("#ffcf3a"), position, this.behind(0.8), 2.2);
    this.squash.hit(0.7);
    this.camera.kick(6);
  }

  onCrush(obstacle: Obstacle): void {
    this.street.crush(obstacle);
    this.crumbs.burst(BURSTS.wreck, obstacle.collider.centre, this.behind(0.3));
    this.camera.shake(0.75);
    this.squash.hit(0.6);
  }

  onStunt(): void {}

  onBridge({ plan }: Bridge): void {
    this.camera.kick(plan.hasRails ? 8 : 14);
    this.crumbs.burst(BURSTS.sprinkles, this.run.donut.position, this.behind(0.8), plan.hasRails ? 1.2 : 2.4);
    if (!plan.hasRails) this.crumbs.burst(popIn("#ffcf3a"), this.run.donut.position, this.behind(0.85), 2);
  }

  onLeap(): void {
    this.crumbs.burst(popIn("#ffcf3a"), this.run.donut.position, this.behind(0.85), 1.4);
    this.camera.kick(7);
  }

  onLuck(gate: LuckyGate, lane: LuckyLane): void {
    const { at } = gate.plan;
    this.spot.copy(this.run.level.placeAt(lane.x, at + 1)).y += 3;
    const isGood = lane.fortune.kind !== "syrup" && lane.fortune.kind !== "nothing";
    this.crumbs.burst(isGood ? BURSTS.sprinkles : BURSTS.crumbs, this.spot, this.behind(0.7), isGood ? 2.4 : 1.2);
    if (isGood) this.camera.kick(9);
  }

  onImpact(speed: number, contact: Contact): void {
    const force = MathUtils.clamp((speed - 1.8) / 9, 0, 1);
    if (force <= 0) return;
    if (contact.isGround) this.squash.hit(force);
    this.camera.shake(contact.isGround ? force * 0.5 : 0.25 + force * 0.75);
    if (speed >= HEAVY && this.time - this.lastHeavy > PAUSE) this.crash(speed, contact);
    if (contact.isGround && force < 0.12) return; // a lumpy donut hops all the time
    this.behind(0.35).addScaledVector(contact.normal, 1.2);
    this.crumbs.burst(LOOSE.get(contact.surface) ?? BURSTS.crumbs, contact.point, this.drift, 0.3 + force * 1.2);
  }

  /** A ring of air, cracks in the road, and a circle of dust that is pushed away. */
  private crash(speed: number, { point, normal, surface, isGround }: Contact): void {
    this.lastHeavy = this.time;
    const share = MathUtils.clamp((speed - HEAVY) / (HEAVIEST - HEAVY), 0, 1);
    this.shockwave.strike(point, normal, this.run.readVelocity(this.velocity), share, isGround);
    this.camera.shake(0.75 + 0.25 * share);
    this.squash.hit(1);
    if (!isGround) return;
    const dust = LOOSE.get(surface) ?? BURSTS.dust;
    this.behind(0.8);
    const [x, z] = [this.drift.x, this.drift.z];
    for (let i = 0; i < PUFFS; i++) {
      const turn = (i / PUFFS) * Math.PI * 2;
      this.spot.set(point.x + Math.cos(turn) * 0.7, point.y + 0.15, point.z + Math.sin(turn) * 0.7);
      this.drift.set(x + Math.cos(turn) * (4 + 4 * share), 1.6 + share * 1.4, z + Math.sin(turn) * (4 + 4 * share));
      this.crumbs.burst(dust, this.spot, this.drift, 0.6 + 0.6 * share);
    }
  }

  onSave(_savesLeft: number, byShield: boolean): void {
    this.crumbs.burst(byShield ? BURSTS.glass : BURSTS.crumbs, this.run.donut.position, this.drift.set(0, 3, 0), byShield ? 1.5 : 2.6);
    this.squash.hit(1);
    this.camera.shake(0.9);
  }

  onShred(velocity: Vector3): void {
    const { position } = this.run.donut;
    this.crumbs.burst(BURSTS.sprinkles, position, this.drift.copy(velocity).setY(4), 1.6);
    for (let i = 0; i < 3; i++) this.crumbs.burst(BURSTS.crumbs, position, this.drift.set(0, 2 + i * 1.5, 0), 2.4);
    this.camera.shake(1);
  }

  onSplash(): void {
    const { position } = this.run.donut;
    const force = MathUtils.clamp(this.run.donut.speed / 28, 0.45, 1);
    this.street.splash(position, force);
    for (const up of [4, 7.5, 11]) this.drops.burst(BURSTS.coffee, position, this.drift.set(0, up * force, 0));
    this.crumbs.burst(BURSTS.sprinkles, position, this.drift.set(0, 8 * force, 0), 2);
    this.camera.shake(1);
  }

  update(dt: number, donut: Vector3, camera: PerspectiveCamera, groundAt: (position: Vector3) => number): void {
    this.time += dt;
    this.shockwave.update(dt);
    const isRolling = this.run.phase === "rolling";
    const pusher = isRolling ? this.pusher() : null;
    if (pusher) this.lastRush = pusher;
    this.rushNow += ((pusher?.strength ?? 0) - this.rushNow) * Math.min(1, dt * 6);
    if (isRolling) this.spray(dt, pusher);
    this.shine(donut);
    this.crumbs.update(dt, camera.position, groundAt);
    this.drops.update(dt, camera.position, groundAt);
    this.speedLines.update(dt, camera, isRolling ? this.run.speed : 0, this.rushNow, this.lastRush.tint);
  }

  /** What pushes the donut at this moment. The strongest one wins. */
  private pusher(): Rush | null {
    const { turbo, fizz, isOnIcing } = this.run;
    if (turbo.isBurning) return COFFEE;
    if (fizz.isBurning) return SODA;
    return isOnIcing ? PINK : null;
  }

  /** Bubbles around the donut show which power-ups still work. */
  private shine(donut: Vector3): void {
    const { powers, reachedCup, size } = this.run;
    const beat = 0.8 + 0.2 * Math.sin(this.time * 9);
    this.shield.position.copy(donut);
    this.shield.scale.setScalar(size);
    this.shield.strength = powers.has("shield") && !reachedCup ? 0.95 : 0;
    const other = reachedCup ? null : powers.running.find(({ powerUp: { kind } }) => kind === "magnet" || kind === "double");
    this.glow.position.copy(donut);
    this.glow.scale.setScalar(size);
    // Blinks when the time is almost over.
    this.glow.strength = other ? beat * (other.left < 0.25 && Math.sin(this.time * 26) < 0 ? 0.1 : 0.45) : 0;
    if (other) this.glow.tint = POWER_UP_TINTS[other.powerUp.kind];
  }

  /** Icing, steam and foam from what pushes. Sugar, snow and dust from the road. */
  private spray(dt: number, pusher: Rush | null): void {
    const { donut, world } = this.run;
    const { footing } = world;
    if (pusher && Math.random() < dt * pusher.rate) {
      if (pusher === PINK) this.underDonut();
      else this.spot.copy(donut.position).addScaledVector(donut.velocity, -0.6 / Math.max(1, donut.speed));
      this.behind(0.5).y += pusher === PINK ? 1.5 : 0.4;
      this.drops.burst(pusher.burst, this.spot, this.drift, 1 + this.rushNow);
    }
    if (this.run.oven.isSmoking && Math.random() < dt * 34) this.drops.burst(BURSTS.steam, donut.position, this.behind(0.7).setY(2.2));
    const loose = LOOSE.get(footing.surface);
    const sliding = footing.grounded && footing.slipSpeed > 1.2 && donut.speed > 2;
    const amount = sliding ? Math.min(70, footing.slipSpeed * 14) : loose && footing.grounded ? donut.speed * 1.6 : 0;
    if (Math.random() < dt * amount) {
      this.underDonut();
      this.crumbs.burst(loose ?? BURSTS.sugar, this.spot, this.behind(0.55).setY(1.1));
    }
  }

  private underDonut(): void {
    const { donut, world } = this.run;
    this.spot.copy(donut.position).addScaledVector(world.footing.normal, -donut.shape.outerRadius * 0.95);
  }

  /** Pieces fly along with the donut, but `share` as fast. */
  private behind(share: number): Vector3 {
    return this.drift.copy(this.run.readVelocity(this.velocity)).multiplyScalar(share);
  }
}
