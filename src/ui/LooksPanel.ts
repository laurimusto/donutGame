import { BODIES } from "../looks/bodies";
import { ICINGS, TOPPINGS, TRAILS } from "../looks/catalogue";
import type { AnyCosmetic, Slot, Trophy } from "../looks/Cosmetic";
import { thousands } from "../numbers";
import type { GameActions, GameView } from "./GameUi";
import { COIN, Sheet } from "./Panel";
import { Swatch } from "./Swatch";

const TABS: readonly { slot: Slot; label: string; items: readonly AnyCosmetic[] }[] = [
  { slot: "body", label: "Pastry", items: BODIES },
  { slot: "icing", label: "Icing", items: ICINGS },
  { slot: "topping", label: "Toppings", items: TOPPINGS },
  { slot: "trail", label: "Trails", items: TRAILS },
];

/** What a look costs that you cannot buy: short on its tile, longer on the button. */
const TROPHIES: Record<Trophy, { tile: (count: number) => string; button: (count: number) => string }> = {
  medals: { tile: (count) => `${count} medals`, button: (count) => `Win ${count} medals` },
  crumbs: { tile: (count) => `${count} crumbs`, button: (count) => `Find ${count} golden crumbs` },
  cups: { tile: (count) => `${count} trip cups`, button: (count) => `${count} cups on one trip` },
};

/** Pastries, icing, toppings and trails. Tap one to try it on, then buy it with coins. */
export class LooksPanel extends Sheet {
  private slot: Slot = "body";
  private chosen: AnyCosmetic | null = null;
  private view: GameView | null = null;

  constructor(parent: HTMLElement, actions: GameActions) {
    super(
      parent,
      "looks",
      { depth: 58, drips: 26, seed: 83 },
      `<header><h2>Looks</h2><button class="purse" data-shop aria-label="Get coins">${COIN}<b></b><i class="plus"></i></button></header>
       <div class="tabs" role="tablist">${TABS.map(({ slot, label }) => `<button role="tab" data-tab="${slot}">${label}</button>`).join("")}</div>
       ${TABS.map(({ slot, items }) => `<div class="grid scroll" data-grid="${slot}">${items.map((item) => LooksPanel.tile(item)).join("")}</div>`).join("")}
       <p class="trade"></p>
       <footer><button class="btn" data-leave>Roll</button><button class="btn plain" data-take></button></footer>`,
    );
    this.onTap("[data-shop]", actions.openShop);
    this.onTap("[data-leave]", actions.roll);
    this.onTap("[data-take]", () => this.chosen && actions.takeLook(this.chosen));
    for (const { slot, items } of TABS) {
      this.onTap(`[data-tab="${slot}"]`, () => this.turnTo(slot));
      for (const item of items) this.onTap(`#look-${item.id}-${slot}`, () => actions.tryLook(item));
    }
  }

  refresh(view: GameView, trying: AnyCosmetic | null): void {
    this.view = view;
    const { profile, till } = view;
    const { wardrobe } = profile;
    this.chosen = trying;
    this.write(".purse b", thousands(profile.coins));
    for (const { slot, items } of TABS) {
      const tab = this.find(`[data-tab="${slot}"]`);
      tab.setAttribute("aria-selected", String(slot === this.slot));
      this.find(`[data-grid="${slot}"]`).hidden = slot !== this.slot;
      for (const item of items) {
        const tile = this.find(`#look-${item.id}-${slot}`);
        const isOwned = wardrobe.owns(item);
        tile.classList.toggle("worn", wardrobe.isWorn(item));
        tile.classList.toggle("trying", item === trying);
        tile.classList.toggle("locked", !isOwned);
        const isSecret = !isOwned && item.unlock.by === "secret";
        tile.classList.toggle("secret", isSecret);
        this.write(`#look-${item.id}-${slot} b`, isSecret ? "? ? ?" : item.name);
        this.write(`#look-${item.id}-${slot} small`, isOwned ? (wardrobe.isWorn(item) ? "Worn" : "Yours") : LooksPanel.lockText(item));
      }
    }
    const body = trying?.slot === "body" ? trying : wardrobe.outfit.body;
    this.find(".trade").hidden = this.slot !== "body";
    const isHidden = body.unlock.by === "secret" && !wardrobe.owns(body);
    this.write(".trade", isHidden ? "Nobody talks about this one. A hint is below." : `${body.name}. ${body.good}. ${body.bad}.`);
    this.showButton(trying, profile.coins, till.valueOf.bind(till));
  }

  private showButton(trying: AnyCosmetic | null, coins: number, valueOf: (coins: number) => string | null): void {
    const button = this.find<HTMLButtonElement>("[data-take]");
    button.hidden = !trying;
    if (!trying) return;
    const { unlock } = trying;
    if (unlock.by === "coins") {
      const worth = valueOf(unlock.price);
      button.disabled = unlock.price > coins;
      button.innerHTML = `${COIN}${thousands(unlock.price)}${worth ? `<small>${worth}</small>` : ""}`;
    } else {
      button.disabled = true;
      button.textContent = unlock.by === "start" ? "" : unlock.by === "secret" ? unlock.hint : TROPHIES[unlock.by].button(unlock.count);
    }
  }

  private turnTo(slot: Slot): void {
    this.slot = slot;
    if (this.view) this.refresh(this.view, this.chosen?.slot === slot ? this.chosen : null);
  }

  private static lockText({ unlock }: AnyCosmetic): string {
    if (unlock.by === "coins") return thousands(unlock.price);
    if (unlock.by === "secret") return "Secret";
    return unlock.by === "start" ? "" : TROPHIES[unlock.by].tile(unlock.count);
  }

  private static tile(item: AnyCosmetic): string {
    return `<button id="look-${item.id}-${item.slot}" class="tile">${Swatch.of(item)}<b>${item.name}</b><small></small></button>`;
  }
}
