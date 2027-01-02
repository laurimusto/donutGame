import { FEELS } from "../input/controls/ControlKit";
import { Tilt } from "../input/Tilt";
import type { ControlId } from "../input/controls/Control";
import type { GameActions, GameView } from "./GameUi";
import { ICONS } from "./icons";
import { Sheet } from "./Panel";

const IDS: readonly ControlId[] = ["swipe", "buttons", "tilt"];

/** How the player steers, and how much one move of the hand does. */
export class ControlsPanel extends Sheet {
  constructor(parent: HTMLElement, actions: GameActions) {
    super(
      parent,
      "controls",
      { depth: 58, drips: 26, seed: 41 },
      `<header><h2>Steering</h2></header>
       <div class="body scroll">
         <ul role="radiogroup" aria-label="How to steer">${IDS.map((id) => `<li><button class="way" role="radio" data-way="${id}"><i>${ICONS[id]}</i><b></b></button></li>`).join("")}</ul>
         <p class="about" role="status"></p>
         <div class="feel" role="radiogroup" aria-label="How quickly it answers">${FEELS.map(({ name }, i) => `<button role="radio" data-feel="${i}">${name}</button>`).join("")}</div>
         <p class="lead"><a href="https://laurimusto.github.io/donutGame/privacy.html" target="_blank" rel="noopener">Privacy</a> <button class="link" data-choices hidden>Ad choices</button></p>
       </div>
       <footer><button class="btn" data-leave>Done</button></footer>`,
    );
    this.onTap("[data-leave]", actions.roll);
    this.onTap("[data-choices]", actions.chooseAds);
    for (const id of IDS) this.onTap(`[data-way="${id}"]`, () => actions.steerBy(id));
    FEELS.forEach((_, i) => this.onTap(`[data-feel="${i}"]`, () => actions.setFeel(i)));
    this.find('[data-way="tilt"]').parentElement!.hidden = !Tilt.isPossible;
  }

  /** @param isRefused the phone did not allow tilting */
  refresh({ profile, controls, hasAdChoices }: GameView, isRefused = false): void {
    this.find("[data-choices]").hidden = !hasAdChoices;
    for (const { id, name } of controls.all) {
      this.write(`[data-way="${id}"] b`, name);
      this.mark(`[data-way="${id}"]`, profile.control === id);
    }
    const about = controls.all.find(({ id }) => id === profile.control)!.about;
    this.write(".about", isRefused ? "This phone or browser does not let the game feel the tilt." : about);
    FEELS.forEach((_, i) => this.mark(`[data-feel="${i}"]`, profile.feel === i));
  }

  private mark(selector: string, isOn: boolean): void {
    const button = this.find(selector);
    button.classList.toggle("on", isOn);
    button.setAttribute("aria-checked", String(isOn));
  }
}
