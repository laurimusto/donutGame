import { MathUtils } from "three";
import { seededRandom } from "../../seededRandom";
import { Deck } from "../Deck";
import type { LevelPlan } from "../LevelPlan";
import { CrateWall, FLAT_PIECES } from "../pieces/flat";
import { NarrowPassage } from "../pieces/narrow";
import { BowlingLane, BubbleChain, WaffleStairs } from "../pieces/party";
import { CarPark, CoinStorm, IcingRiver, IcingSlide, MarshmallowLeap } from "../pieces/power";
import { SPECIAL_ROADS } from "../pieces/special";
import { STEEP_PIECES } from "../pieces/steep";
import { StreetDesigner } from "../StreetDesigner";
import { STREET_KITS } from "../StreetKits";
import { helpOn, STREET_LOOKS } from "../streetLooks";
import { TroubleMaker, troubleOf } from "../TroubleMaker";
import { WayFinder } from "../WayFinder";

/** By the sea the road would start high up in the clouds. */
const LOOKS = STREET_LOOKS.filter(({ theme }) => theme !== "harbour");
/** A way past everything has this much room on each side, m. */
const FREE = 0.42;
const HILLS = 34;
/** From this hill on it does not get harder any more. It does not have to. */
const HARDEST = 22;

/**
 * A new street for every run, almost eight kilometres long. It gets narrower, fuller and
 * flatter all the way down, so every run ends somewhere on it.
 */
export class EndlessStreet {
  static readonly ID = "endless";

  readonly plan: LevelPlan;

  constructor(seed: number) {
    const random = seededRandom(seed);
    const look = LOOKS[Math.floor(random() * LOOKS.length)]!;
    const kit = STREET_KITS[look.theme];
    const designer = new StreetDesigner({
      id: EndlessStreet.ID,
      name: "Endless Run",
      about: "New street every time. Roll until you drop",
      ...look,
      medals: [0, 0, 0],
      isEndless: true,
      seed: seed * 7 + 5,
      kit,
    });
    const steep = new Deck([...STEEP_PIECES, new IcingSlide()], random);
    const easy = new Deck([...FLAT_PIECES, new CarPark(), new CoinStorm(), new MarshmallowLeap(), new IcingRiver(), new BubbleChain(), new BowlingLane(), new WaffleStairs()], random);
    const hard = new Deck([...SPECIAL_ROADS, new NarrowPassage(), new CrateWall(), new NarrowPassage()], random);
    const help = helpOn(look.road);
    for (let i = 0; i < HILLS; i++) {
      const t = Math.min(1, i / HARDEST);
      designer.toughness = t;
      designer.hill(
        { steep: MathUtils.lerp(0.34, 0.3, t), flat: MathUtils.lerp(0.03, -0.015, t) + help, climb: MathUtils.lerp(4, 14, t), climbGrade: MathUtils.lerp(0.11, 0.15, t) },
        steep.deal(),
        i % 2 ? hard.deal() : easy.deal(),
      );
    }
    const [start, end] = [troubleOf(0), troubleOf(11)];
    const trouble = {
      parked: [start.parked[0], end.parked[1]],
      rollers: [0, end.rollers[1]],
      traffic: [0, end.traffic[1]],
      syrup: [start.syrup[0], end.syrup[1]],
      pavement: [start.pavement[0], end.pavement[1]],
      clearance: end.clearance,
    } as const;
    this.plan = new TroubleMaker(designer.finish(), kit, trouble, random).fill();
  }

  /** Now and then the dice close the road somewhere. Then they are thrown again. */
  static fresh(random: () => number = Math.random): EndlessStreet {
    for (let tries = 4; ; tries--) {
      const street = new EndlessStreet(1 + Math.floor(random() * 1e6));
      if (tries === 0 || new WayFinder(street.plan, FREE).isOpen) return street;
    }
  }
}
