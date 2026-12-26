import { BODIES } from "./bodies";
import { ICINGS, TOPPINGS, TRAILS } from "./catalogue";
import type { AnyCosmetic, Outfit, Slot, Trophy } from "./Cosmetic";

export interface WardrobeSave {
  bought: string[];
  worn: Partial<Record<Slot, string>>;
}

/** Looks that nobody can buy. */
const PRIZES: readonly AnyCosmetic[] = [...BODIES, ...ICINGS, ...TOPPINGS, ...TRAILS].filter(({ unlock }) => unlock.by !== "coins" && unlock.by !== "start");

/** Which looks the player owns, and what the donut wears now. */
export class Wardrobe {
  private readonly bought: Set<string>;
  private readonly worn: Outfit;

  constructor(
    private readonly countOf: (trophy: Trophy) => number,
    saved: WardrobeSave = { bought: [], worn: {} },
    /** Has this secret been found? */
    private readonly knows: (secret: string) => boolean = () => false,
  ) {
    this.bought = new Set(saved.bought);
    const last = <T extends AnyCosmetic>(list: readonly T[], id: string | undefined): T => {
      const found = list.find((item) => item.id === id);
      return found && this.owns(found) ? found : list[0]!;
    };
    this.worn = {
      body: last(BODIES, saved.worn.body),
      icing: last(ICINGS, saved.worn.icing),
      topping: last(TOPPINGS, saved.worn.topping),
      trail: last(TRAILS, saved.worn.trail),
    };
  }

  get outfit(): Readonly<Outfit> {
    return this.worn;
  }

  /** The outfit with one thing changed, to try it on. */
  tryOn(item: AnyCosmetic): Outfit {
    return { ...this.worn, [item.slot]: item };
  }

  owns({ id, unlock }: AnyCosmetic): boolean {
    if (unlock.by === "start" || this.bought.has(id)) return true;
    if (unlock.by === "coins") return false;
    return unlock.by === "secret" ? this.knows(id) : this.countOf(unlock.by) >= unlock.count;
  }

  /** The looks that the player has won. */
  get trophies(): AnyCosmetic[] {
    return PRIZES.filter((item) => this.owns(item));
  }

  /** The next look to win with medals, crumbs or cups, and how many it takes. */
  nextPrize(trophy: Trophy): { look: AnyCosmetic; count: number } | null {
    const prizes = PRIZES.flatMap((look) => (look.unlock.by === trophy && !this.owns(look) ? [{ look, count: look.unlock.count }] : []));
    return prizes.sort((a, b) => a.count - b.count)[0] ?? null;
  }

  isWorn(item: AnyCosmetic): boolean {
    return this.worn[item.slot].id === item.id;
  }

  /** Returns false when it is still locked. */
  wear(item: AnyCosmetic): boolean {
    if (!this.owns(item)) return false;
    Object.assign(this.worn, { [item.slot]: item });
    return true;
  }

  add(item: AnyCosmetic): void {
    this.bought.add(item.id);
  }

  toJSON(): WardrobeSave {
    const { body, icing, topping, trail } = this.worn;
    return { bought: [...this.bought], worn: { body: body.id, icing: icing.id, topping: topping.id, trail: trail.id } };
  }
}
