import type { Racer } from "../game/ghosts/Racer";
import type { TapeMark } from "../game/ghosts/RunTape";
import type { Run } from "../game/Run";
import { thousands } from "../numbers";
import type { GameActions } from "./GameUi";
import { POWER_UP_TINTS } from "../looks/powerUpTints";
import { ICONS, POWER_ICONS } from "./icons";
import { COIN, Panel } from "./Panel";

const MOST_FLOATS = 3;
/** km/h gained or lost per second before the arrow shows it. */
const FEELS_FASTER = 3;

/** Numbers and buttons you see while the donut rolls. */
export class Hud extends Panel {
  private noteTimer = 0;
  private lastFactor = 1;
  private lastSpeed = 0;
  /** Stands before the metres, such as "Stop 3". */
  place = "";
  private racers: readonly Racer[] = [];
  private readonly mark: TapeMark = { s: 0, x: 0, lift: 0 };
  /** Smoothed change of the speed, km/h per second. */
  private trend = 0;

  constructor(parent: HTMLElement, actions: GameActions) {
    super(
      parent,
      "section",
      "hud",
      `<p class="speed"><b>0</b><i></i><span>km/h</span></p>
       <ul class="powers"></ul>
       <p class="score"><b>0</b></p>
       <p class="picked">${COIN}<b>0</b></p>
       <div class="track"><span></span><i></i></div>
       <p class="metres"><span></span><b>0</b> m</p>
       <p class="goal" hidden><b></b> to <span></span></p>
       <div class="combo" hidden><b></b><i></i></div>
       <p class="note" role="status"></p>
       <div class="actions">
         <button class="round big" data-hop aria-label="Jump">${ICONS.hop}</button>
         <button class="round big" data-fizz aria-label="Fire the soda">${ICONS.burst}<b></b></button>
       </div>
       <div class="floats" aria-hidden="true"></div>`,
    );
    for (const [selector, action] of [["[data-hop]", actions.hop], ["[data-fizz]", actions.fizz]] as const) {
      // React when the finger lands. A click would come too late to dodge a car.
      this.find(selector).addEventListener("pointerdown", (event) => {
        event.preventDefault();
        action();
      });
    }
  }

  update(run: Run, dt: number): void {
    this.write(".score b", thousands(run.score));
    this.write(".metres span", this.place);
    this.write(".metres b", String(Math.floor(run.distance)));
    this.showSpeed(run, dt);
    this.showPowers(run);
    this.write(".picked b", String(run.pickedCoins));
    this.find(".track i").style.left = `${(run.progress * 100).toFixed(1)}%`;
    this.showRacers(run);
    this.showCombo(run.sheet.multiplier, run.sheet.comboLeft);

    const hop = this.find<HTMLButtonElement>("[data-hop]");
    hop.hidden = run.reachedCup;
    hop.classList.toggle("now", run.canClearHole && run.hop.charge >= 1);
    hop.style.setProperty("--charge", run.hop.charge.toFixed(2));
    hop.classList.toggle("ready", run.hop.charge >= 1);
    const fizz = this.find<HTMLButtonElement>("[data-fizz]");
    fizz.hidden = run.spec.fizzCharges === 0 || run.reachedCup;
    fizz.classList.toggle("ready", run.fizz.charges > 0);
    this.write("[data-fizz] b", String(run.fizz.charges));
  }

  /** One dot on the track for everybody who rolls along. */
  follow(racers: readonly Racer[]): void {
    this.racers = racers;
    this.find(".track span").innerHTML = racers.map(({ medal }) => `<u class="${medal ?? "own"}"></u>`).join("");
  }

  /** The next score to pass, and how much is missing. */
  set goal(goal: { name: string; points: number } | null) {
    this.find(".goal").hidden = goal === null;
    if (!goal) return;
    this.write(".goal b", thousands(Math.max(0, goal.points)));
    this.write(".goal span", goal.name);
  }

  private showRacers({ poseSeconds, level: { plan } }: Run): void {
    const dots = this.find(".track span").children as HTMLCollectionOf<HTMLElement>;
    this.racers.forEach(({ tape }, i) => {
      const { s } = tape.readAt(poseSeconds, this.mark);
      dots[i]!.style.left = `${(Math.min(1, Math.max(0, s / plan.length)) * 100).toFixed(1)}%`;
    });
  }

  /** A short message in the middle of the screen. */
  say(text: string, seconds = 2.6): void {
    this.write(".note", text);
    this.find(".note").classList.add("on");
    window.clearTimeout(this.noteTimer);
    this.noteTimer = window.setTimeout(() => this.find(".note").classList.remove("on"), seconds * 1000);
  }

  /** Text that pops up and fades, such as "+40". New ones push the old ones up. */
  float(text: string): void {
    const floats = this.find(".floats");
    const element = document.createElement("span");
    element.textContent = text;
    element.addEventListener("animationend", () => element.remove());
    floats.append(element);
    if (floats.childElementCount > MOST_FLOATS) floats.firstElementChild!.remove();
  }

  /** Takes all messages away. */
  clear(): void {
    window.clearTimeout(this.noteTimer);
    this.find(".note").classList.remove("on");
    this.find(".floats").replaceChildren();
  }

  override close(): void {
    super.close();
    this.clear();
    this.find(".powers").replaceChildren();
    this.lastSpeed = this.trend = 0;
  }

  /** The number, and an arrow: up while the donut gets faster, down while it slows. */
  private showSpeed(run: Run, dt: number): void {
    const speed = run.speed * 3.6;
    if (dt > 0) this.trend += ((speed - this.lastSpeed) / dt - this.trend) * Math.min(1, dt * 5);
    this.lastSpeed = speed;
    this.write(".speed b", String(Math.round(speed)));
    const { classList } = this.find(".speed");
    classList.toggle("up", this.trend > FEELS_FASTER);
    classList.toggle("down", this.trend < -FEELS_FASTER);
    classList.toggle("iced", run.isOnIcing);
    classList.toggle("hot", run.turbo.isBurning || run.fizz.isBurning);
  }

  /** One round chip for each power-up that works. Its ring runs out. */
  private showPowers({ powers }: Run): void {
    const list = this.find(".powers");
    const { running } = powers;
    for (const chip of [...list.children] as HTMLElement[]) {
      if (!running.some(({ powerUp }) => powerUp.kind === chip.dataset.kind)) chip.remove();
    }
    for (const { powerUp, left } of running) {
      let chip = list.querySelector<HTMLElement>(`[data-kind="${powerUp.kind}"]`);
      if (!chip) {
        chip = document.createElement("li");
        chip.dataset.kind = powerUp.kind;
        chip.style.setProperty("--tint", POWER_UP_TINTS[powerUp.kind]);
        chip.innerHTML = POWER_ICONS[powerUp.kind];
        list.append(chip);
      }
      chip.style.setProperty("--left", left.toFixed(3));
      chip.classList.toggle("ending", left < 0.25);
    }
  }

  private showCombo(factor: number, left: number): void {
    const combo = this.find(".combo");
    combo.hidden = factor < 2;
    if (factor < 2) {
      this.lastFactor = 1;
      return;
    }
    combo.style.setProperty("--left", left.toFixed(2));
    this.write(".combo b", `${factor}x`);
    if (factor > this.lastFactor) {
      combo.classList.remove("up");
      void combo.offsetWidth; // starts the animation again
      combo.classList.add("up");
    }
    this.lastFactor = factor;
  }
}
