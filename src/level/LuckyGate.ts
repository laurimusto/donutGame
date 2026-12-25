import { Vector3 } from "three";
import type { Coin } from "./CoinField";
import { EclairWall } from "./EclairWall";
import { NOTHING, type Fortune } from "./fortunes";
import type { Bubble, PowerUpKind } from "./PowerUpField";
import { PowerUpField } from "./PowerUpField";
import { StreetSection } from "./StreetSection";
import { SugarPad } from "./SugarPad";
import { SyrupPuddle } from "./SyrupPuddle";

export interface GatePlan {
  /** Where the three doors stand, metres from the slingshot. */
  at: number;
  /** The gift that may hang in each of the three roads. */
  gifts: readonly [PowerUpKind, PowerUpKind, PowerUpKind];
}

/** One of the three roads behind a gate, with everything that could wait there. */
export class LuckyLane {
  readonly coins: readonly Coin[];
  readonly pads: readonly SugarPad[];
  readonly gift: Bubble;
  readonly syrup: SyrupPuddle;
  fortune: Fortune = NOTHING;

  constructor(
    at: number,
    /** Middle of this road, metres from the middle of the street. */
    readonly x: number,
    gift: PowerUpKind,
    placeAt: (x: number, s: number) => Vector3,
  ) {
    const over = (s: number, offset: number, height: number) => placeAt(x + offset, s).add(new Vector3(0, height, 0));
    this.coins = Array.from({ length: LuckyLane.COINS }, (_, i) => ({
      position: over(at + 9 + Math.floor(i / 3) * 3.4, ((i % 3) - 1) * 0.95, 0.75),
      taken: true,
    }));
    this.pads = [8, 18, 28].map((after) => new SugarPad({ at: at + after, x }));
    this.gift = { kind: gift, position: over(at + 15, 0, PowerUpField.HEIGHT), taken: true };
    this.syrup = new SyrupPuddle({ from: at + 7, to: at + 34, x, halfWidth: 1.5 });
    this.clear();
  }

  static readonly COINS = 27;

  /** An empty road again. */
  clear(): void {
    for (const coin of this.coins) coin.taken = true;
    for (const pad of this.pads) pad.isThere = false;
    this.gift.taken = true;
    this.syrup.isThere = false;
  }

  reveal(): void {
    this.fortune.fill(this);
  }
}

/**
 * Three roads side by side, and a question mark over each. What waits behind them
 * is drawn for every run, so nobody can know. It never costs coins to try.
 */
export class LuckyGate {
  /** From the doors to where the roads meet again, m. */
  static readonly LENGTH = 40;
  /** The walls begin this far before the doors. From here on the donut cannot change its mind. Metres. */
  static readonly LEAD = 5;
  /** From the middle of one road to the next, m. */
  static readonly SPACING = (StreetSection.ROAD * 2) / 3;

  readonly lanes: readonly [LuckyLane, LuckyLane, LuckyLane];
  readonly walls: readonly EclairWall[];
  /** The road the donut took. Null until it goes through. */
  taken: LuckyLane | null = null;

  constructor(
    readonly plan: GatePlan,
    placeAt: (x: number, s: number) => Vector3,
  ) {
    const { at, gifts } = plan;
    const { SPACING, LEAD, LENGTH } = LuckyGate;
    const lane = (i: 0 | 1 | 2) => new LuckyLane(at, (i - 1) * SPACING, gifts[i], placeAt);
    this.lanes = [lane(0), lane(1), lane(2)];
    this.walls = [-0.5, 0.5].map((side) => new EclairWall({ from: at - LEAD, to: at + LENGTH, x: side * SPACING }, (s) => placeAt(0, s).y));
  }

  /** Closes the doors and puts something else behind each of them. */
  shuffle(hand: readonly Fortune[]): void {
    this.taken = null;
    this.lanes.forEach((lane, i) => {
      lane.clear();
      lane.fortune = hand[i]!;
    });
  }

  /** Is a donut so close that the doors open? */
  isReached(s: number): boolean {
    return this.taken === null && s >= this.plan.at - LuckyGate.LEAD;
  }

  /** The donut goes to a door, or flies over it. All three roads show what they have. */
  open(x: number): LuckyLane {
    const { lanes } = this;
    this.taken = lanes[Math.min(2, Math.max(0, Math.round(x / LuckyGate.SPACING) + 1))]!;
    for (const lane of lanes) lane.reveal();
    return this.taken;
  }
}
