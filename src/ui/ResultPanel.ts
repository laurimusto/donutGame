import type { Advice } from "../game/Coach";
import type { RunReport, TripNews } from "../game/PlayerProfile";
import type { Run } from "../game/Run";
import { CHALLENGE_REWARD } from "../game/challenges";
import { SchoolOuting } from "../game/outings/SchoolOuting";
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

  constructor(parent: HTMLElement, actions: GameActions) {
    super(
      parent,
      "result",
      { depth: 74, drips: 28, seed: 31 },
      `<header>
         <h2></h2><span class="stamp" hidden></span>
         <button class="round share" data-share aria-label="Challenge a friend">${ICONS.share}</button>
       </header>
       <div class="body scroll">
         <p class="quip"></p>
         <p class="pay"><span>${COIN}<b></b></span></p>
         <div class="chase way"><p><span></span></p><div class="bar"><i></i></div></div>
         <div class="chase rival"><p><i></i><span></span></p><div class="bar"><i></i></div></div>
         <button class="fix" data-fix><span class="icon"></span><span><b></b><small></small></span><span class="price">${COIN}<b></b></span></button>
         <ul class="done"></ul>
         <button class="double" data-double>${ICONS.film}<span>Ad: get these coins again</span></button>
         <details class="more">
           <summary>Details</summary>
           <p class="facts"></p>
           <p class="earned"></p>
           <div class="losses" role="img"><i class="rolling"></i><i class="wind"></i><i class="sliding"></i><i class="crashes"></i></div>
           <p class="legend">${LOSSES.map(({ kind, label }) => `<span class="${kind}"><i></i>${label} <b></b></span>`).join("")}</p>
         </details>
       </div>
       <footer>
         <button class="btn" data-again>Roll again</button>
         <button class="btn plain" data-kitchen>Upgrades<i class="badge" hidden></i></button>
         <button class="btn plain" data-map>Streets</button>
       </footer>`,
    );
    this.onTap("[data-again]", actions.again);
    this.onTap("[data-kitchen]", actions.openKitchen);
    this.onTap("[data-map]", actions.openStreets);
    this.onTap("[data-double]", actions.watchAd);
    this.onTap("[data-fix]", () => this.mod && actions.upgrade(this.mod));
    this.find(".done").addEventListener("click", ({ target }) => {
      const street = (target as Element).closest<HTMLElement>(".opened")?.dataset.street;
      if (street) actions.travel(street);
    });
    this.onTap("[data-share]", () => {
      void actions.share(this.challenge).then((outcome) => outcome && this.answer(outcome === "sent" ? "Sent" : "Copied, now paste it"));
    });
  }

  /** @param extra a remark about the run, and whether an ad can double the coins */
  show(run: Run, report: RunReport, advice: Advice | null, { profile, outing }: GameView, extra: { quip: string; canDouble: boolean }): void {
    this.write(".quip", extra.quip);
    this.find("[data-double]").hidden = !extra.canDouble;
    const { trip } = report;
    const isTripOver = trip?.outcome === "over";
    const score = isTripOver ? trip.total : report.score;
    this.write("h2", thousands(score));
    if (trip) this.showDonuts(trip);
    else this.showStamp(report);
    // On a road trip everybody rolls the same donut, so there is nothing to upgrade.
    const isSchool = outing.id === SchoolOuting.ID;
    this.root.classList.toggle("on-trip", trip !== null || isSchool);
    const isEndless = run.level.plan.isEndless === true;
    const { isSettled } = profile.newcomer;
    this.find(".rival").hidden = isSchool || isEndless || !isSettled;
    this.find<HTMLDetailsElement>(".more").open = false;
    this.find(".more").hidden = isSchool || !isSettled;
    this.find("[data-kitchen]").hidden = trip !== null || isSchool;
    this.find("[data-map]").hidden = trip === null;
    this.write("[data-again]", isTripOver ? "New trip" : trip ? "Try again" : isSchool && run.reachedCup ? "Leave school" : "Roll again");
    const facts = [`${Math.floor(run.distance)} m`, `${run.sheet.bestMultiplier}x combo`, `${Math.round(run.topSpeed * 3.6)} km/h`];
    if (run.reachedCup) facts.push(`${run.seconds.toFixed(1)} s to the coffee`);
    this.write(".facts", isTripOver ? `The box is empty. ${trip.cups} ${trip.cups === 1 ? "cup" : "cups"} on this trip` : facts.join(", "));
    if (trip) this.showTrip(trip, run);
    else this.showChase(report, profile.atlas.after(outing.id)?.name ?? null, run.level.plan.medals[0]);
    if (isEndless) this.showRecord(run.distance, profile.scores.furthest(outing.id));
    else this.showWay(run);
    this.showLosses(run);
    this.showFix(advice, profile);

    const { pay } = report;
    const done = report.missions.map(({ text, reward }) => `<li><i></i><span>${text}</span><b>+${reward}</b></li>`);
    if (report.crumbs.fresh) done.push(`<li><i class="crumb on"></i><span>${report.crumbs.found} of 3 golden crumbs found here</span><b>+${pay.crumbs}</b></li>`);
    for (const { text } of report.challenges) done.push(`<li class="met"><i></i><span>Challenge: ${text}</span><b>+${CHALLENGE_REWARD}</b></li>`);
    if (report.time) {
      const gain = report.time.gain > 0 ? `${report.time.gain.toFixed(1)} s faster` : "Now beat it";
      done.push(`<li class="time"><i></i><span>Best time: ${report.time.seconds.toFixed(1)} s</span><b>${gain}</b></li>`);
    }
    for (const { cheer } of report.secrets) done.push(`<li class="secret"><i class="crumb on"></i><span>${cheer}</span><b>Yours</b></li>`);
    for (const { name } of report.looks.filter(({ unlock }) => unlock.by !== "secret")) done.push(`<li><i class="crumb on"></i><span>New look: ${name}</span><b>Yours</b></li>`);
    for (const { id, name } of report.opened) {
      done.push(`<li><button class="opened" data-street="${id}"><i></i><span>${name} is open</span><b>Go there</b></button></li>`);
    }
    this.find(".done").innerHTML = done.join("");

    const parts: string[] = [];
    if (pay.distance) parts.push(`${pay.distance} for distance`);
    if (pay.picked) parts.push(`${pay.picked} picked up`);
    if (pay.cup) parts.push(`${pay.cup} for the coffee`);
    if (pay.missions) parts.push(`${pay.missions} for missions`);
    if (pay.crumbs) parts.push(`${pay.crumbs} for golden crumbs`);
    if (pay.challenges) parts.push(`${pay.challenges} for challenges`);
    if (pay.daily) parts.push(`${pay.daily} daily bonus`);
    this.write(".pay b", `+${thousands(pay.total)}`);
    this.write(".earned", "Coins: " + parts.join(", ") + (pay.isDoubled ? ". Doubled" : ""));
    this.find("[data-kitchen] .badge").hidden = !profile.canBuySomething;

    this.challenge = `I scored ${thousands(score)} on ${outing.place} in Donut Downhill. Can you beat that?`;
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

  /** On a road trip the stamp counts donuts. */
  private showDonuts({ outcome, donuts, total, best }: TripNews): void {
    const stamp = this.find(".stamp");
    const isBest = outcome === "over" && total > best;
    stamp.hidden = false;
    stamp.className = `stamp ${isBest ? "gold" : ""}`;
    stamp.textContent = outcome === "again" ? `${donuts} ${donuts === 1 ? "donut" : "donuts"} left` : isBest ? "Best trip" : "Trip over";
  }

  /** How far it was to the cup, or to the best trip. */
  private showTrip({ outcome, total, best, stop }: TripNews, run: Run): void {
    const missing = Math.ceil(run.level.plan.length - run.distance);
    const isOver = outcome === "over";
    const toBest = total > best ? "Your best trip so far" : `${thousands(best - total)} points short of your best trip`;
    this.write(".rival span", isOver ? toBest : `Stop ${stop}: ${missing} m short of the cup`);
    this.find(".rival p i").className = "gold";
    this.find(".rival").style.setProperty("--share", (isOver ? Math.min(1, total / Math.max(1, best)) : run.progress).toFixed(3));
  }

  /** How close the player came to the next pastry on the list. */
  private showChase({ score, next, medals }: RunReport, opens: string | null, bronze: number): void {
    const isClosed = medals === 0 && opens !== null && score < bronze;
    this.write(".rival span", isClosed ? `${opens} opens in ${thousands(bronze - score)} points` : next ? `${thousands(next.score - score)} behind ${next.name}` : "You are first on this street");
    this.find(".rival p i").className = next?.medal ?? "gold";
    this.find(".rival").style.setProperty("--share", (isClosed ? score / bronze : next ? Math.min(1, score / next.score) : 1).toFixed(3));
  }

  /** Without an end, only the own record counts. */
  private showRecord(distance: number, furthest: number): void {
    const missing = Math.floor(furthest) - Math.floor(distance);
    this.write(".way span", missing > 0 ? `${thousands(missing)} m short of your record` : `${thousands(Math.floor(distance))} m, your furthest run`);
    this.find(".way").style.setProperty("--share", Math.min(1, distance / Math.max(1, furthest)).toFixed(3));
  }

  /** How much of the street is done. */
  private showWay({ progress, distance, reachedCup, level: { plan } }: Run): void {
    const missing = Math.max(1, Math.ceil(plan.length - distance));
    this.write(".way span", reachedCup ? "You made it" : progress > 0.8 ? `So close! ${missing} m` : `${missing} m to the coffee`);
    this.find(".way").style.setProperty("--share", (reachedCup ? 1 : progress).toFixed(3));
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
  private showFix(advice: Advice | null, profile: GameView["profile"]): void {
    const button = this.find<HTMLButtonElement>("[data-fix]");
    button.hidden = !advice;
    this.mod = advice?.mod ?? null;
    if (!advice) return;
    const { mod, text } = advice;
    const price = profile.loadout.nextPrice(mod) ?? 0;
    const missing = price - profile.coins;
    this.find(".fix .icon").innerHTML = ICONS[mod.id]!;
    this.write(".fix > span > b", text);
    this.write(".fix small", missing > 0 ? `${mod.title}: ${thousands(missing)} coins to go` : `${mod.title}, level\u00a0${profile.loadout.levelOf(mod) + 1}`);
    this.write(".fix .price b", thousands(price));
    // The card fills up with every run, until it can be paid.
    button.style.setProperty("--saved", `${Math.min(1, profile.coins / Math.max(1, price)) * 100}%`);
    button.disabled = !profile.canBuy(mod);
  }
}
