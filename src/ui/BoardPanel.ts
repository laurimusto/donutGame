import { Rivals } from "../game/Rivals";
import { DailyStreet } from "../level/streets/DailyStreet";
import { thousands } from "../numbers";
import type { GameActions, GameView } from "./GameUi";
import { Sheet } from "./Panel";

/** The highscore list of one street. */
export class BoardPanel extends Sheet {
  private showWorld: () => void = () => {};

  constructor(parent: HTMLElement, actions: GameActions) {
    super(
      parent,
      "board",
      { depth: 58, drips: 26, seed: 71 },
      `<header><h2></h2></header>
       <div class="body scroll"><p class="lead"></p><ol></ol></div>
       <footer><button class="btn" data-back>Streets</button><button class="btn plain" data-world>World list</button></footer>`,
    );
    this.onTap("[data-back]", actions.openStreets);
    this.onTap("[data-world]", () => this.showWorld());
  }

  refresh({ profile, daily, leaderboard }: GameView, street: string): void {
    const isDaily = street === DailyStreet.ID;
    const plan = isDaily ? daily.plan : profile.atlas.find(street)!;
    this.write("h2", isDaily ? "Daily Street" : plan.name);
    this.write(".lead", isDaily ? "Everyone rolls the same donut today. The list starts again at midnight UTC." : "Your five best runs against the pastries of the house.");
    this.find("ol").innerHTML = new Rivals(plan)
      .board(profile.scores.top(street))
      .map(({ place, name, score, medal, isPlayer }) =>
        `<li class="${isPlayer ? "you" : ""}"><b>${place}</b><i class="${medal ?? "none"}"></i><span>${name}</span><strong>${thousands(score)}</strong></li>`,
      )
      .join("");
    this.find("[data-world]").hidden = !leaderboard.isAvailable;
    this.showWorld = () => void leaderboard.show(street);
  }
}
