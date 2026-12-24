import { seededRandom } from "../seededRandom";

const SVG = "http://www.w3.org/2000/svg";
const STEP = 3; // px between points of the outline

/** Icing that runs down from the top edge of a panel. */
export class IcingEdge {
  readonly element: SVGSVGElement;
  private readonly body: SVGPathElement;
  private readonly gloss: SVGPathElement;

  /**
   * @param base how deep the icing is everywhere, px
   * @param longest how far the longest drip hangs below that, px
   */
  constructor(
    private readonly base: number,
    private readonly longest: number,
    private readonly seed: number,
  ) {
    this.element = document.createElementNS(SVG, "svg");
    this.element.classList.add("icing-edge");
    this.element.setAttribute("aria-hidden", "true");
    this.element.style.height = `${this.height}px`;
    this.body = this.element.appendChild(document.createElementNS(SVG, "path"));
    this.gloss = this.element.appendChild(document.createElementNS(SVG, "path"));
    this.gloss.classList.add("gloss");
    new ResizeObserver(([entry]) => this.draw(entry!.contentRect.width)).observe(this.element);
  }

  private get height(): number {
    return this.base + this.longest + 14;
  }

  private draw(width: number): void {
    if (width < 1) return;
    const outline = this.outline(width);
    this.element.setAttribute("viewBox", `0 0 ${width} ${this.height}`);
    const points = outline.map((y, i) => `${i * STEP},${y.toFixed(1)}`);
    this.body.setAttribute("d", `M0,-40 L0,${outline[0]!.toFixed(1)} L${points.join(" L")} L${width},${outline[outline.length - 1]!.toFixed(1)} L${width},-40 Z`);
    this.gloss.setAttribute("d", this.shine(outline));
  }

  /** Lower edge of the icing: round drips that melt into each other. */
  private outline(width: number): number[] {
    const random = seededRandom(this.seed);
    const drips: { at: number; half: number; length: number }[] = [];
    for (let x = -10; x < width + 30; ) {
      const half = 13 + random() * 13;
      drips.push({ at: x + half, half, length: this.longest * (0.16 + 0.84 * random() ** 1.7) });
      x += half * 2 + random() * 9;
    }
    const softness = 3.4;
    return Array.from({ length: Math.floor(width / STEP) + 1 }, (_, i) => {
      let sum = 1;
      for (const { at, half, length } of drips) {
        const away = Math.abs(i * STEP - at) / half;
        if (away < 1) sum += Math.exp((length * (1 - away ** 2.7) ** 0.62) / softness) - 1;
      }
      return this.base + softness * Math.log(sum);
    });
  }

  /** Light on the left side of the longer drips. */
  private shine(outline: number[]): string {
    const strokes: string[] = [];
    for (let i = 3; i < outline.length - 3; i++) {
      const y = outline[i]!;
      const isTip = y > outline[i - 1]! && y >= outline[i + 1]! && y > this.base + this.longest * 0.3;
      if (!isTip) continue;
      const x = i * STEP - 6;
      strokes.push(`M${x},${(y - 9).toFixed(1)} L${x},${Math.max(this.base * 0.7, y - 9 - (y - this.base) * 0.55).toFixed(1)}`);
    }
    return strokes.join(" ");
  }
}
