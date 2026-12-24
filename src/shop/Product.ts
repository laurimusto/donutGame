import type { PlayerProfile } from "../game/PlayerProfile";

/** Something you can buy with real money. To sell more, add a subclass. */
export abstract class Product {
  constructor(
    /** The same id has to exist in App Store Connect. */
    readonly id: string,
    readonly title: string,
    /** Planned price in euros. The App Store sends the real one, in the player's own currency. */
    readonly plannedPrice: number,
    /** Bought once and kept for good. Can be restored on a new phone. */
    readonly isPermanent: boolean,
  ) {}

  /** What the player gets, in one line. */
  abstract describe(profile: PlayerProfile): string;

  /** Gives the player what was paid for. */
  abstract deliver(profile: PlayerProfile): void;

  /** False when buying it would be useless or a bad deal. */
  abstract isUseful(profile: PlayerProfile): boolean;
}
