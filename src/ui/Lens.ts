import { seededRandom } from "../seededRandom";

interface Drop {
  x: number;
  y: number;
  size: number;
  /** Shares of the height per second. */
  speed: number;
}

const COUNT = 26;

/** Raindrops that run down the lens of the camera. They are in the way, and that is the idea. */
export class Lens {
  private readonly canvas = document.createElement("canvas");
  private readonly random = seededRandom(17);
  private readonly drops: Drop[] = [];

  constructor(parent: HTMLElement) {
    this.canvas.className = "lens";
    this.canvas.hidden = true;
    parent.prepend(this.canvas);
    for (let i = 0; i < COUNT; i++) this.drops.push(this.drop(this.random()));
  }

  /** @param speed how fast the donut is, m/s. The wind drives the drops */
  update(dt: number, isRaining: boolean, speed: number): void {
    this.canvas.hidden = !isRaining;
    if (!isRaining) return;
    const [width, height] = [Math.round(window.innerWidth / 2), Math.round(window.innerHeight / 2)];
    if (this.canvas.width !== width || this.canvas.height !== height) Object.assign(this.canvas, { width, height });
    const pen = this.canvas.getContext("2d")!;
    pen.clearRect(0, 0, width, height);
    for (const [i, drop] of this.drops.entries()) {
      drop.y += drop.speed * dt * (0.4 + speed / 30);
      if (drop.y > 1.1) this.drops[i] = this.drop(-0.1);
      else Lens.paint(pen, drop.x * width, drop.y * height, drop.size * Math.min(width, height));
    }
  }

  private drop(y: number): Drop {
    const { random } = this;
    return { x: random(), y, size: 0.012 + 0.05 * random() ** 2.4, speed: 0.05 + random() * 0.4 };
  }

  private static paint(pen: CanvasRenderingContext2D, x: number, y: number, r: number): void {
    const glass = pen.createRadialGradient(x - r * 0.25, y - r * 0.35, r * 0.1, x, y, r);
    glass.addColorStop(0, "rgb(255 255 255 / .3)");
    glass.addColorStop(0.55, "rgb(190 205 222 / .2)");
    glass.addColorStop(0.92, "rgb(40 52 68 / .4)");
    glass.addColorStop(1, "rgb(40 52 68 / 0)");
    pen.fillStyle = glass;
    pen.beginPath();
    pen.ellipse(x, y, r * 0.86, r, 0, 0, Math.PI * 2);
    pen.fill();
    pen.fillStyle = "rgb(255 255 255 / .75)";
    pen.beginPath();
    pen.arc(x - r * 0.3, y - r * 0.42, r * 0.13, 0, Math.PI * 2);
    pen.fill();
  }
}
