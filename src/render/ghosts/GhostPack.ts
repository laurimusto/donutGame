import { Group, MathUtils, Vector3 } from "three";
import type { Racer } from "../../game/ghosts/Racer";
import type { TapeMark } from "../../game/ghosts/RunTape";
import type { Medal } from "../../game/Rivals";
import type { Level } from "../../level/Level";
import type { KitchenMaterials } from "../KitchenMaterials";
import { GhostView } from "./GhostView";
import { Bagel, Croissant, PaleDonut, Pretzel } from "./pastries";

/** Where they wait for the start: metres from the slingshot, and from the middle of the road. */
const STANDS = [
  { s: 6, x: -2.6 },
  { s: 8, x: 1.5 },
  { s: 11, x: 0.3 },
] as const;
/** Metres after the start until a racer is on its own line. */
const JOINING = 32;
const SOLID = 0.86;

interface Starter {
  racer: Racer;
  view: GhostView;
  stand: (typeof STANDS)[number];
  /** It rolled into the cup. */
  finishes: boolean;
}

/** Everybody who rolls next to the player. They are only pictures: nothing can touch them. */
export class GhostPack {
  readonly group = new Group();
  private readonly pastries: Record<Medal, GhostView>;
  private readonly memory: GhostView;
  private starters: Starter[] = [];
  private level!: Level;
  private readonly mark: TapeMark = { s: 0, x: 0, lift: 0 };
  private readonly floor = new Vector3();

  constructor(materials: KitchenMaterials) {
    this.pastries = {
      bronze: new GhostView(new Bagel(), materials.ghost(), "#ff9a4d"),
      silver: new GhostView(new Pretzel(), materials.ghost(), "#d5e4f2"),
      gold: new GhostView(new Croissant(), materials.ghost(), "#ffcb3d"),
    };
    this.memory = new GhostView(new PaleDonut(), materials.ghost(), "#ff8fc0");
    this.group.add(...[...Object.values(this.pastries), this.memory].map((view) => view.group));
  }

  /** Puts them next to the slingshot. */
  lineUp(racers: readonly Racer[], level: Level): void {
    this.level = level;
    for (const { view } of this.starters) view.hide();
    this.starters = racers.slice(0, STANDS.length).map((racer, i) => {
      const view = racer.medal ? this.pastries[racer.medal] : this.memory;
      view.name = racer.name;
      return { racer, view, stand: STANDS[i]!, finishes: racer.tape.distance > level.plan.length };
    });
  }

  /** @param seconds since the launch */
  update(seconds: number, donut: Vector3, viewer: Vector3): void {
    const { mark, floor } = this;
    for (const { racer: { tape }, view, stand, finishes } of this.starters) {
      tape.readAt(seconds, mark);
      const hasStarted = mark.s > stand.s;
      const s = Math.max(mark.s, stand.s);
      const joined = MathUtils.smoothstep(s - stand.s, 0, JOINING);
      const x = MathUtils.lerp(stand.x, mark.x, joined);
      floor.copy(this.level.placeAt(x, s));
      if (hasStarted) floor.y += mark.lift;
      const isGone = finishes && seconds > tape.seconds;
      // Turns its face to the player. Always a bit, or you would not see what it is.
      const side = MathUtils.clamp((donut.x - x) / 1.5, -1, 1);
      const facing = side < 0 ? Math.min(side, -0.55) : Math.max(side, 0.55);
      view.show(floor, s, facing, isGone ? 0 : SOLID * GhostPack.outOfTheWay(floor, donut), joined, viewer);
    }
  }

  /** Nobody hides the donut, or the road in front of the camera. */
  private static outOfTheWay(ghost: Vector3, donut: Vector3): number {
    const ahead = donut.z - ghost.z;
    const apart = Math.hypot(ahead, ghost.x - donut.x, ghost.y - donut.y);
    return MathUtils.smoothstep(ahead, -3.6, -1.4) * MathUtils.smoothstep(apart, 0.7, 1.8);
  }
}
