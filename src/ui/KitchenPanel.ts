import { MOD_CATALOGUE } from "../mods/catalogue";
import type { DonutMod } from "../mods/DonutMod";
import { thousands } from "../numbers";
import type { GameActions, GameView } from "./GameUi";
import { ICONS } from "./icons";
import { COIN, Sheet } from "./Panel";

/** All upgrades. Each card names the annoying thing it fixes and has ten levels. */
export class KitchenPanel extends Sheet {
  constructor(parent: HTMLElement, actions: GameActions) {
    super(
      parent,
      "kitchen",
      { depth: 58, drips: 26, seed: 47 },
      `<header><h2>Upgrades</h2><button class="purse" data-shop aria-label="Get coins">${COIN}<b></b><i class="plus"></i></button></header>
       <ul class="body scroll">${MOD_CATALOGUE.map((mod) => KitchenPanel.card(mod)).join("")}</ul>
       <footer><button class="btn" data-leave>Roll</button><button class="btn plain" data-shop-too>Shop</button></footer>`,
    );
    this.onTap("[data-leave]", actions.roll);
    this.onTap("[data-shop]", actions.openShop);
    this.onTap("[data-shop-too]", actions.openShop);
    for (const mod of MOD_CATALOGUE) this.onTap(`#mod-${mod.id} button`, () => actions.upgrade(mod));
  }

  private static card({ id, title, problem, fix, maxLevel }: DonutMod): string {
    return `<li id="mod-${id}">
      <span class="icon">${ICONS[id]}</span>
      <div><h3>${title}<em></em></h3><p><b>${problem}</b> ${fix}</p><p class="change"></p>
        <span class="stamps" role="img">${"<i></i>".repeat(maxLevel)}</span></div>
      <button class="price"><span>${COIN}<b></b></span><small></small></button>
    </li>`;
  }

  refresh({ profile, till }: GameView): void {
    const { loadout } = profile;
    this.write(".purse b", thousands(profile.coins));
    for (const mod of loadout.catalogue) {
      const card = `#mod-${mod.id}`;
      const level = loadout.levelOf(mod);
      const price = loadout.nextPrice(mod);
      const now = mod.read(loadout.build());
      const next = mod.read(loadout.build(mod));
      this.write(`${card} h3 em`, price === null ? "Top level" : `Level ${level}`);
      this.write(`${card} .change`, price === null ? now : `${now} → ${KitchenPanel.tail(now, next)}`);

      const stamps = this.find(`${card} .stamps`);
      stamps.setAttribute("aria-label", `Level ${level} of ${mod.maxLevel}`);
      [...stamps.children].forEach((stamp, i) => stamp.classList.toggle("on", i < level));

      const button = this.find<HTMLButtonElement>(`${card} button`);
      button.disabled = !profile.canBuy(mod);
      button.classList.toggle("full", price === null);
      button.setAttribute("aria-label", price === null ? `${mod.title} has the top level` : `${mod.title} level ${level + 1} for ${price} coins`);
      this.write(`${card} button b`, price === null ? "Done" : thousands(price));
      this.write(`${card} button small`, price === null ? "" : (till.valueOf(price) ?? ""));
    }
  }

  /** "Launch power 110%" → "120%": leaves out the words that stay the same. */
  private static tail(now: string, next: string): string {
    const [a, b] = [now.split(" "), next.split(" ")];
    let same = 0;
    while (same < b.length - 1 && a[same] === b[same]) same++;
    return b.slice(same).join(" ");
  }
}
