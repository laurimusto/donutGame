import type { Medal } from "../game/Rivals";
import { IcingEdge } from "./IcingEdge";

export const MEDALS: readonly Medal[] = ["bronze", "silver", "gold"];

export const COIN = `<i class="coin"></i>`;

/** Three little donuts, one for each medal. */
export const medalRow = (count: number) =>
  `<span class="medals" role="img" aria-label="${count} of 3 medals">${MEDALS.map((medal, i) => `<i class="${medal}${i < count ? " on" : ""}"></i>`).join("")}</span>`;

/** The golden crumbs of a street, the ones that are found shine. */
export const crumbRow = (found: ReadonlySet<number>) =>
  `<span class="crumbs" role="img" aria-label="${found.size} of 3 golden crumbs">${[0, 1, 2].map((i) => `<i class="crumb${found.has(i) ? " on" : ""}"></i>`).join("")}</span>`;

/** The box of a road trip: one ring for each donut that is left. */
export const donutRow = (left: number, of: number) =>
  `<span class="box" role="img" aria-label="${left} donuts left">${Array.from({ length: Math.max(left, of) }, (_, i) => `<i class="${i < left ? "on" : ""}"></i>`).join("")}</span>`;

/** A part of the screen that can be opened and closed. */
export abstract class Panel {
  readonly root: HTMLElement;

  protected constructor(parent: HTMLElement, tag: string, className: string, html: string) {
    this.root = document.createElement(tag);
    this.root.className = className;
    this.root.innerHTML = html;
    parent.append(this.root);
    this.close();
  }

  open(): void {
    this.root.classList.add("open");
    this.root.inert = false;
  }

  close(): void {
    this.root.classList.remove("open");
    this.root.inert = true;
  }

  /** Part of the screen height that this panel covers, 0..1. */
  get coverage(): number {
    return this.root.offsetHeight / window.innerHeight;
  }

  protected find<T extends Element = HTMLElement>(selector: string): T {
    const element = this.root.querySelector<T>(selector);
    if (!element) throw new Error(`Missing element: ${selector}`);
    return element;
  }

  protected onTap(selector: string, action: () => void): void {
    this.find(selector).addEventListener("click", action);
  }

  protected write(selector: string, text: string): void {
    const element = this.find(selector);
    if (element.textContent !== text) element.textContent = text;
  }
}

/** A sheet that slides up from below, with icing on its upper edge. */
export abstract class Sheet extends Panel {
  protected constructor(parent: HTMLElement, name: string, icing: { depth: number; drips: number; seed: number }, html: string) {
    super(parent, "section", `sheet ${name}`, html);
    this.root.prepend(new IcingEdge(icing.depth, icing.drips, icing.seed).element);
  }

  override open(): void {
    super.open();
    this.root.querySelector(".scroll")?.scrollTo({ top: 0 });
  }
}
