import { ICONS } from "./icons";
import { IcingEdge } from "./IcingEdge";
import { Panel } from "./Panel";

export interface TitleActions {
  openKitchen(): void;
  toggleSound(): boolean;
}

/** First screen: name, best run, and how to start. */
export class TitlePanel extends Panel {
  constructor(parent: HTMLElement, actions: TitleActions) {
    super(
      parent,
      "section",
      "title-panel",
      `<header><h1>Donut Downhill</h1></header>
       <button class="round sound" data-sound></button>
       <p class="best"></p>
       <div class="foot">
         <p class="hint"><span class="finger">${ICONS.finger}</span>Pull the donut back, then let go</p>
         <button class="btn plain" data-kitchen>Kitchen<i class="badge" hidden></i></button>
       </div>`,
    );
    this.find("header").prepend(new IcingEdge(74, 58, 12).element);
    this.onTap("[data-kitchen]", actions.openKitchen);
    this.onTap("[data-sound]", () => this.showSound(actions.toggleSound()));
  }

  update(best: number, canBuy: boolean, muted: boolean): void {
    this.write(".best", best > 0 ? `Best ${best} m` : "1000 m to the coffee");
    this.find(".badge").hidden = !canBuy;
    this.showSound(muted);
  }

  /** Hides the words while the player aims. */
  set isAiming(aiming: boolean) {
    this.root.classList.toggle("aiming", aiming);
  }

  private showSound(muted: boolean): void {
    const button = this.find("[data-sound]");
    button.innerHTML = muted ? ICONS.soundOff! : ICONS.soundOn!;
    button.setAttribute("aria-label", muted ? "Turn sound on" : "Turn sound off");
  }
}
