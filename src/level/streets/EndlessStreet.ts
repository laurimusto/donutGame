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
import { TunnelRun } from "../pieces/tunnel";
import { StreetDesigner } from "../StreetDesigner";
import { STREET_KITS } from "../StreetKits";
import { ALL_LOOKS, helpOn, LAST_LOOK, type StreetLook } from "../streetLooks";
import { TroubleMaker, troubleOf } from "../TroubleMaker";
import { WayFinder } from "../WayFinder";

const HILLS = 12; // for each world
/** A way past everything has this much room on each side, m. */
const FREE = 0.42;
/** The tunnel at the end of a world, and the one that the donut comes out of, m. */
const TUNNEL = 95;
const EXIT = 44;

/**
 * One endless run: twelve worlds, one after another, with a tunnel between each two.
 * Together they are more than thirty kilometres long, and every one is harder than the
 * one before. Only the world that is needed gets built, so a long run costs no more than
 * a short one. The very last world ends in a cup, but the game does not tell.
 */
export class EndlessStreet {
  static readonly ID = "endless";
  static readonly WORLDS = 12;

  private readonly looks: readonly StreetLook[];

  constructor(readonly seed: number) {
    const deck = new Deck(ALL_LOOKS, seededRandom(seed));
    this.looks = [...Array.from({ length: EndlessStreet.WORLDS - 1 }, () => deck.deal()), LAST_LOOK];
  }

  static fresh(): EndlessStreet {
    return new EndlessStreet(1 + Math.floor(Math.random() * 1e6));
  }

  themeOf(number: number): LevelPlan["theme"] {
    return this.looks[number - 1]!.theme;
  }

  /** @param number 1 for the first world */
  world(number: number): LevelPlan {
    for (let tries = 0; ; tries++) {
      const plan = this.draw(number, this.seed * 31 + number * 1009 + tries * 77);
      // Now and then the dice close the road somewhere. Then they are thrown again.
      if (tries === 4 || new WayFinder(plan, FREE).isOpen) return plan;
    }
  }

  private draw(number: number, seed: number): LevelPlan {
    const random = seededRandom(seed);
    const look = this.looks[number - 1]!;
    const kit = STREET_KITS[look.theme];
    const isLast = number === EndlessStreet.WORLDS;
    const designer = new StreetDesigner({
      id: EndlessStreet.ID,
      name: "Endless Run",
      about: "New worlds every time. Roll until you drop",
      ...look,
      medals: [0, 0, 0],
      isEndless: true,
      seed: seed * 7 + 5,
      kit,
    });
    const steep = new Deck([...STEEP_PIECES, new IcingSlide()], random);
    const easy = new Deck([...FLAT_PIECES, new CarPark(), new CoinStorm(), new MarshmallowLeap(), new IcingRiver(), new BubbleChain(), new BowlingLane(), new WaffleStairs(), new TunnelRun()], random);
    const hard = new Deck([...SPECIAL_ROADS, new NarrowPassage(), new CrateWall(), new NarrowPassage(), new TunnelRun()], random);
    const help = helpOn(look.road);
    /** How far down the whole way, 0..1. The first worlds get harder fastest. */
    const hardness = (hill: number) => ((number - 1 + hill / HILLS) / EndlessStreet.WORLDS) ** 0.7;
    for (let i = 0; i < HILLS; i++) {
      const t = hardness(i);
      designer.toughness = Math.min(1, t * 1.25);
      designer.hill(
        { steep: MathUtils.lerp(0.34, 0.3, t), flat: MathUtils.lerp(0.03, -0.018, t) + help, climb: MathUtils.lerp(4, 15, t), climbGrade: MathUtils.lerp(0.11, 0.155, t) },
        steep.deal(),
        // Something hard comes more and more often.
        random() < 0.3 + 0.6 * t ? hard.deal() : easy.deal(),
      );
    }
    const [from, to] = [troubleOf(hardness(0) * 15), troubleOf(hardness(HILLS) * 15)];
    const rise = (key: "parked" | "rollers" | "traffic" | "syrup" | "pavement" | "flyers") => [(from[key][0] + from[key][1]) / 2, (to[key][0] + to[key][1]) / 2] as const;
    const trouble = { parked: rise("parked"), rollers: rise("rollers"), traffic: rise("traffic"), syrup: rise("syrup"), pavement: rise("pavement"), flyers: rise("flyers"), clearance: to.clearance, quiet: from.quiet };
    const street = designer.finish(isLast ? 0 : TUNNEL);
    const tunnels = [...(street.tunnels ?? [])];
    if (number > 1) tunnels.push({ from: 2, to: EXIT });
    if (!isLast) tunnels.push({ from: street.length - TUNNEL, to: street.length + 6 });
    return new TroubleMaker({ ...street, leadsOn: !isLast, tunnels }, kit, trouble, random).fill();
  }
}
