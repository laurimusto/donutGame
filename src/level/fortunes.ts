import type { LuckyLane } from "./LuckyGate";

export type FortuneKind = "jackpot" | "boost" | "gift" | "syrup" | "nothing";

/** Something that can wait behind a lucky gate. To add one, add a subclass and put it in a pile below. */
export abstract class Fortune {
  protected constructor(
    readonly kind: FortuneKind,
    /** What the player reads when the donut goes through. */
    readonly title: string,
  ) {}

  /** Puts it on the empty road. */
  abstract fill(lane: LuckyLane): void;
}

class Jackpot extends Fortune {
  constructor() {
    super("jackpot", "Jackpot!");
  }

  fill({ coins }: LuckyLane): void {
    for (const coin of coins) coin.taken = false;
  }
}

class Boost extends Fortune {
  constructor() {
    super("boost", "Caramel rocket!");
  }

  fill({ pads }: LuckyLane): void {
    for (const pad of pads) pad.isThere = true;
  }
}

class Gift extends Fortune {
  constructor() {
    super("gift", "A gift!");
  }

  fill({ gift }: LuckyLane): void {
    gift.taken = false;
  }
}

class StickySyrup extends Fortune {
  constructor() {
    super("syrup", "Sticky syrup!");
  }

  fill({ syrup }: LuckyLane): void {
    syrup.isThere = true;
  }
}

class Nothing extends Fortune {
  constructor() {
    super("nothing", "Nothing. Only crumbs!");
  }

  fill(): void {}
}

export const NOTHING: Fortune = new Nothing();
const [JACKPOT, BOOST, GIFT, SYRUP] = [new Jackpot(), new Boost(), new Gift(), new StickySyrup()];

/** Each of the three doors gets one card: from the great pile, the good one and the bad one. */
const PILES: readonly (readonly Fortune[])[] = [[JACKPOT], [BOOST, GIFT], [SYRUP, SYRUP, NOTHING]];

/** Three fortunes, in any order. */
export const drawFortunes = (random: () => number): Fortune[] => {
  const hand = PILES.map((pile) => pile[Math.floor(random() * pile.length)]!);
  for (let i = hand.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [hand[i], hand[j]] = [hand[j]!, hand[i]!];
  }
  return hand;
};
