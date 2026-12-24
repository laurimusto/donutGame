import { thousands } from "../../../src/numbers";
import { IcingEdge } from "../../../src/ui/IcingEdge";

/** Words over the film: a hook at the start and a challenge at the end. */
export class EndCard {
  private readonly words = document.createElement("p");
  private readonly card = document.createElement("section");

  constructor(parent: HTMLElement) {
    this.words.className = "hook";
    this.card.className = "end-card";
    this.card.innerHTML = `<div><h1>Donut Downhill</h1></div><p class="points"></p><p class="where"></p><p class="dare">Can you beat that?</p>`;
    this.card.prepend(new IcingEdge(250, 90, 21).element);
    parent.append(this.words, this.card);
  }

  set hook(text: string) {
    if (this.words.textContent !== text) this.words.textContent = text;
  }

  open(score: number, street: string): void {
    this.card.querySelector(".points")!.textContent = thousands(score);
    this.card.querySelector(".where")!.textContent = `points on ${street}`;
    this.card.classList.add("on");
  }
}
