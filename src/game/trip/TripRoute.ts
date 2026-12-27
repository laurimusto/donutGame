import { Deck } from "../../level/Deck";
import type { LevelPlan } from "../../level/LevelPlan";

import { FLAT_PIECES } from "../../level/pieces/flat";
import { TunnelRun } from "../../level/pieces/tunnel";
import { NarrowPassage } from "../../level/pieces/narrow";
import { BowlingLane, BubbleChain, WaffleStairs } from "../../level/pieces/party";
import { CarPark, CoinStorm, IcingRiver, IcingSlide, MarshmallowLeap } from "../../level/pieces/power";
import { SPECIAL_ROADS } from "../../level/pieces/special";
import { STEEP_PIECES } from "../../level/pieces/steep";
import { StreetDesigner } from "../../level/StreetDesigner";
import { STREET_KITS } from "../../level/StreetKits";
import { helpOn, STREET_LOOKS, type StreetLook } from "../../level/streetLooks";
import { TroubleMaker, troubleOf } from "../../level/TroubleMaker";
import { seededRandom } from "../../seededRandom";
import { EASY_START, TWISTS } from "./twists";
import type { StreetOrder, Twist } from "./Twist";

/** One street of a road trip. */
export interface TripStop {
  /** 1 for the first. */
  readonly number: number;
  readonly twist: Twist;
  readonly plan: LevelPlan;
}

const STEEP = [...STEEP_PIECES, new IcingSlide()];
const FLAT = [...FLAT_PIECES, new CarPark(), new CoinStorm(), new MarshmallowLeap(), new IcingRiver(), new BubbleChain(), new BowlingLane(), new WaffleStairs(), new NarrowPassage(), new TunnelRun()];

/**
 * All streets of one trip, as many as you like. They come from one number, so a
 * trip can be saved and goes on with the same streets.
 */
export class TripRoute {
  static readonly ID = "road-trip";

  constructor(readonly seed: number) {}

  /** What waits at a stop, without building the street. */
  preview(number: number): { twist: Twist; look: StreetLook } {
    return {
      twist: number === 1 ? EASY_START : this.dealt(TWISTS, number - 2, 17),
      look: this.dealt(STREET_LOOKS, number - 1, 29),
    };
  }

  stopAt(number: number): TripStop {
    const { twist, look } = this.preview(number);
    const random = seededRandom(this.seed * 131 + number * 7919);
    const order = TripRoute.orderFor(number, look);
    twist.order(order);

    const designer = new StreetDesigner({
      id: TripRoute.ID,
      name: `Stop ${number}`,
      about: twist.title,
      ...order.look,
      medals: [0, 0, 0],
      seed: this.seed * 7 + number,
      kit: order.kit,
      toughness: Math.min(1, number / 12),
    });
    const steep = new Deck(order.steep, random);
    const flat = new Deck(order.flat, random);
    const special = order.special.length ? new Deck(order.special, random).deal() : flat.deal();
    const isSpecialAt = Math.floor(random() * order.hills);
    for (let i = 0; i < order.hills; i++) designer.hill(order.shape, steep.deal(), i === isSpecialAt ? special : flat.deal());

    const street = new TroubleMaker(designer.finish(), order.kit, order.trouble, random).fill();
    return { number, twist, plan: twist.bend(street, random) };
  }

  /** Every stop is a bit harder: longer, less steep, higher climbs, and more in the way. */
  private static orderFor(number: number, look: StreetLook): StreetOrder {
    const far = Math.min(number, 24);
    return {
      look,
      kit: STREET_KITS[look.theme],
      hills: Math.min(5, 2 + Math.ceil(far / 3)),
      shape: {
        steep: 0.34 - far * 0.0035,
        flat: 0.014 + helpOn(look.road),
        climb: 4 + far * 1.1,
        climbGrade: 0.115 + far * 0.0045,
      },
      steep: STEEP,
      flat: FLAT,
      special: SPECIAL_ROADS,
      trouble: troubleOf(far * 0.7 - 2.2),
    };
  }

  /** The card at `index` of an endless pile: shuffled again whenever all have been dealt. */
  private dealt<Card>(all: readonly Card[], index: number, salt: number): Card {
    const round = Math.floor(index / all.length);
    const deck = new Deck(all, seededRandom(this.seed * 3 + round * 101 + salt));
    let card = deck.deal();
    for (let i = 0; i < index % all.length; i++) card = deck.deal();
    return card;
  }
}
