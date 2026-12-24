import type { PlayerProfile } from "../game/PlayerProfile";
import type { DonutMod } from "../mods/DonutMod";
import { ICONS } from "./icons";
import { IcingEdge } from "./IcingEdge";
import { Panel } from "./Panel";

export interface KitchenActions {
  buy(mod: DonutMod): void;
  leave(): void;
}

/** The shop. Each mod is a loyalty card: one donut stamp per level. */
export class KitchenPanel extends Panel {
  constructor(
    parent: HTMLElement,
    private readonly profile: PlayerProfile,
    actions: KitchenActions,
  ) {
    super(
      parent,
      "section",
      "sheet kitchen",
      `<header><h2>Kitchen</h2><span class="purse"><i class="coin"></i><b></b></span></header>
       <ul class="body">${profile.loadout.catalogue.map((mod) => KitchenPanel.card(mod)).join("")}</ul>
       <footer><button class="btn" data-leave>Roll</button></footer>`,
    );
    this.root.prepend(new IcingEdge(58, 26, 47).element);
    this.onTap("[data-leave]", actions.leave);
    for (const mod of profile.loadout.catalogue) {
      this.onTap(`#mod-${mod.id} button`, () => actions.buy(mod));
    }
  }

  private static card({ id, title, summary, maxLevel }: DonutMod): string {
    return `<li id="mod-${id}">
      <span class="icon">${ICONS[id]}</span>
      <div><h3>${title}</h3><p>${summary}</p><p class="change"></p>
        <span class="stamps" role="img">${"<i></i>".repeat(maxLevel)}</span></div>
      <button class="price"><i class="coin"></i><b></b></button>
    </li>`;
  }

  refresh(): void {
    const { profile } = this;
    this.write(".purse b", String(profile.coins));
    for (const mod of profile.loadout.catalogue) {
      const card = `#mod-${mod.id}`;
      const level = profile.loadout.levelOf(mod);
      const price = profile.loadout.nextPrice(mod);
      const now = mod.read(profile.loadout.build());
      const next = mod.read(profile.loadout.build(mod));
      this.write(`${card} .change`, `${mod.measure} ${price === null ? now : `${now} → ${next}`} ${mod.unit}`.trim());

      const stamps = this.find(`${card} .stamps`);
      stamps.setAttribute("aria-label", `Level ${level} of ${mod.maxLevel}`);
      [...stamps.children].forEach((stamp, i) => stamp.classList.toggle("on", i < level));

      const button = this.find<HTMLButtonElement>(`${card} button`);
      button.disabled = !profile.canBuy(mod);
      button.classList.toggle("full", price === null);
      button.setAttribute("aria-label", price === null ? `${mod.title} is full` : `Buy ${mod.title} for ${price} coins`);
      this.write(`${card} button b`, price === null ? "Full" : String(price));
    }
  }
}
