import type { GameActions, GameView } from "./GameUi";
import { COIN, Sheet } from "./Panel";
import type { Till } from "../shop/Till";
import { thousands } from "../numbers";

const ANSWERS = {
  bought: "",
  cancelled: "Nothing was charged",
  waiting: "Waiting for approval. It arrives by itself",
  failed: "That did not work. Nothing was charged",
} as const;

const NOTES: Record<Till["kind"], string> = {
  store: "You can also earn everything by rolling. Paid by Apple Account, one payment at a time.",
  test: "Test shop: everything works, but nothing is charged.",
  closed: "Coins are for sale in the iPhone app. Here you earn them by rolling.",
};

/** Things for real money. Prices in real money, no countdowns, no random boxes. */
export class ShopPanel extends Sheet {
  private timer = 0;
  private view: GameView | null = null;

  constructor(parent: HTMLElement, actions: GameActions) {
    super(
      parent,
      "shop",
      { depth: 58, drips: 26, seed: 97 },
      `<header><h2>Shop</h2><span class="purse">${COIN}<b></b></span></header>
       <div class="body scroll"><p class="lead"></p><ul></ul><button class="link" data-restore>Restore purchases</button></div>
       <footer><button class="btn" data-leave>Roll</button><button class="btn plain" data-kitchen>Upgrades</button></footer>
       <p class="toast" role="status"></p>`,
    );
    this.onTap("[data-leave]", actions.roll);
    this.onTap("[data-kitchen]", actions.openKitchen);
    this.onTap("[data-restore]", () => void this.restore());
    this.find("ul").addEventListener("click", (event) => {
      const button = (event.target as Element).closest<HTMLButtonElement>("button[data-id]");
      if (button) void this.buy(button);
    });
  }

  refresh(view: GameView): void {
    this.view = view;
    const { profile, till } = view;
    this.write(".purse b", thousands(profile.coins));
    this.write(".lead", NOTES[till.kind]);
    this.find("[data-restore]").hidden = till.kind !== "store";
    const products = till.kind === "closed" ? [] : till.products.filter((product) => product.isUseful(profile));
    this.find("ul").innerHTML = products
      .map((product) => {
        const id = product.id.slice(product.id.lastIndexOf(".") + 1);
        return `<li><i class="goods ${id}"></i><div><h3>${product.title}</h3><p>${product.describe(profile)}</p></div>
          <button class="price euro" data-id="${product.id}" ${till.canSell(product) ? "" : "disabled"}>${till.priceOf(product)}</button></li>`;
      })
      .join("");
  }

  /** A short message at the bottom of the sheet. */
  say(text: string): void {
    this.write(".toast", text);
    this.find(".toast").classList.toggle("on", text !== "");
    window.clearTimeout(this.timer);
    this.timer = window.setTimeout(() => this.find(".toast").classList.remove("on"), 2800);
  }

  private async buy(button: HTMLButtonElement): Promise<void> {
    const { till } = this.view!;
    const product = till.products.find(({ id }) => id === button.dataset.id);
    if (!product) return;
    button.disabled = true;
    const outcome = await till.buy(product);
    this.refresh(this.view!);
    if (outcome !== "bought") this.say(ANSWERS[outcome]);
  }

  private async restore(): Promise<void> {
    try {
      await this.view!.till.restore();
      this.refresh(this.view!);
      this.say("Your purchases are back");
    } catch {
      this.say("Apple did not answer. Try again later");
    }
  }
}
