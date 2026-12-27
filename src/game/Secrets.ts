import type { RunFacts } from "./missions/Mission";

/** Something the game never talks about, until somebody finds it. */
export interface Secret {
  readonly id: string;
  /** What the game says when it is found. */
  readonly cheer: string;
  /** Found by rolling. Leave it out for something that is hidden on a screen. */
  readonly happens?: (run: RunFacts) => boolean;
}

export const SECRETS: readonly Secret[] = [
  { id: "tyre", cheer: "Secret: the Tyre. Technically also a ring" },
  { id: "bun", cheer: "Secret: the Vastlakukkel. Zero coins, all dignity", happens: (run) => run.reachedCup && run.coins === 0 },
  { id: "cheese", cheer: "Secret: the Cheese Wheel. The moon will not miss it", happens: (run) => run.street === "moon-cake" && run.crushed >= 3 },
  { id: "cosmic", cheer: "There is an end. The Infinity Donut is yours", happens: (run) => run.street === "endless" && run.reachedCup },
];

/** Keeps the secrets that the player has found. */
export class SecretDrawer {
  private readonly found: Set<string>;

  constructor(saved: readonly string[] = []) {
    this.found = new Set(saved.filter((id) => SECRETS.some((secret) => secret.id === id)));
  }

  has(id: string): boolean {
    return this.found.has(id);
  }

  get count(): number {
    return this.found.size;
  }

  /** Returns the secret when it is new. */
  open(id: string): Secret | null {
    const secret = SECRETS.find((one) => one.id === id);
    if (!secret || this.found.has(id)) return null;
    this.found.add(id);
    return secret;
  }

  /** The secrets that this run has uncovered. */
  review(run: RunFacts): Secret[] {
    return SECRETS.filter(({ id, happens }) => !this.found.has(id) && happens?.(run)).map(({ id }) => this.open(id)!);
  }

  toJSON(): string[] {
    return [...this.found];
  }
}
