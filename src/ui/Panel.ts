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
