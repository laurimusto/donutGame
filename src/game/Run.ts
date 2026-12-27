import { Quaternion, Vector3 } from "three";
import type { Bridge, BridgeGap } from "../level/Bridge";
import type { Coin } from "../level/CoinField";
import type { Crumb } from "../level/CrumbField";
import type { IcingLane } from "../level/IcingLane";
import type { Level } from "../level/Level";
import type { LuckyGate, LuckyLane } from "../level/LuckyGate";
import type { Obstacle } from "../level/Obstacle";
import type { Bubble } from "../level/PowerUpField";
import type { Prop } from "../level/Prop";
import { Slingshot } from "../level/Slingshot";
import { Tunnel } from "../level/Tunnel";
import { StreetSection } from "../level/StreetSection";
import type { DonutSpec } from "../mods/DonutSpec";
import type { Contact } from "../physics/Contact";
import { DonutBody } from "../physics/DonutBody";
import { PhysicsWorld } from "../physics/PhysicsWorld";
import { Surface } from "../physics/Surface";
import { AirDrag } from "../physics/forces/AirDrag";
import { CrustBounce } from "../physics/forces/CrustBounce";
import type { ElasticBand } from "../physics/forces/ElasticBand";
import { FizzJet } from "../physics/forces/FizzJet";
import { Glide } from "../physics/forces/Glide";
import { Gravity, GRAVITY } from "../physics/forces/Gravity";
import { JellyHop } from "../physics/forces/JellyHop";
import { Jet } from "../physics/forces/Jet";
import type { Pool } from "../physics/forces/Pool";
import { SteeringAssist } from "../physics/forces/SteeringAssist";
import { SugarRush } from "../physics/forces/SugarRush";
import { HelpingHand } from "../physics/forces/HelpingHand";
import { Wind } from "../physics/forces/Wind";
import { Yeast } from "../physics/forces/Yeast";
import type { SugarPad } from "../level/SugarPad";
import { POWER_UPS } from "./powerups/catalogue";
import type { PowerUp } from "./powerups/PowerUp";
import { PowerRack } from "./powerups/PowerRack";
import type { RunTape } from "./ghosts/RunTape";
import { TapeRecorder } from "./ghosts/TapeRecorder";
import { HouseRules } from "./HouseRules";
import { Oven } from "./Oven";
import { StartStyle } from "./StartStyle";
import { TimeBook } from "./TimeBook";
import { ScoreSheet, type Feat } from "./ScoreSheet";
import { StuntJudge, type Stunt } from "./StuntJudge";

/** The jump button lights up this long before a hole at most, s. */
const JUMP_NOTICE = 0.6;
const STANDARD_MASS = 69; // kg, the donut without upgrades
const CRASH_SPEED = 5; // m/s
/** From this hit on, a donut without shield or crust goes to pieces. */
const SHRED_SPEED = 15; // m/s
/** A run that stops this soon after a crash was ended by it. Seconds. */
const CRASH_MEMORY = 4;
const STUCK_TIME = 1.6; // s without getting further = the run is over
/** Less than this in all that time does not count: the donut only creeps. Metres. */
const CREEP = 0.5;
/** Past the door there is only one way left: down into the coffee. From a high flight that takes a while. */
const DROP_TIME = 12; // s
/**
 * The street runs a bit faster than real life. At normal speed a donut this big
 * looks slow on a small screen.
 */
const PLAY_SPEED = 1.35;
/** From here on a donut is falling over. Share of its axis that points up. */
const LYING = 0.6;
const METRES_PER_COIN = 7;
const COINS_PER_SMASH = 3;
/** For each metre of the hole. */
const COINS_PER_LEAP = 2.3;
const COINS_IN_CHEST = 60;
const BUBBLE_REACH = 1.55; // m, a bit more than bubble and donut together
/** Outer radius of a donut that is not extra big, m. */
const STANDARD_RADIUS = 0.55;
/** From this size on, parked cars do not stop the donut any more. */
const CRUSHING_SIZE = 1.35;
/** m/s. Feats do not make a donut faster than this. */
const FASTEST_KICK = 52;
/** Smooth things that the donut slides along. Touching them is not a crash. */
const SMOOTH: readonly Surface[] = [Surface.Porcelain, Surface.Flour];

export type RunPhase = "held" | "rolling" | "over";

/** What the rest of the game can react to. `points` already count the combo. */
export interface RunListener {
  onCoin(coin: Coin, points: number): void;
  onSmash(prop: Prop, points: number): void;
  /** A chest, hidden under a bridge. */
  onTreasure(chest: Prop, coins: number): void;
  onPad(pad: SugarPad, points: number): void;
  onPowerUp(powerUp: PowerUp, points: number, bubble: Bubble): void;
  /** A golden crumb that the player did not have yet. */
  onCrumb(crumb: Crumb): void;
  /** A giant donut rolled over something that was parked. */
  onCrush(obstacle: Obstacle, points: number): void;
  onStunt(stunt: Stunt, points: number): void;
  /** The donut has reached the end of a bridge. */
  onBridge(bridge: Bridge, points: number, coins: number): void;
  /** The donut flew over a hole in a bridge. */
  onLeap(points: number, coins: number): void;
  /** The donut went through a lucky door, and now it sees what it has got. */
  onLuck(gate: LuckyGate, lane: LuckyLane): void;
  onImpact(speed: number, contact: Contact): void;
  /** The crust, or a shield, bounced over something solid. */
  onSave(savesLeft: number, byShield: boolean): void;
  /** The donut goes to pieces. `velocity`: how the pieces fly on. */
  onShred(velocity: Vector3): void;
  onSplash(points: number): void;
}

/** Counted during the run, for missions and the result. */
export interface RunTally {
  coins: number;
  smashes: number;
  pads: number;
  powerUps: number;
  close: number;
  over: number;
  crushed: number;
  hops: number;
  saves: number;
  /** Bridges that it rolled over to the end. */
  bridges: number;
  /** Bridges that it fell off. */
  falls: number;
  /** So many of these falls went through a hole in the floor. */
  holes: number;
  /** Lucky doors. */
  doors: number;
  /** Longest flight, seconds on the screen. */
  longestFlight: number;
  /** Hits against something solid. */
  crashes: number;
  /** The hottest it got in lava, 0..1. */
  heat: number;
}

/** One launch: from the pulled-back band until the donut stops. */
export class Run {
  readonly donut: DonutBody;
  readonly slingshot: Slingshot;
  readonly steering: SteeringAssist;
  readonly fizz: FizzJet;
  /** Burns after an espresso. */
  readonly turbo: Jet;
  readonly yeast = new Yeast();
  readonly hop: JellyHop;
  readonly crust: CrustBounce;
  readonly band: ElasticBand;
  readonly tally: RunTally = { coins: 0, smashes: 0, pads: 0, powerUps: 0, close: 0, over: 0, crushed: 0, hops: 0, saves: 0, bridges: 0, falls: 0, holes: 0, doors: 0, longestFlight: 0, crashes: 0, heat: 0 };
  readonly sheet: ScoreSheet;
  readonly powers: PowerRack;
  /** Null where the air is calm. */
  wind: Wind | null = null;
  readonly oven = new Oven();
  /** How the band was pulled. */
  private style = new StartStyle(0);
  /** Seconds to a quarter, half and three quarters of the street, as far as the donut got. */
  readonly splits: number[] = [];
  /** Golden crumbs that were found on the way. */
  readonly crumbs: Crumb[] = [];
  /** How big it was baked. 1 = standard. */
  readonly bakedSize: number;
  /** Coins closer than this come to the donut, while the honey magnet works. Metres. */
  magnetReach = 0;
  listener: RunListener | null = null;

  /** Upward speed of a jump on this street, m/s. */
  private readonly jumpSpeed: number;
  /** Everything that belongs to the street of now. A tunnel changes it. */
  private levelNow!: Level;
  private worldNow!: PhysicsWorld;
  private pool!: Pool;
  private sugar!: SugarRush<SugarPad>;
  private icing!: SugarRush<IcingLane>;
  private judge!: StuntJudge;
  /** Metres on the streets before this one. */
  private passed = 0;
  private isWaiting = false;
  private readonly recorder = new TapeRecorder(this);
  private readonly usedPads = new Set<SugarPad>();
  private readonly smashed = new Set<Prop>();
  private readonly spinNow = new Vector3();
  private readonly previousPosition = new Vector3();
  private readonly previousOrientation = new Quaternion();
  private phaseNow: RunPhase = "held";
  private bridgeNow: Bridge | null = null;
  /** The hole that it flies over. */
  private holeNow: BridgeGap | null = null;
  /** Coins that bridges paid. */
  private bridgeCoins = 0;
  private crashedSpeed = 0;
  /** How hard the worst hit of this moment was, m/s. */
  private hitForce = 0;
  private shredded = false;
  private speedBefore = 0;
  private leftover = 0;
  private furthest = 0;
  /** Where the donut was when it last really got on. */
  private mark = 0;
  private stuckFor = 0;
  private topSpeedSeen = 0;
  private clock = 0;
  private lastCrash = -Infinity;
  private crashed = false;
  private splashed = false;

  constructor(
    level: Level,
    readonly spec: DonutSpec,
    readonly rules = new HouseRules(),
  ) {
    this.sheet = new ScoreSheet(rules.comboTime);
    this.powers = new PowerRack(this, rules.powerTime);
    this.turbo = new Jet(rules.espressoPush);
    this.donut = new DonutBody(spec.shape, spec.mass);
    this.bakedSize = spec.shape.outerRadius / STANDARD_RADIUS;
    this.slingshot = new Slingshot(level, spec.shape, spec.pull, spec.runway);
    this.band = this.slingshot.hookBand((spec.bandStiffness * spec.mass) / STANDARD_MASS);
    this.steering = new SteeringAssist(spec.steering);
    this.fizz = new FizzJet(spec.fizzCharges, spec.fizzThrust);
    const { gravity, lift = 1, spareCrashes = 0 } = level.plan;
    this.jumpSpeed = spec.hopSpeed * lift;
    this.hop = new JellyHop(this.jumpSpeed);
    this.crust = new CrustBounce(spec.crustSaves + spareCrashes, spec.crustKeeps, gravity);
    this.takeStreet(level);
    this.hold(0, 0);
  }

  /** Puts the ground, and everything that pushes from it, under the donut. */
  private takeStreet(level: Level): void {
    const { spec, rules } = this;
    const { gravity, air = 1, wind } = level.plan;
    this.levelNow = level;
    this.wind = wind ? new Wind(wind) : null;
    this.pool = level.cup.pour(gravity);
    const isAbove = () => this.bridgeNow !== null;
    this.sugar = new SugarRush(level.pads, rules.padPush, isAbove);
    this.icing = new SugarRush(level.lanes, rules.icingPush, isAbove);
    const runway = this.passed > 0 ? [] : [new SugarRush([this.slingshot], rules.padPush)];
    const pushes = [this.band, ...runway, this.sugar, this.icing, this.turbo, this.fizz];
    const forces = [new Gravity(gravity), new AirDrag(spec.dragCoefficient * air), ...(this.wind ? [this.wind] : []), new HelpingHand(rules.helpBelow), ...pushes, this.hop, this.yeast, this.crust, this.steering, new Glide(this.steering), this.pool];
    const old = this.worldNow as PhysicsWorld | undefined;
    this.worldNow = new PhysicsWorld(this.donut, spec, level.ground, forces, level, StreetSection.WALL);
    if (old) this.worldNow.goOnFrom(old);
    this.judge = new StuntJudge(level, this.donut, this.world.footing);
    this.world.listener = { onImpact: (speed, contact) => this.reportImpact(speed, contact) };
  }

  get level(): Level {
    return this.levelNow;
  }

  get world(): PhysicsWorld {
    return this.worldNow;
  }

  /** The donut is in the tunnel at the end of its street, and waits for the next one. */
  get isInTunnel(): boolean {
    return this.isWaiting;
  }

  /** Comes out of the tunnel on another street, as fast as it went in. Only for streets with the same gravity. */
  goOn(level: Level): void {
    const { donut } = this;
    const entry = Tunnel.WAY_OUT;
    this.passed = this.distance - entry;
    this.takeStreet(level);
    const side = Math.max(-2, Math.min(2, donut.position.x));
    const velocity = donut.velocity.clone().setX(0);
    const pace = Math.hypot(velocity.y, velocity.z);
    velocity.set(0, level.hills.slopeAt(entry), -1).setLength(pace);
    donut.reset(level.placeAt(side, entry).add(this.lifted.set(0, donut.shape.outerRadius, 0)));
    donut.setMotion(velocity, this.rolling.set(-pace / donut.shape.outerRadius, 0, 0));
    this.previousPosition.copy(donut.position);
    this.previousOrientation.copy(donut.orientation);
    this.bridgeNow = this.holeNow = null;
    this.furthest = this.mark = entry;
    this.stuckFor = this.leftover = 0;
    this.isWaiting = false;
  }

  get phase(): RunPhase {
    return this.phaseNow;
  }

  /** Metres from the slingshot, never going back. */
  get distance(): number {
    return this.passed + this.here;
  }

  /** Metres from the start of this street, never going back. */
  get here(): number {
    return Math.min(this.furthest, this.level.plan.length);
  }

  get progress(): number {
    return this.here / this.level.plan.length;
  }

  get reachedCup(): boolean {
    return this.splashed;
  }

  get score(): number {
    return Math.floor(this.distance) + this.sheet.featPoints;
  }

  /** Seconds since the launch, as seen on the screen. */
  get seconds(): number {
    return this.clock / PLAY_SPEED;
  }

  /** The way of this run, up to now. */
  get tape(): RunTape {
    return this.recorder.tape;
  }

  /** The time that belongs to the pose from `readPose`. */
  get poseSeconds(): number {
    return this.phaseNow === "held" ? 0 : Math.max(0, this.clock - PhysicsWorld.STEP + (this.splashed ? 0 : this.leftover)) / PLAY_SPEED;
  }

  get endedByCrash(): boolean {
    return this.crashed;
  }

  get pickedCoins(): number {
    return Math.round((this.tally.coins + this.tally.smashes * COINS_PER_SMASH + this.bridgeCoins) * this.coinWorth);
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

  private readonly upright = new Vector3();
  private readonly lifted = new Vector3();
  private readonly rolling = new Vector3();

  /** The bridge that carries the donut right now. Null on the street. */
  get bridge(): Bridge | null {
    return this.bridgeNow;
  }

  /** The donut touches a stripe of icing, and the icing pushes. */
  get isOnIcing(): boolean {
    return this.icing.active !== null;
  }

  /** Metres down per metre forward, right where the donut is. */
  get steepness(): number {
    return -this.level.hills.slopeAt(-this.donut.position.z);
  }

  /** Holds the donut in the band. `pull` 0..1, `aim` -1..1. */
  hold(pull: number, aim: number): void {
    if (this.phaseNow !== "held") return;
    this.style = new StartStyle(pull);
    this.donut.reset(this.slingshot.holdPosition(pull, aim, this.previousPosition));
    this.previousOrientation.copy(this.donut.orientation);
  }

  release(): void {
    if (this.phaseNow !== "held") return;
    this.phaseNow = "rolling";
    this.steering.sharpen(this.style.steering);
    this.world.easeRolling(this.style.softness);
    this.hop.shortenRest(this.style.rest);
    this.sheet.worth = this.style.pointWorth;
    for (const kind of this.rules.headStart) this.powers.take(POWER_UPS[kind]);
  }

  /** How much a coin is worth here, with this start. */
  private get coinWorth(): number {
    return (this.level.plan.coinWorth ?? 1) * this.style.coinWorth * this.spec.coinWorth;
  }

  /** The player wants to jump. False when the donut is not ready yet. */
  jump(): boolean {
    if (this.hop.charge < 1) return false;
    this.hop.request();
    this.tally.hops++;
    return true;
  }

  /** How far the next hole in this floor is, m. Infinity when there is none. */
  get holeAhead(): number {
    const s = -this.donut.position.z;
    return Math.min(...(this.bridgeNow?.plan.gaps ?? []).map(({ at }) => at - s).filter((ahead) => ahead > 0), Infinity);
  }

  /** A jump right now would clear the next hole. */
  get canClearHole(): boolean {
    const { holeAhead } = this;
    if (holeAhead === Infinity) return false;
    const width = this.bridgeNow!.plan.gaps[0]!.length;
    const { speed } = this.donut;
    const reach = (speed * 2 * this.jumpSpeed * 0.9) / (this.level.plan.gravity ?? GRAVITY);
    return holeAhead < Math.max(1.2, Math.min(speed * JUMP_NOTICE, reach - width));
  }

  /** Moves the run forward. Real time goes in, equal small steps come out. */
  advance(seconds: number): void {
    if (this.phaseNow === "held" || this.isWaiting) return;
    this.leftover += Math.min(seconds, 0.1) * PLAY_SPEED;
    while (this.leftover >= PhysicsWorld.STEP && !this.isWaiting) {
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

  /** How big the donut is, with everything that made it grow. 1 = standard. */
  get size(): number {
    return this.donut.size * this.bakedSize;
  }

  /** Velocity as seen on the screen, for the camera and the effects. */
  readVelocity(out: Vector3): Vector3 {
    return out.copy(this.donut.velocity).multiplyScalar(PLAY_SPEED);
  }

  private step(dt: number): void {
    this.previousPosition.copy(this.donut.position);
    this.previousOrientation.copy(this.donut.orientation);
    this.speedBefore = this.donut.speed;
    this.level.drive(dt, -this.donut.position.z);
    if (this.shredded) return;
    if (this.rules.staysUp) this.keepUp();
    this.world.step(dt);
    this.takeSpecialRoads();
    this.oven.pass(dt, this.world.footing.surface === Surface.Lava && this.world.footing.grounded && !this.crust.isShielded);
    this.tally.heat = Math.max(this.tally.heat, this.oven.heat);
    if (this.crashedSpeed > 0) this.useCrust();
    if (!this.splashed) {
      this.clock += dt;
      this.recorder.watch();
    }
    this.sheet.pass(dt / PLAY_SPEED);
    this.powers.pass(dt);
    if (this.size > CRUSHING_SIZE) this.crushNear();
    this.updateProps(dt);
    this.countFeats();
    this.topSpeedSeen = Math.max(this.topSpeedSeen, this.donut.speed);
    this.checkEnd(dt);
    if (this.pool.isTouched && !this.splashed) this.splash();
  }

  /** For lessons: puts the donut back on its edge, and jumps when the player forgets to. */
  private keepUp(): void {
    const { donut } = this;
    if (this.holeAhead < 1 + donut.speed * 0.06) this.jump();
    if (Math.abs(donut.axis.y) < LYING) return;
    this.upright.copy(donut.velocity).setY(0).setZ(Math.min(donut.velocity.z, -this.rules.helpBelow));
    donut.reset(this.lifted.copy(donut.position).setY(donut.position.y + 0.25));
    donut.setMotion(this.upright, this.rolling.set(this.upright.z / donut.shape.outerRadius, 0, 0));
  }

  private countFeats(): void {
    if (this.splashed) return;
    const { size } = this;
    const { position } = this.donut;
    for (const bubble of this.level.powerUps.collect(position, BUBBLE_REACH * size)) {
      this.tally.powerUps++;
      const powerUp = POWER_UPS[bubble.kind];
      const points = this.award("power");
      this.powers.take(powerUp);
      this.listener?.onPowerUp(powerUp, points, bubble);
    }
    for (const coin of this.level.coins.collect(position, Math.max(this.spec.coinReach * size, this.magnetReach))) {
      this.tally.coins++;
      const points = this.award("coin", this.rules.coinWorth * this.spec.coinWorth * (this.level.plan.coinWorth ?? 1));
      this.listener?.onCoin(coin, points);
    }
    for (const crumb of this.level.crumbs.collect(position, Math.max(BUBBLE_REACH * size, this.magnetReach))) {
      this.crumbs.push(crumb);
      this.listener?.onCrumb(crumb);
    }
    const pad = this.sugar.active;
    if (pad && !this.usedPads.has(pad)) {
      this.usedPads.add(pad);
      this.tally.pads++;
      const points = this.award("pad");
      this.listener?.onPad(pad, points);
    }
    for (const stunt of this.judge.watch(this.bridgeNow !== null)) {
      if (stunt.feat === "air") {
        this.tally.longestFlight = Math.max(this.tally.longestFlight, (stunt.amount * 0.5) / PLAY_SPEED);
      } else {
        this.tally[stunt.feat]++;
      }
      const points = this.award(stunt.feat, stunt.amount);
      this.listener?.onStunt(stunt, points);
    }
  }

  /** Notices bridges and lucky doors. */
  private takeSpecialRoads(): void {
    const { level, donut } = this;
    const { x, z } = donut.position;
    const s = -z;
    const before = this.bridgeNow;
    this.bridgeNow = level.bridgeUnder(x, s, donut.lowest);
    if (before && !this.bridgeNow && s < before.to) {
      this.tally.falls++;
      if (before.isOverHole(x, s)) this.tally.holes++;
    }
    if (before && !this.bridgeNow && s >= before.to) {
      this.tally.bridges++;
      const points = this.award("bridge", before.worth);
      this.listener?.onBridge(before, points, this.payForBridge(before.reward));
    }
    const hole = this.bridgeNow?.holeAt(s) ?? null;
    if (this.holeNow && !hole && before && (this.bridgeNow || s >= before.to)) {
      const points = this.award("leap");
      this.listener?.onLeap(points, this.payForBridge(Math.round(this.holeNow.length * COINS_PER_LEAP)));
    }
    this.holeNow = hole;
    for (const gate of level.gates) {
      if (!gate.isReached(s)) continue;
      this.tally.doors++;
      const lane = gate.open(x);
      this.listener?.onLuck(gate, lane);
    }
  }

  /** Returns how many coins the player really gets. */
  private payForBridge(coins: number): number {
    this.bridgeCoins += coins;
    return Math.round(coins * this.coinWorth);
  }

  /** Points for a feat, and the push that some recipes give with it. */
  private award(feat: Feat, amount = 1): number {
    const kick = this.rules.kickOf(feat);
    const { donut } = this;
    if (kick > 0 && donut.speed > 1) {
      const faster = Math.max(1, Math.min(FASTEST_KICK, donut.speed + kick) / donut.speed);
      this.spinNow.copy(donut.angularVelocity).multiplyScalar(faster);
      donut.setMotion(donut.velocity.multiplyScalar(faster), this.spinNow);
    }
    return this.sheet.award(feat, amount);
  }

  private splash(): void {
    this.splashed = true;
    const points = this.sheet.reachCup(this.distance, this.seconds);
    this.listener?.onSplash(points);
  }

  private reportImpact(speed: number, contact: Contact): void {
    if (!contact.isGround && !contact.target && !SMOOTH.includes(contact.surface)) {
      this.judge.spoil();
      if (speed > CRASH_SPEED && contact.normal.y < 0.7) {
        this.crashedSpeed = this.speedBefore;
        this.hitForce = Math.max(this.hitForce, speed);
      }
    }
    this.listener?.onImpact(speed, contact);
  }

  /** After a crash into something solid. A wall beside the street does not count. */
  private useCrust(): void {
    const speed = this.crashedSpeed;
    const force = this.hitForce;
    this.crashedSpeed = this.hitForce = 0;
    this.lastCrash = this.clock;
    this.tally.crashes++;
    const s = -this.donut.position.z;
    const { x } = this.donut.position;
    const hit = this.level.obstacles.find(
      (one) => Math.abs(one.at - s) < one.halfDepth + 1 && Math.abs(one.x - x) < one.halfSpan + 1,
    );
    const { isShielded } = this.crust;
    if (!hit || !this.crust.catch(this.donut, speed, hit.foot.y + hit.half.y * 2)) {
      if (force >= SHRED_SPEED && !isShielded && !this.rules.staysUp && !this.splashed) this.shred();
      return;
    }
    hit.collider.enabled = false;
    this.lastCrash = -Infinity;
    this.tally.saves++;
    this.listener?.onSave(this.crust.saves, isShielded);
  }

  /** Nothing is left that could roll. The run ends here. */
  private shred(): void {
    this.shredded = true;
    this.phaseNow = "over";
    this.crashed = true;
    this.listener?.onShred(this.readVelocity(new Vector3()));
    this.donut.setMotion(this.spinNow.set(0, 0, 0), this.spinNow);
  }

  /** The donut is in pieces. */
  get isShredded(): boolean {
    return this.shredded;
  }

  /** Flattens everything the donut is about to touch. */
  private crushNear(): void {
    const { position, shape } = this.donut;
    const s = -position.z;
    for (const obstacle of this.level.obstacles) {
      const { at, x, halfDepth, halfSpan, collider } = obstacle;
      if (!collider.enabled || Math.abs(at - s) > halfDepth + shape.outerRadius + 0.5) continue;
      if (Math.abs(x - position.x) > halfSpan + shape.tubeRadius + 0.15) continue;
      if (position.y - shape.outerRadius > collider.centre.y + obstacle.half.y) continue; // flies over it
      collider.enabled = false;
      this.tally.crushed++;
      const points = this.award("crush");
      this.listener?.onCrush(obstacle, points);
    }
  }

  private updateProps(dt: number): void {
    for (const prop of this.level.props) {
      prop.update(dt, this.level.ground, this.level.plan.gravity);
      if (!prop.isKnocked || this.smashed.has(prop)) continue;
      this.smashed.add(prop);
      this.tally.smashes++;
      const points = this.award("smash");
      this.listener?.onSmash(prop, points);
      if (prop.kind === "chest") this.listener?.onTreasure(prop, this.payForBridge(COINS_IN_CHEST));
    }
  }

  private checkEnd(dt: number): void {
    const reached = -this.donut.position.z;
    this.furthest = Math.max(this.furthest, reached);
    this.isWaiting = this.level.plan.leadsOn === true && reached > this.level.plan.length - Tunnel.WAY_IN && this.phaseNow === "rolling";
    if (this.progress >= (TimeBook.GATES[this.splits.length] ?? Infinity)) this.splits.push(this.seconds);
    if (this.furthest > this.mark + CREEP) {
      this.mark = this.furthest;
      this.stuckFor = 0;
    } else if (!this.band.isHooked || this.donut.speed < 0.5) {
      this.stuckFor += dt;
    }
    const patience = reached > this.level.plan.length && !this.splashed ? DROP_TIME : STUCK_TIME;
    if ((this.stuckFor <= patience && !this.oven.isBurnt) || this.phaseNow === "over") return;
    this.phaseNow = "over";
    this.crashed = !this.oven.isBurnt && this.clock - this.lastCrash < CRASH_MEMORY;
  }
}
