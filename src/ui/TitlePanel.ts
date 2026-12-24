import { DailyStreet } from "../level/streets/DailyStreet";
import { Rivals } from "../game/Rivals";
import { thousands } from "../numbers";
import type { GameActions, GameView } from "./GameUi";
import { ICONS } from "./icons";
import { IcingEdge } from "./IcingEdge";
import { medalRow, Panel } from "./Panel";

/** First screen: the street, the next one to beat, and how to start. */
export class TitlePanel extends Panel {
  constructor(parent: HTMLElement, actions: GameActions) {
    super(
      parent,
      "section",
      "title-panel",
      `<header><h1>Donut Downhill</h1></header>
       <button class="round sound" data-sound></button>
       <button class="street" data-streets>
         <b></b><span class="medal-slot"></span><small></small>
       </button>
       <ul class="goals" aria-label="Missions"></ul>
       <div class="power" aria-hidden="true"><i></i><b></b></div>
       <div class="foot">
         <p class="hint"><span class="finger">${ICONS.finger}</span>Pull the donut back, then let go</p>
         <nav>
           <button class="btn plain small" data-map>Streets<i class="badge" hidden></i></button>
           <button class="btn plain small" data-kitchen>Upgrades<i class="badge" hidden></i></button>
           <button class="btn plain small" data-looks>Looks</button>
         </nav>
       </div>`,
    );
    this.find("header").prepend(new IcingEdge(74, 58, 12).element);
    this.onTap("[data-streets]", actions.openStreets);
    this.onTap("[data-map]", actions.openStreets);
    this.onTap("[data-kitchen]", actions.openKitchen);
    this.onTap("[data-looks]", actions.openLooks);
    this.onTap("[data-sound]", () => this.showSound(actions.toggleSound()));
  }

  refresh({ profile, plan, daily, isDaily }: GameView): void {
    const best = profile.scores.best(plan.id);
    const rivals = new Rivals(plan);
    const next = rivals.after(best);
    this.write(".street b", isDaily ? "Daily Street" : plan.name);
    this.find(".medal-slot").innerHTML = medalRow(rivals.beatenBy(best));
    const goal = next ? `${next.name}: ${thousands(next.score)}` : "You beat everyone here";
    this.write(".street small", best ? `You: ${thousands(best)}\n${goal}` : isDaily ? "New street, same donut for everyone" : `Beat ${goal}`);

    // The very first screen stays empty, so nothing gets in the way of the donut.
    const missions = profile.runs > 0 ? profile.missions.open : [];
    this.find(".goals").innerHTML = missions
      .map(({ mission, share }) => `<li style="--share:${share.toFixed(3)}"><i></i><span>${mission.text}</span></li>`)
      .join("");
    this.find("[data-kitchen] .badge").hidden = !profile.canBuySomething;
    this.find("[data-map] .badge").hidden = profile.runs < 3 || profile.scores.best(DailyStreet.ID) > 0 || !profile.isDailyBonusOpen(daily.day);
    this.showSound(profile.muted);
  }

  /** How far the band is pulled, 0..1. Hides the words while the player aims. */
  set power(pull: number) {
    this.root.classList.toggle("aiming", pull > 0.04);
    this.find(".power").style.setProperty("--pull", pull.toFixed(3));
    this.write(".power b", pull >= 0.99 ? "Full power" : `${Math.round(pull * 100)}%`);
  }

  private showSound(muted: boolean): void {
    const button = this.find("[data-sound]");
    button.innerHTML = muted ? ICONS.soundOff! : ICONS.soundOn!;
    button.setAttribute("aria-label", muted ? "Turn sound on" : "Turn sound off");
  }
}
