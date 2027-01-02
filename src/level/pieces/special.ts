import { LuckyGate } from "../LuckyGate";
import type { BridgeOrder, StreetSketch } from "../StreetSketch";
import { StreetPiece } from "./StreetPiece";

/** Free road before every bridge, m. */
const RUN_UP = 10;
/** Length of an upper floor, m. */
const LENGTH = 82;
const USUAL = 53;

/**
 * Risk: a narrow floor over a crowded road. No rails, holes in the floor, a lot of
 * coins, a power-up, and a long jump at the end.
 */
export class UpperFloor extends StreetPiece {
  readonly length = RUN_UP + 110;

  /** @param firstHole metres from the foot of the bridge. Where the road climbs, nobody has the speed for one. */
  constructor(private readonly firstHole = USUAL) {
    super();
  }

  lay(sketch: StreetSketch, start: number, side: number): void {
    const from = start + RUN_UP;
    // The first street of all has no surprises.
    const kind = this.firstHole === USUAL ? sketch.random() : 1;
    const bridge = sketch.bridge(from, side * 2.6, kind < 0.24 ? this.bigGap(sketch) : kind < 0.48 ? this.plank(sketch) : this.floor(sketch));
    if (sketch.random() < 0.55) sketch.treasure(bridge, bridge.to - sketch.between(9, 22));
    sketch.coinsOver(bridge, bridge.top - 6, bridge.to - 5);
    sketch.bubbleOn(bridge, bridge.to - 4);
    // Whoever stays down goes through a narrow gap between two rows.
    sketch.lane(from + 30, from + 78, side * -1.6);
    sketch.coins(from + 32, from + 56, side * -1.6);
    for (const [after, x] of [[34, -3.9], [45, 0.4], [56, -3.8], [67, 0.4], [78, -3.9]] as const) {
      const turn = sketch.between(-0.25, 0.25);
      // And nothing stands in the middle there.
      if (x < 0 || this.firstHole === USUAL) sketch.solid(from + after, side * x, turn);
    }
  }

  private floor({ toughness, airTime }: StreetSketch): BridgeOrder {
    // Nobody rolls over it, however fast. A jump clears it from 40 km/h on.
    const hole = (6.5 + toughness * 1.5) * airTime;
    return {
      name: "Upper floor",
      length: LENGTH,
      halfWidth: 1.45 - toughness * 0.45,
      // Far enough apart to be ready for a second jump.
      gaps: toughness > 0.45 ? [{ at: 36, length: hole }, { at: 68, length: hole }] : [{ at: this.firstHole, length: hole }],
    };
  }

  /** One hole, but what a hole. It needs speed. */
  private bigGap({ toughness, airTime }: StreetSketch): BridgeOrder {
    return { name: "Big gap", length: LENGTH, halfWidth: 1.8 - toughness * 0.3, gaps: [{ at: 46, length: (9.5 + toughness * 2) * airTime }] };
  }

  /** Hardly broader than the donut, with one small hole. */
  private plank({ toughness, airTime }: StreetSketch): BridgeOrder {
    return { name: "The plank", length: LENGTH, halfWidth: 0.95 - toughness * 0.2, gaps: [{ at: 54, length: 5 * airTime }] };
  }
}

/** Risk: the floor swings from one side of the street to the other. Steer with it, or fall. */
export class SwingingFloor extends StreetPiece {
  readonly length = RUN_UP + 124;

  lay(sketch: StreetSketch, start: number, side: number): void {
    const from = start + RUN_UP;
    const { toughness } = sketch;
    const bridge = sketch.bridge(from, side * 2.4, { name: "Swinging floor", length: 96, halfWidth: 1.6 - toughness * 0.45, toX: side * (0.6 - toughness * 2.6) });
    sketch.coinsOn(bridge, bridge.top - 6, bridge.to - 6);
    sketch.bubbleOn(bridge, bridge.to - 4);
    if (sketch.random() < 0.4) sketch.treasure(bridge, bridge.to - sketch.between(8, 16));
    for (const [after, x] of [[34, -3.4], [52, -0.8], [70, -3.6], [91, -3]] as const) {
      sketch.solid(from + after, side * x, sketch.between(-0.3, 0.3));
    }
    sketch.roller(from + 60, side * 2.9, 1.3, 2.4);
    sketch.coins(from + 38, from + 66, side * -2.2, side * 0.4);
  }
}

/** Safe: a broad bridge with rails over the worst jam of the street. It only costs the way up. */
export class CakeBridge extends StreetPiece {
  readonly length = RUN_UP + 98;

  lay(sketch: StreetSketch, start: number, side: number): void {
    const from = start + RUN_UP;
    const bridge = sketch.bridge(from, side * -2.5, { name: "Cake bridge", length: 70, halfWidth: 2, hasRails: true });
    sketch.coinsOn(bridge, bridge.top + 4, bridge.top + 26, 0);
    if (sketch.random() < 0.4) sketch.treasure(bridge, bridge.to - sketch.between(5, 12));
    for (const at of [12, 26]) for (const shift of [-0.5, 0.5]) sketch.lightOn(bridge, bridge.top + at + shift, shift * 1.6);
    for (const [after, x] of [[31, 0.5], [33, 4.15], [48, 2.1], [58, -3.5], [67, 4.15], [69, 0.5]] as const) {
      sketch.solid(from + after, side * x, sketch.between(-0.12, 0.12));
    }
    sketch.lane(from + 34, from + 74, side * -2.2);
    sketch.coins(from + 36, from + 46, side * 2.3, side * 3.9);
    sketch.coins(from + 53, from + 65, side * 3.9, side * 2.4);
  }
}

/** Luck: three roads with a question mark over each. */
export class LuckyRoads extends StreetPiece {
  readonly length = LuckyGate.LENGTH + 28;

  lay(sketch: StreetSketch, from: number, side: number): void {
    const doors = from + 22;
    sketch.gate(doors);
    for (const x of [-3.3, 0, 3.3]) sketch.coins(from + 4, from + 14, x);
    sketch.light(from + 2, side * 1.6);
  }
}

/** The street splits in two. One road is fast and full, the other one is calm and sticky. */
export class Fork extends StreetPiece {
  readonly length = 92;

  lay(sketch: StreetSketch, from: number, side: number): void {
    const start = from + 16;
    sketch.wall(start, start + 66, 0);
    // The fast one.
    sketch.board(start + 2, side * 2.5, 5, "Fast lane", "risk");
    sketch.pad(start + 5, side * 2.6);
    sketch.coins(start + 13, start + 24, side * 1.6);
    sketch.solid(start + 24, side * 3.7);
    sketch.pad(start + 31, side * 1.7);
    sketch.coins(start + 39, start + 50, side * 3.4);
    sketch.solid(start + 47, side * 1.5);
    sketch.coins(start + 52, start + 63, side * 1.6);
    // The calm one.
    sketch.board(start + 2, side * -2.5, 5, "Calm lane", "safe");
    sketch.puddle(start + 14, start + 22, side * -2.3, 1.7);
    sketch.lane(start + 30, start + 62, side * -2.6);
    sketch.coins(start + 32, start + 50, side * -2.6);
  }
}

/** Every kind of special road, for streets that nobody designs by hand. */
export const SPECIAL_ROADS: readonly StreetPiece[] = [new UpperFloor(), new LuckyRoads(), new CakeBridge(), new SwingingFloor(), new Fork()];
