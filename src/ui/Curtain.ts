const RING_LENGTH = 276.5; // px, length of the loading ring

/** The pink screen with the donut, shown while something big is loading. */
export class Curtain {
  private readonly ring: SVGCircleElement;
  private readonly text: HTMLElement;

  constructor(private readonly root: HTMLElement) {
    this.ring = root.querySelector<SVGCircleElement>(".icing")!;
    this.text = root.querySelector("span")!;
  }

  /** 0..1. The donut gets its icing. */
  set progress(done: number) {
    this.ring.style.strokeDashoffset = String(RING_LENGTH * (1 - done));
  }

  /** Covers the screen. Resolves when the player really sees it. */
  async fall(text: string): Promise<void> {
    this.text.textContent = text;
    this.root.classList.remove("done");
    this.root.classList.add("busy");
    // Two frames: one to change the style, one to draw it.
    await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(resolve, 260))));
  }

  /** Shows a message long enough to read it. */
  async tell(text: string): Promise<void> {
    this.text.textContent = text;
    await new Promise((resolve) => setTimeout(resolve, 1900));
  }

  rise(): void {
    this.root.classList.add("done");
    window.setTimeout(() => this.root.classList.remove("busy"), 500);
  }

  fail(message: string): void {
    this.text.textContent = message;
  }
}
