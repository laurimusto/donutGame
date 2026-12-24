import { Vector3 } from "three";
import type { Collider } from "../physics/Collider";
import type { ColliderSource } from "../physics/PhysicsWorld";
import { CoinField } from "./CoinField";
import { CrumbField } from "./CrumbField";
import { FinishCup } from "./FinishCup";
import { FinishFunnel } from "./FinishFunnel";
import { HeightProfile } from "./HeightProfile";
import { IcingLane } from "./IcingLane";
import type { LevelPlan } from "./LevelPlan";
import { Obstacle } from "./Obstacle";
import { PowerUpField } from "./PowerUpField";
import { Prop } from "./Prop";
import { Ramp } from "./Ramp";
import { StreetGround } from "./StreetGround";
import { StreetSection } from "./StreetSection";
import { SugarPad } from "./SugarPad";

const BLOCK = 20; // m, size of one search block

/** One playable street, built from a plan. */
export class Level implements ColliderSource {
  readonly hills: HeightProfile;
  readonly lanes: readonly IcingLane[];
  readonly ramps: readonly Ramp[];
  readonly pads: readonly SugarPad[];
  /** Sorted by distance from the slingshot. */
  readonly obstacles: readonly Obstacle[];
  readonly ground: StreetGround;
  readonly props: readonly Prop[];
  readonly coins: CoinField;
  readonly powerUps: PowerUpField;
  readonly crumbs: CrumbField;
  readonly cup: FinishCup;
  readonly funnel: FinishFunnel;

  private readonly drivers: readonly Obstacle[];
  private readonly blocks = new Map<number, Collider[]>();

  constructor(readonly plan: LevelPlan) {
    this.hills = new HeightProfile(plan.hills);
    this.lanes = plan.lanes.map((lane) => new IcingLane(lane));
    this.ramps = plan.ramps.map((ramp) => new Ramp(ramp));
    this.pads = plan.pads.map((pad) => new SugarPad(pad));
    this.obstacles = plan.obstacles
      .map((obstacle) => new Obstacle(obstacle, (x, s) => this.placeAt(x, s)))
      .sort((a, b) => a.plan.at - b.plan.at);
    this.drivers = this.obstacles.filter(({ canDrive }) => canDrive);
    this.cup = new FinishCup(plan.length, this.hills.heightAt(plan.length));
    this.funnel = new FinishFunnel(plan.length, (x, s) => this.placeAt(x, s));
    this.ground = new StreetGround(this.hills, plan.road, plan.paving, this.lanes, this.ramps, plan.length, this.cup.floorHeight);
    this.props = plan.props.map(({ kind, at, x }) => new Prop(kind, this.placeAt(x, at)));
    this.coins = new CoinField(plan.coins, (x, s) => this.placeAt(x, s).y);
    this.powerUps = new PowerUpField(plan.powerUps, (x, s) => this.placeAt(x, s).y);
    this.crumbs = new CrumbField(plan.crumbs ?? [], (x, s) => this.placeAt(x, s).y);
    this.fillBlocks();
  }

  /** A spot on the street: `x` metres from the middle, `s` metres from the start. */
  placeAt(x: number, s: number): Vector3 {
    const height = this.hills.heightAt(s) + StreetSection.heightAt(x);
    return new Vector3(x, height, -s);
  }

  near(z: number): readonly Collider[] {
    return this.blocks.get(Math.floor(-z / BLOCK)) ?? [];
  }

  /** Moves the traffic. */
  drive(dt: number, donutAt: number): void {
    for (const car of this.drivers) car.update(dt, donutAt);
  }

  reset(): void {
    for (const prop of this.props) prop.reset();
    for (const obstacle of this.obstacles) obstacle.reset();
    this.coins.reset();
    this.powerUps.reset();
    this.crumbs.reset();
  }

  private fillBlocks(): void {
    for (const { collider, range } of this.obstacles) this.addCollider(collider, range);
    for (const row of this.funnel.colliders) this.addCollider(row);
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
