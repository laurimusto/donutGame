import type { Run } from "../game/Run";
import { ICONS } from "./icons";
import { Panel } from "./Panel";

export interface HudActions {
  hop(): void;
  fizz(): void;
}

/** Numbers and buttons you see while the donut rolls. */
export class Hud extends Panel {
  private noteTimer = 0;

  constructor(parent: HTMLElement, actions: HudActions) {
    super(
      parent,
      "section",
      "hud",
      `<p class="speed"><b>0</b> km/h</p>
       <p class="distance"><b>0</b> m</p>
       <p class="picked"><i class="coin"></i><b>0</b></p>
       <div class="track"><i></i></div>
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
    this.write(".distance b", String(Math.floor(run.distance)));
    this.write(".speed b", String(Math.round(run.speed * 3.6)));
    this.write(".picked b", String(run.pickedCoins));
    this.find(".track i").style.left = `${(run.progress * 100).toFixed(1)}%`;

    const hop = this.find<HTMLButtonElement>("[data-hop]");
    hop.hidden = !run.hop.isAvailable || run.reachedCup;
    hop.style.setProperty("--charge", run.hop.charge.toFixed(2));
    hop.classList.toggle("ready", run.hop.charge >= 1);
    const fizz = this.find<HTMLButtonElement>("[data-fizz]");
    fizz.hidden = run.spec.fizzCharges === 0 || run.reachedCup;
    fizz.classList.toggle("ready", run.fizz.charges > 0);
    this.write("[data-fizz] b", String(run.fizz.charges));
  }

  /** A short hint in the middle of the screen. */
  say(text: string, seconds = 2.6): void {
    this.write(".note", text);
    this.find(".note").classList.add("on");
    window.clearTimeout(this.noteTimer);
    this.noteTimer = window.setTimeout(() => this.find(".note").classList.remove("on"), seconds * 1000);
  }

  /** Text that jumps up and fades, such as "+3". */
  float(text: string): void {
    const element = document.createElement("span");
    element.textContent = text;
    element.style.left = `${46 + Math.random() * 12}%`;
    element.addEventListener("animationend", () => element.remove());
    this.find(".floats").append(element);
  }

  override close(): void {
    super.close();
    window.clearTimeout(this.noteTimer);
    this.root.querySelector(".note")?.classList.remove("on");
  }
}
