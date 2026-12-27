import { Vector3 } from "three";
import type { Collider } from "../physics/Collider";
import type { ColliderSource } from "../physics/PhysicsWorld";
import { Bridge } from "./Bridge";
import { CoinField } from "./CoinField";
import { CrumbField } from "./CrumbField";
import { EclairWall } from "./EclairWall";
import { FinishCup } from "./FinishCup";
import { FinishFunnel } from "./FinishFunnel";
import { drawFortunes } from "./fortunes";
import { HeightProfile } from "./HeightProfile";
import { IcingLane } from "./IcingLane";
import type { LevelPlan } from "./LevelPlan";
import { LuckyGate } from "./LuckyGate";
import { Obstacle } from "./Obstacle";
import { PowerUpField } from "./PowerUpField";
import { Prop } from "./Prop";
import { Ramp } from "./Ramp";
import { StreetGround } from "./StreetGround";
import { StreetSection } from "./StreetSection";
import { SugarPad } from "./SugarPad";
import { Tunnel } from "./Tunnel";
import { SyrupPuddle } from "./SyrupPuddle";
import { seededRandom } from "../seededRandom";

const BLOCK = 20; // m, size of one search block

/** One playable street, built from a plan. */
export class Level implements ColliderSource {
  readonly hills: HeightProfile;
  readonly lanes: readonly IcingLane[];
  readonly ramps: readonly Ramp[];
  /** Caramel, also what may appear behind a lucky gate. */
  readonly pads: readonly SugarPad[];
  /** Syrup, also what may appear behind a lucky gate. */
  readonly syrup: readonly SyrupPuddle[];
  readonly lava: readonly SyrupPuddle[];
  readonly bridges: readonly Bridge[];
  readonly gates: readonly LuckyGate[];
  readonly walls: readonly EclairWall[];
  readonly tunnels: readonly Tunnel[];
  /** Sorted by distance from the slingshot. */
  readonly obstacles: readonly Obstacle[];
  readonly ground: StreetGround;
  readonly props: readonly Prop[];
  readonly coins: CoinField;
  readonly powerUps: PowerUpField;
  readonly crumbs: CrumbField;
  readonly cup: FinishCup;
  readonly funnel: FinishFunnel;

  /** Where the luck comes from. */
  luck: () => number = Math.random;

  private readonly movers: readonly Obstacle[];
  private readonly blocks = new Map<number, Collider[]>();

  constructor(readonly plan: LevelPlan) {
    this.hills = new HeightProfile(plan.hills);
    this.lanes = plan.lanes.map((lane) => new IcingLane(lane));
    this.ramps = plan.ramps.map((ramp) => new Ramp(ramp));
    const streetAt = (s: number) => this.hills.heightAt(s);
    this.bridges = plan.bridges.map((bridge) => new Bridge(bridge, streetAt));
    this.gates = plan.gates.map((gate) => new LuckyGate(gate, (x, s) => this.placeAt(x, s)));
    this.walls = [...plan.walls.map((wall) => new EclairWall(wall, streetAt)), ...this.gates.flatMap(({ walls }) => walls)];
    this.tunnels = (plan.tunnels ?? []).map((tunnel) => new Tunnel(tunnel, streetAt));
    const lucky = this.gates.flatMap(({ lanes }) => lanes);
    this.pads = [...plan.pads.map((pad) => new SugarPad(pad)), ...lucky.flatMap(({ pads }) => pads)];
    this.syrup = [...plan.syrup.map((puddle) => new SyrupPuddle(puddle)), ...lucky.map(({ syrup }) => syrup)];
    this.lava = (plan.lava ?? []).map((puddle) => new SyrupPuddle(puddle));
    this.obstacles = plan.obstacles
      .map((obstacle) => new Obstacle(obstacle, (x, s) => this.placeAt(x, s)))
      .sort((a, b) => a.plan.at - b.plan.at);
    this.movers = this.obstacles.filter(({ motion }) => motion !== null);
    this.cup = new FinishCup(plan.length, this.hills.heightAt(plan.length));
    this.funnel = new FinishFunnel(plan.length, (x, s) => this.placeAt(x, s));
    this.ground = new StreetGround(this.hills, plan.road, plan.paving, this.lanes, this.syrup, this.lava, this.ramps, this.bridges, plan.length, this.cup.floorHeight);
    this.props = plan.props.map(({ kind, at, x, isUp }) => new Prop(kind, this.placeAt(x, at, isUp)));
    const heightAt = (x: number, s: number, isUp?: boolean) => this.placeAt(x, s, isUp).y;
    this.coins = new CoinField(plan.coins, heightAt, lucky.flatMap(({ coins }) => coins));
    this.powerUps = new PowerUpField(plan.powerUps, heightAt, lucky.map(({ gift }) => gift));
    this.crumbs = new CrumbField(plan.crumbs ?? [], (x, s) => this.placeAt(x, s).y);
    this.fillBlocks();
    this.shuffle();
  }

  /** A spot on the street: `x` metres from the middle, `s` metres from the start. `isUp`: on the bridge over it. */
  placeAt(x: number, s: number, isUp = false): Vector3 {
    const bridge = isUp ? this.bridges.find((one) => one.covers(s)) : undefined;
    const height = bridge ? bridge.floorAt(s) : this.hills.heightAt(s) + StreetSection.heightAt(x);
    return new Vector3(x, height, -s);
  }

  /** The bridge that the donut is on, or null when it is down on the street. `feet` is the height of its lowest point. */
  bridgeUnder(x: number, s: number, feet: number): Bridge | null {
    return this.bridges.find((bridge) => bridge.isUpstairs(x, s, feet)) ?? null;
  }

  near(z: number): readonly Collider[] {
    return this.blocks.get(Math.floor(-z / BLOCK)) ?? [];
  }

  /** Moves the traffic, and everything else that does not stand still. */
  drive(dt: number, donutAt: number): void {
    for (const mover of this.movers) mover.update(dt, donutAt);
  }

  reset(): void {
    for (const prop of this.props) prop.reset();
    for (const obstacle of this.obstacles) obstacle.reset();
    this.coins.reset();
    this.powerUps.reset();
    this.crumbs.reset();
    this.shuffle();
  }

  /** Something else waits behind the lucky doors and in the bubbles. */
  private shuffle(): void {
    const random = this.plan.luck === undefined ? this.luck : seededRandom(this.plan.luck);
    for (const gate of this.gates) gate.shuffle(drawFortunes(random));
    if (!this.plan.hasFixedPowerUps) this.powerUps.shuffle(random);
  }

  private fillBlocks(): void {
    for (const { collider, range } of this.obstacles) this.addCollider(collider, range);
    for (const row of this.funnel.colliders) this.addCollider(row);
    const long = [...this.walls, ...this.bridges.flatMap(({ walls }) => walls), ...this.tunnels.flatMap(({ walls }) => walls)];
    for (const wall of long) this.addCollider(wall, wall);
    for (const prop of this.props) this.addCollider(prop.collider);
    this.addCollider(this.cup.collider);
  }

  /** @param range the part of the street where it can be, for something that drives */
  private addCollider(collider: Collider, range = { from: -collider.centre.z, to: -collider.centre.z }): void {
    const margin = collider.reach + 1;
    const first = Math.floor((range.from - margin) / BLOCK);
    const last = Math.floor((range.to + margin) / BLOCK);
    for (let block = first; block <= last; block++) {
      const list = this.blocks.get(block);
      if (list) list.push(collider);
      else this.blocks.set(block, [collider]);
    }
  }
}
