import { Vector3 } from "three";
import { BoxCollider, type Collider } from "../physics/Collider";
import type { ColliderSource } from "../physics/PhysicsWorld";
import { CoinField } from "./CoinField";
import { FinishCup } from "./FinishCup";
import { HeightProfile } from "./HeightProfile";
import { IcingLane } from "./IcingLane";
import type { LevelPlan, VehicleKind } from "./LevelPlan";
import { Prop } from "./Prop";
import { Ramp } from "./Ramp";
import { StreetGround } from "./StreetGround";
import { StreetSection } from "./StreetSection";

const BLOCK = 20; // m, size of one search block

/** Half width, half height, half length in metres. */
const VEHICLE_SIZES: Record<VehicleKind, Vector3> = {
  van: new Vector3(1.05, 1.15, 2.6),
  hatchback: new Vector3(0.88, 0.75, 1.95),
};

/** Stacked flour sacks that close the pavements at the end of the street. */
export const END_WALL = { x: 7, half: new Vector3(1.6, 0.9, 0.6) };

/** One playable street, built from a plan. */
export class Level implements ColliderSource {
  readonly hills: HeightProfile;
  readonly lanes: readonly IcingLane[];
  readonly ramps: readonly Ramp[];
  readonly ground: StreetGround;
  readonly props: readonly Prop[];
  readonly coins: CoinField;
  readonly cup: FinishCup;

  private readonly blocks = new Map<number, Collider[]>();

  constructor(readonly plan: LevelPlan) {
    this.hills = new HeightProfile(plan.hills);
    this.lanes = plan.lanes.map((lane) => new IcingLane(lane));
    this.ramps = plan.ramps.map((ramp) => new Ramp(ramp));
    this.cup = new FinishCup(plan.length, this.hills.heightAt(plan.length));
    this.ground = new StreetGround(this.hills, plan.paving, this.lanes, this.ramps, plan.length, this.cup.floorHeight);
    this.props = plan.props.map(({ kind, at, x }) => new Prop(kind, this.placeAt(x, at)));
    this.coins = new CoinField(plan.coins, (x, s) => this.placeAt(x, s).y);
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

  reset(): void {
    for (const prop of this.props) prop.reset();
    this.coins.reset();
  }

  private fillBlocks(): void {
    for (const { kind, at, x, yaw = 0 } of this.plan.vehicles) {
      const half = VEHICLE_SIZES[kind];
      const centre = this.placeAt(x, at).setY(this.placeAt(x, at).y + half.y);
      this.addCollider(new BoxCollider(centre, half, yaw));
    }
    for (const side of [-1, 1]) {
      const centre = this.placeAt(side * END_WALL.x, this.plan.length - END_WALL.half.z);
      centre.y += END_WALL.half.y;
      this.addCollider(new BoxCollider(centre, END_WALL.half));
    }
    for (const prop of this.props) this.addCollider(prop.collider);
    this.addCollider(this.cup.collider);
  }

  private addCollider(collider: Collider): void {
    const margin = collider.reach + 1;
    const first = Math.floor((-collider.centre.z - margin) / BLOCK);
    const last = Math.floor((-collider.centre.z + margin) / BLOCK);
    for (let block = first; block <= last; block++) {
      const list = this.blocks.get(block);
      if (list) list.push(collider);
      else this.blocks.set(block, [collider]);
    }
  }
}
