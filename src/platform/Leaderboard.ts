import { Capacitor, registerPlugin } from "@capacitor/core";

/** Highscore lists with other people. */
export interface Leaderboard {
  /** False where there is no such list, such as on a website. */
  readonly isAvailable: boolean;
  signIn(): Promise<void>;
  submit(street: string, score: number): Promise<void>;
  show(street: string): Promise<void>;
}

/** For places without online lists. The player still has the own top five. */
export class NoLeaderboard implements Leaderboard {
  readonly isAvailable = false;
  async signIn(): Promise<void> {}
  async submit(): Promise<void> {}
  async show(): Promise<void> {}
}

interface GameCenterPlugin {
  signIn(): Promise<{ signedIn: boolean }>;
  submitScore(options: { leaderboard: string; value: number }): Promise<void>;
  show(options: { view: "leaderboards"; leaderboard: string }): Promise<void>;
}

/**
 * Apple's Game Center: free, no server, and Apple handles names and cheating.
 * The lists have to exist in App Store Connect with these ids.
 */
export class GameCenterLeaderboard implements Leaderboard {
  private readonly plugin = registerPlugin<GameCenterPlugin>("GameCenter");
  private isSignedIn = false;
  /** Best scores that could not be sent yet. */
  private readonly waiting = new Map<string, number>();

  static idOf(street: string): string {
    return `donutdownhill.score.${street.replaceAll("-", "_")}`;
  }

  get isAvailable(): boolean {
    return this.isSignedIn;
  }

  async signIn(): Promise<void> {
    try {
      this.isSignedIn = (await this.plugin.signIn()).signedIn;
    } catch {
      this.isSignedIn = false; // The player said no. The game works without it.
    }
    if (this.isSignedIn) for (const [street, score] of [...this.waiting]) await this.submit(street, score);
  }

  async submit(street: string, score: number): Promise<void> {
    this.waiting.set(street, Math.max(score, this.waiting.get(street) ?? 0));
    if (!this.isSignedIn) return;
    try {
      await this.plugin.submitScore({ leaderboard: GameCenterLeaderboard.idOf(street), value: this.waiting.get(street)! });
      this.waiting.delete(street);
    } catch {
      // No connection. The next good run sends it again.
    }
  }

  async show(street: string): Promise<void> {
    try {
      await this.plugin.show({ view: "leaderboards", leaderboard: GameCenterLeaderboard.idOf(street) });
    } catch {
      // Game Center is switched off in the settings of the phone.
    }
  }
}

export function createLeaderboard(): Leaderboard {
  return Capacitor.getPlatform() === "ios" ? new GameCenterLeaderboard() : new NoLeaderboard();
}
