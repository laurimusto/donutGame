import { MOD_CATALOGUE } from "../mods/catalogue";
import type { DonutMod, ModPart } from "../mods/DonutMod";
import { thousands } from "../numbers";
import type { GameActions, GameView } from "./GameUi";
import { ICONS } from "./icons";
import { COIN, Sheet } from "./Panel";

const TABS: readonly { part: ModPart; label: string }[] = [
  { part: "donut", label: "Donut" },
  { part: "slingshot", label: "Slingshot" },
];
const SHAPER = "pin";

/** All upgrades. Each card names the annoying thing it fixes and has fifteen levels. */
export class KitchenPanel extends Sheet {
  constructor(parent: HTMLElement, actions: GameActions) {
    super(
      parent,
      "kitchen",
      { depth: 58, drips: 26, seed: 47 },
      `<header><h2>Upgrades</h2><button class="purse" data-shop aria-label="Get coins">${COIN}<b></b><i class="plus"></i></button></header>
       <div class="tabs" role="tablist">${TABS.map(({ part, label }) => `<button role="tab" data-tab="${part}">${label}<i class="badge" hidden></i></button>`).join("")}</div>
       ${TABS.map(({ part }) => `<ul class="scroll" data-list="${part}">${KitchenPanel.modsOf(part).map((mod) => KitchenPanel.card(mod)).join("")}</ul>`).join("")}
       <footer><button class="btn" data-leave>Roll</button><button class="btn plain" data-shop-too>Shop</button></footer>`,
    );
    this.onTap("[data-leave]", actions.roll);
    this.onTap("[data-shop]", actions.openShop);
    this.onTap("[data-shop-too]", actions.openShop);
    this.onTap("[data-bench]", actions.openBench);
    for (const { part } of TABS) this.onTap(`[data-tab="${part}"]`, () => actions.turnKitchen(part));
    for (const mod of MOD_CATALOGUE) this.onTap(`#mod-${mod.id} .price`, () => actions.upgrade(mod));
  }

  refresh({ profile, till }: GameView, part: ModPart): void {
    const { loadout, newcomer } = profile;
    this.root.classList.toggle("plain", !newcomer.isSettled);
    this.find("[data-shop-too]").hidden = !newcomer.isSettled;
    this.find<HTMLButtonElement>("[data-shop]").disabled = !newcomer.isSettled;
    this.write(".purse b", thousands(profile.coins));
    for (const { part: tab } of TABS) {
      this.find(`[data-tab="${tab}"]`).setAttribute("aria-selected", String(tab === part));
      this.find(`[data-tab="${tab}"] .badge`).hidden = tab === part || !KitchenPanel.modsOf(tab).some((mod) => profile.canBuy(mod));
      this.find(`[data-list="${tab}"]`).hidden = tab !== part;
    }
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

      const button = this.find<HTMLButtonElement>(`${card} .price`);
      button.disabled = !profile.canBuy(mod);
      button.classList.toggle("full", price === null);
      button.setAttribute("aria-label", price === null ? `${mod.title} has the top level` : `${mod.title} level ${level + 1} for ${price} coins`);
      this.write(`${card} .price b`, price === null ? "Done" : thousands(price));
      this.write(`${card} .price small`, price === null ? "" : newcomer.isSettled ? (till.valueOf(price) ?? "") : "");
      if (mod.id === SHAPER) this.find("[data-bench]").hidden = level === 0;
    }
  }

  private static modsOf(part: ModPart): readonly DonutMod[] {
    return MOD_CATALOGUE.filter((mod) => mod.part === part);
  }

  private static card({ id, title, problem, maxLevel }: DonutMod): string {
    return `<li id="mod-${id}">
      <span class="icon">${ICONS[id]}</span>
      <div><h3>${title}<em></em></h3><p><b>${problem}</b></p><p class="change"></p>
        <span class="stamps" role="img">${"<i></i>".repeat(maxLevel)}</span>
        ${id === SHAPER ? `<button class="chip" data-bench>Shape it by hand</button>` : ""}</div>
      <button class="price"><span>${COIN}<b></b></span><small></small></button>
    </li>`;
  }

  /** "Launch power 110%" → "120%": leaves out the words that stay the same. */
  private static tail(now: string, next: string): string {
    const [a, b] = [now.split(" "), next.split(" ")];
    let same = 0;
    while (same < b.length - 1 && a[same] === b[same]) same++;
    return b.slice(same).join(" ");
  }
}
