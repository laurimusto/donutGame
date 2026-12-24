import { STREETS } from "../../src/level/streets";
import { DailyStreet } from "../../src/level/streets/DailyStreet";
import { ICINGS, TOPPINGS, TRAILS } from "../../src/looks/catalogue";
import { MOD_CATALOGUE } from "../../src/mods/catalogue";
import { thousands } from "../../src/numbers";
import { seededRandom } from "../../src/seededRandom";
import type { Booking, Take } from "./page/Studio";

const HOOKS = [
  "A donut. A slingshot. One long hill.",
  "All it wants is that coffee",
  "How far would your donut roll?",
  "Do not hit the van. Do not hit the van.",
  "This donut has one job",
  "Pull back. Let go. Hold your breath.",
  "Someone left a slingshot at the bakery",
] as const;

/** Decides what the clip of a day shows. The same day gives the same clip. */
export class Script {
  private readonly random: () => number;

  constructor(
    private readonly day: string,
    /** Street id, or "daily" for the Daily Street. */
    private readonly street: string,
    private readonly seconds: number,
  ) {
    this.random = seededRandom([...`${day}${street}`].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) >>> 0, 7));
  }

  get booking(): Booking {
    return {
      street: this.street,
      day: this.day,
      mods: Object.fromEntries(MOD_CATALOGUE.map(({ id }) => [id, 6 + Math.floor(this.random() * 3)])),
      outfit: { icing: this.pick(ICINGS).id, topping: this.pick(TOPPINGS).id, trail: this.pick(TRAILS.slice(1)).id },
      seed: 1 + Math.floor(this.random() * 1000),
      seconds: this.seconds,
      hook: this.pick(HOOKS),
    };
  }

  /** The text to post with the clip. */
  caption(take: Take): string {
    const isDaily = this.street === DailyStreet.ID;
    const where = isDaily ? "today's Daily Street, the same for everyone" : STREETS.find(({ id }) => id === this.street)!.name;
    return [
      `${thousands(take.score)} points on ${where}. Can you beat that?`,
      "Made with my own game, Donut Downhill. Played by its test robot.",
      "#indiegame #gamedev #mobilegame #donut",
    ].join("\n");
  }

  private pick<T>(list: readonly T[]): T {
    return list[Math.floor(this.random() * list.length)]!;
  }
}
