import type { Advice } from "../game/Coach";
import type { RunReport } from "../game/PlayerProfile";
import type { Run } from "../game/Run";
import type { DonutMod } from "../mods/DonutMod";
import type { EnergyLoss } from "../physics/EnergyLedger";
import { thousands } from "../numbers";
import type { GameActions, GameView } from "./GameUi";
import { ICONS } from "./icons";
import { COIN, MEDALS, Sheet } from "./Panel";

const LOSSES: readonly { kind: EnergyLoss; label: string }[] = [
  { kind: "rolling", label: "Rolling" },
  { kind: "wind", label: "Wind" },
  { kind: "sliding", label: "Sliding" },
  { kind: "crashes", label: "Crashes" },
];

/** After the run: the score, who is next, what slowed the donut down, and the coins. */
export class ResultPanel extends Sheet {
  private mod: DonutMod | null = null;
  private challenge = "";
  private opened: string | null = null;

  constructor(parent: HTMLElement, actions: GameActions) {
    super(
      parent,
      "result",
      { depth: 74, drips: 28, seed: 31 },
      `<header>
         <h2></h2><span class="stamp" hidden></span>
         <button class="round share" data-share aria-label="Challenge a friend">${ICONS.share}</button>
       </header>
       <div class="body">
         <p class="facts"></p>
         <div class="chase"><p><i></i><span></span></p><div class="bar"><i></i></div></div>
         <div class="losses" role="img"><i class="rolling"></i><i class="wind"></i><i class="sliding"></i><i class="crashes"></i></div>
         <p class="legend">${LOSSES.map(({ kind, label }) => `<span class="${kind}"><i></i>${label} <b></b></span>`).join("")}</p>
         <button class="fix" data-fix><span class="icon"></span><span><b></b><small></small></span><span class="price">${COIN}<b></b></span></button>
         <ul class="done"></ul>
         <p class="pay"><span>${COIN}<b></b></span><small></small></p>
         <div class="buttons">
           <button class="btn" data-again>Roll again</button>
           <button class="btn plain" data-kitchen>Upgrades<i class="badge" hidden></i></button>
         </div>
       </div>`,
    );
    this.onTap("[data-again]", actions.roll);
    this.onTap("[data-kitchen]", actions.openKitchen);
    this.onTap("[data-fix]", () => this.mod && actions.upgrade(this.mod));
    this.find(".done").addEventListener("click", ({ target }) => {
      if (this.opened && (target as Element).closest(".opened")) actions.travel(this.opened);
    });
    this.onTap("[data-share]", () => {
      void actions.share(this.challenge).then((outcome) => outcome && this.answer(outcome === "sent" ? "Sent" : "Copied, now paste it"));
    });
  }

  show(run: Run, report: RunReport, advice: Advice | null, { profile, plan, isDaily, daily }: GameView): void {
    this.write("h2", thousands(report.score));
    this.showStamp(report);
    const facts = [`${Math.floor(run.distance)} m`, `${run.sheet.bestMultiplier}x combo`, `${Math.round(run.topSpeed * 3.6)} km/h`];
    if (run.reachedCup) facts.push(`${run.seconds.toFixed(1)} s to the coffee`);
    this.write(".facts", facts.join(", "));
    this.showChase(report);
    this.showLosses(run);
    this.showFix(advice, profile.canBuy.bind(profile), profile.loadout);

    const done = report.missions.map(({ text, reward }) => `<li><i></i><span>${text}</span><b>+${reward}</b></li>`);
    if (report.opened) done.push(`<li><button class="opened"><i></i><span>${report.opened.name} is open</span><b>Go there</b></button></li>`);
    this.opened = report.opened?.id ?? null;
    this.find(".done").innerHTML = done.join("");

    const { pay } = report;
    const parts = [`${pay.distance} for distance`, `${pay.picked} picked up`];
    if (pay.cup) parts.push(`${pay.cup} for the coffee`);
    if (pay.missions) parts.push(`${pay.missions} for missions`);
    if (pay.daily) parts.push(`${pay.daily} daily bonus`);
    this.write(".pay b", `+${thousands(pay.total)}`);
    this.write(".pay small", parts.join(", ") + (pay.isDoubled ? ". Doubled" : ""));
    this.find("[data-kitchen] .badge").hidden = !profile.canBuySomething;

    const where = isDaily ? `the Daily Street of ${daily.day}` : plan.name;
    this.challenge = `I scored ${thousands(report.score)} on ${where} in Donut Downhill. Can you beat that?`;
  }

  /** Says in the header what became of the challenge. */
  private answer(text: string): void {
    const stamp = this.find(".stamp");
    stamp.hidden = false;
    stamp.className = "stamp";
    stamp.textContent = text;
  }

  private showStamp(report: RunReport): void {
    const stamp = this.find(".stamp");
    const isNewMedal = report.medals > report.medalsBefore;
    stamp.hidden = !isNewMedal && !report.isBest;
    stamp.className = `stamp ${isNewMedal ? MEDALS[report.medals - 1] : ""}`;
    const name = MEDALS[report.medals - 1] ?? "";
    stamp.textContent = isNewMedal ? `${name[0]!.toUpperCase()}${name.slice(1)} medal` : "New best";
  }

  /** How close the player came to the next pastry on the list. */
  private showChase({ score, next }: RunReport): void {
    this.write(".chase span", next ? `${next.name} leads by ${thousands(next.score - score)} points` : "You are first on this street");
    this.find(".chase p i").className = next?.medal ?? "gold";
    this.find(".chase").style.setProperty("--share", (next ? Math.min(1, score / next.score) : 1).toFixed(3));
  }

  private showLosses({ world: { energy } }: Run): void {
    const parts = LOSSES.map(({ kind, label }) => ({ kind, label, percent: Math.round(energy.share(kind) * 100) }));
    for (const { kind, percent } of parts) {
      this.find(`.losses .${kind}`).style.flexGrow = String(percent);
      this.write(`.legend .${kind} b`, `${percent}%`);
    }
    this.find(".losses").setAttribute("aria-label", `What slowed you down: ${parts.map(({ label, percent }) => `${label} ${percent}%`).join(", ")}`);
  }

  /** The upgrade that would have helped, one tap away. */
  private showFix(advice: Advice | null, canBuy: (mod: DonutMod) => boolean, loadout: GameView["profile"]["loadout"]): void {
    const button = this.find<HTMLButtonElement>("[data-fix]");
    button.hidden = !advice;
    this.mod = advice?.mod ?? null;
    if (!advice) return;
    const { mod, text } = advice;
    const level = loadout.levelOf(mod);
    this.find(".fix .icon").innerHTML = ICONS[mod.id]!;
    this.write(".fix > span > b", text);
    this.write(".fix small", `${mod.title}, level\u00a0${level}\u00a0→\u00a0${level + 1}`);
    this.write(".fix .price b", thousands(loadout.nextPrice(mod) ?? 0));
    button.disabled = !canBuy(mod);
  }
}
