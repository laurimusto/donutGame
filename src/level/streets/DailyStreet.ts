import { Surface } from "../../physics/Surface";
import { seededRandom } from "../../seededRandom";
import type { LevelPlan } from "../LevelPlan";
import { FLAT_PIECES } from "../pieces/flat";
import { CarPark, CoinStorm, IcingRiver, IcingSlide, MarshmallowLeap } from "../pieces/power";
import { STEEP_PIECES } from "../pieces/steep";
import type { StreetPiece } from "../pieces/StreetPiece";
import { StreetDesigner } from "../StreetDesigner";
import { STREET_KITS } from "../StreetKits";

const HILLS = 6;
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

const LOOKS: readonly (Pick<LevelPlan, "theme" | "road" | "gravity" | "air">)[] = [
  { theme: "spring", road: Surface.Asphalt },
  { theme: "candy", road: Surface.Chocolate },
  { theme: "winter", road: Surface.Snow },
  { theme: "harbour", road: Surface.Asphalt },
  { theme: "desert", road: Surface.Sand },
  { theme: "autumn", road: Surface.Gravel },
  { theme: "rain", road: Surface.Wet },
  { theme: "night", road: Surface.Asphalt },
  { theme: "lava", road: Surface.Basalt },
];

/**
 * One new street every day, made from the date. Everybody gets the same street
 * and the same donut, so nobody can buy a place in this list.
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
    const look = LOOKS[seed % LOOKS.length]!;
    // Rough ground needs steeper hills, or nobody would get anywhere.
    const help = (look.road.dragFactor - 1) * 0.03;
    const designer = new StreetDesigner({
      id: DailyStreet.ID,
      name: "Daily Street",
      about: "Same street and same donut for everyone",
      ...look,
      medals: [10000, 25000, 37000],
      seed: seed * 7,
      kit: STREET_KITS[look.theme],
    });
    const steep = DailyStreet.deck([...STEEP_PIECES, new IcingSlide()], random);
    const flat = DailyStreet.deck([...FLAT_PIECES, new CarPark(), new CoinStorm(), new MarshmallowLeap(), new IcingRiver()], random);
    for (let i = 0; i < HILLS; i++) {
      const shape = { steep: 0.3 + random() * 0.04, flat: 0.008 + help + random() * 0.012, climb: 9.5 + random() * 3 };
      designer.hill(shape, steep(), flat(), ...(i % 2 ? [flat()] : []));
    }
    return designer.finish();
  }

  /** Deals pieces like cards: no piece comes back before all have been used. */
  private static deck(pieces: readonly StreetPiece[], random: () => number): () => StreetPiece {
    let cards: StreetPiece[] = [];
    return () => {
      if (cards.length === 0) cards = [...pieces];
      return cards.splice(Math.floor(random() * cards.length), 1)[0]!;
    };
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
