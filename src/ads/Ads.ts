/** Shows ads, or pretends to, or does not. The game never knows which one it has. */
export interface Ads {
  /** An ad that pays is ready to be shown. */
  readonly canReward: boolean;
  /** Loads the ads that are missing. Can be called after every run. Never throws. */
  open(): Promise<void>;
  /** In some countries the player may change the answer about ads later. */
  readonly hasChoices: boolean;
  showChoices(): Promise<void>;
  /** An ad that the player asked for. True when it was watched to the end. */
  showReward(): Promise<boolean>;
  /** An ad between two runs. Resolves when the player is back, also when there was none. */
  showBreak(): Promise<void>;
}

/** Websites, and every iPhone build without an ad account. */
export class NoAds implements Ads {
  readonly canReward = false;
  readonly hasChoices = false;

  async open(): Promise<void> {}

  async showReward(): Promise<boolean> {
    return false;
  }

  async showBreak(): Promise<void> {}

  async showChoices(): Promise<void> {}
}

/** A pink page that stands in for an ad, to try everything out without an account. */
export class PretendAds implements Ads {
  readonly canReward = true;
  readonly hasChoices = false;

  constructor(private readonly root: HTMLElement) {}

  async open(): Promise<void> {}

  async showReward(): Promise<boolean> {
    await this.show("Pretend ad. A real one would pay you about one cent", 2600);
    return true;
  }

  async showBreak(): Promise<void> {
    await this.show("Pretend ad between two runs", 1600);
  }

  async showChoices(): Promise<void> {}

  private async show(text: string, milliseconds: number): Promise<void> {
    const page = document.createElement("div");
    page.className = "pretend-ad";
    page.setAttribute("role", "status");
    page.textContent = text;
    this.root.append(page);
    await new Promise((resolve) => setTimeout(resolve, milliseconds));
    page.remove();
  }
}
