import { seededRandom } from "../../seededRandom";
import { Deck } from "../Deck";
import type { LevelPlan } from "../LevelPlan";
import { FLAT_PIECES } from "../pieces/flat";
import { TunnelRun } from "../pieces/tunnel";
import { NarrowPassage } from "../pieces/narrow";
import { CarPark, CoinStorm, IcingRiver, IcingSlide, MarshmallowLeap } from "../pieces/power";
import { LuckyRoads, SPECIAL_ROADS } from "../pieces/special";
import { STEEP_PIECES } from "../pieces/steep";
import { StreetDesigner } from "../StreetDesigner";
import { STREET_KITS } from "../StreetKits";
import { helpOn, STREET_LOOKS } from "../streetLooks";
import { TroubleMaker, troubleOf } from "../TroubleMaker";

const HILLS = 6;
/** As hard as the fifth street. */
const GRADE = 4;
const RECIPE_TOTAL = 52;
/** Lowest and highest level of each upgrade in today's donut. */
const RECIPE_LIMITS = {
  pin: [5, 9],
  band: [3, 8],
  posts: [3, 8],
  runway: [2, 8],
  studs: [4, 8],
  glaze: [4, 8],
  crust: [3, 6],
  jelly: [3, 8],
  dough: [3, 8],
  honey: [2, 8],
  fizz: [3, 8],
} as const;

type Recipe = Record<keyof typeof RECIPE_LIMITS, number>;

/**
 * One new street every day, made from the date. Everybody gets the same street
 * the same donut and the same luck, so nobody can buy a place in this list.
 */
export class DailyStreet {
  static readonly ID = "daily";

  readonly plan: LevelPlan;
  /** Upgrade levels of today's donut. */
  readonly recipe: Recipe;

  /** @param day such as "2026-12-24" */
  constructor(readonly day: string) {
    const [year, month, date] = day.split("-").map(Number) as [number, number, number];
    const seed = year * 372 + month * 31 + date;
    const random = seededRandom(seed);
    this.recipe = DailyStreet.mixRecipe(random);
    this.plan = DailyStreet.draw(seed, random);
  }

  /** The day changes at midnight UTC, at the same moment for everyone. */
  static dayOf(moment: Date): string {
    return moment.toISOString().slice(0, 10);
  }

  static readonly today = (): DailyStreet => new DailyStreet(DailyStreet.dayOf(new Date()));

  private static draw(seed: number, random: () => number): LevelPlan {
    const look = STREET_LOOKS[seed % STREET_LOOKS.length]!;
    const help = helpOn(look.road);
    const designer = new StreetDesigner({
      id: DailyStreet.ID,
      name: "Daily Street",
      about: "Same street and same donut for everyone",
      ...look,
      medals: [10000, 25000, 37000],
      seed: seed * 7,
      kit: STREET_KITS[look.theme],
      toughness: 0.4,
    });
    const steep = new Deck([...STEEP_PIECES, new IcingSlide(), new LuckyRoads()], random);
    const special = new Deck(SPECIAL_ROADS, random);
    const flat = new Deck([...FLAT_PIECES, new CarPark(), new CoinStorm(), new MarshmallowLeap(), new IcingRiver(), new NarrowPassage(), new TunnelRun()], random);
    for (let i = 0; i < HILLS; i++) {
      const shape = { steep: 0.3 + random() * 0.04, flat: 0.013 + help + random() * 0.012, climb: 8.5 + random() * 3 };
      designer.hill(shape, steep.deal(), i % 2 ? special.deal() : flat.deal());
    }
    const street = new TroubleMaker(designer.finish(), STREET_KITS[look.theme], troubleOf(GRADE), random).fill();
    return { ...street, luck: seed };
  }

  /** Different every day, but always equally strong. */
  private static mixRecipe(random: () => number): Recipe {
    const names = Object.keys(RECIPE_LIMITS) as (keyof Recipe)[];
    const recipe = Object.fromEntries(names.map((name) => [name, RECIPE_LIMITS[name][0]])) as Recipe;
    let left = RECIPE_TOTAL - names.reduce((sum, name) => sum + recipe[name], 0);
    while (left > 0) {
      const name = names[Math.floor(random() * names.length)]!;
      if (recipe[name] >= RECIPE_LIMITS[name][1]) continue;
      recipe[name]++;
      left--;
    }
    return recipe;
  }
}
