import type { RunReward } from "../game/PlayerProfile";
import type { Run } from "../game/Run";
import type { EnergyLoss } from "../physics/EnergyLedger";
import { IcingEdge } from "./IcingEdge";
import { Panel } from "./Panel";

const LOSSES: readonly { kind: EnergyLoss; label: string; tip: string }[] = [
  { kind: "rolling", label: "Rolling", tip: "Soft dough bends as it rolls. Butter glaze and dense dough help most." },
  { kind: "wind", label: "Wind", tip: "You are fast enough to fight the wind. Dense dough pushes through it." },
  { kind: "sliding", label: "Sliding", tip: "Sliding and hard landings eat speed. Steer softly and stay on the pink icing." },
  { kind: "crashes", label: "Crashes", tip: "Crashes stopped you. Sprinkle studs turn harder, a jelly core hops over things." },
];

export interface ResultActions {
  rollAgain(): void;
  openKitchen(): void;
}

/** After the run: distance, coins, and what slowed the donut down. */
export class ResultPanel extends Panel {
  constructor(parent: HTMLElement, actions: ResultActions) {
    super(
      parent,
      "section",
      "sheet result",
      `<header><h2></h2><span class="stamp" hidden>New best</span></header>
       <div class="body">
         <h3>What slowed you down</h3>
         <dl>${LOSSES.map(({ kind, label }) => `<div class="loss ${kind}"><dt>${label}</dt><dd><i></i><b></b></dd></div>`).join("")}</dl>
         <p class="tip"></p>
         <p class="pay"><span><i class="coin"></i><b></b></span><small></small></p>
         <div class="buttons">
           <button class="btn" data-again>Roll again</button>
           <button class="btn plain" data-kitchen>Kitchen<i class="badge" hidden></i></button>
         </div>
       </div>`,
    );
    this.root.prepend(new IcingEdge(70, 30, 31).element);
    this.onTap("[data-again]", actions.rollAgain);
    this.onTap("[data-kitchen]", actions.openKitchen);
  }

  show(run: Run, reward: RunReward, canBuy: boolean): void {
    this.write("h2", run.reachedCup ? "Dunked!" : `${Math.floor(run.distance)} m`);
    this.find(".stamp").hidden = !reward.isBest;
    const { energy } = run.world;
    for (const { kind } of LOSSES) {
      const percent = Math.round(energy.share(kind) * 100);
      this.find(`.${kind} i`).style.width = `${percent}%`;
      this.write(`.${kind} b`, `${percent}%`);
    }
    this.write(".tip", LOSSES.find(({ kind }) => kind === energy.biggest)!.tip);

    const parts = [`${reward.distanceCoins} for distance`, `${reward.pickedCoins} picked up`];
    if (reward.cupCoins) parts.push(`${reward.cupCoins} for the coffee`);
    this.write(".pay b", `+${reward.distanceCoins + reward.pickedCoins + reward.cupCoins}`);
    this.write(".pay small", parts.join(", "));
    this.find(".badge").hidden = !canBuy;
    this.open();
  }
}
