import type { Run } from "../game/Run";
import { thousands } from "../numbers";
import type { GameActions } from "./GameUi";
import { ICONS } from "./icons";
import { COIN, Panel } from "./Panel";

const MOST_FLOATS = 3;

/** Numbers and buttons you see while the donut rolls. */
export class Hud extends Panel {
  private noteTimer = 0;
  private lastFactor = 1;

  constructor(parent: HTMLElement, actions: GameActions) {
    super(
      parent,
      "section",
      "hud",
      `<p class="speed"><b>0</b> km/h</p>
       <p class="score"><b>0</b></p>
       <p class="picked">${COIN}<b>0</b></p>
       <div class="track"><i></i></div>
       <p class="metres"><b>0</b> m</p>
       <div class="combo" hidden><b></b><i></i></div>
       <p class="note" role="status"></p>
       <div class="actions">
         <button class="round big" data-hop aria-label="Hop">${ICONS.hop}</button>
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

  update(run: Run): void {
    this.write(".score b", thousands(run.score));
    this.write(".metres b", String(Math.floor(run.distance)));
    this.write(".speed b", String(Math.round(run.speed * 3.6)));
    this.write(".picked b", String(run.pickedCoins));
    this.find(".track i").style.left = `${(run.progress * 100).toFixed(1)}%`;
    this.showCombo(run.sheet.multiplier, run.sheet.comboLeft);

    const hop = this.find<HTMLButtonElement>("[data-hop]");
    hop.hidden = !run.hop.isAvailable || run.reachedCup;
    hop.style.setProperty("--charge", run.hop.charge.toFixed(2));
    hop.classList.toggle("ready", run.hop.charge >= 1);
    const fizz = this.find<HTMLButtonElement>("[data-fizz]");
    fizz.hidden = run.spec.fizzCharges === 0 || run.reachedCup;
    fizz.classList.toggle("ready", run.fizz.charges > 0);
    this.write("[data-fizz] b", String(run.fizz.charges));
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
