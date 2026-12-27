import { seededRandom } from "../seededRandom";

interface Stain {
  x: number;
  y: number;
  size: number;
  /** How far it has run down, share of the height. */
  run: number;
  speed: number;
  /** Seconds until it hits the screen. */
  wait: number;
  bumps: readonly number[];
}

const COUNT = 15;
const LIFE = 2.8; // s
const FADE = 0.9; // s
const BUMPS = 11;

/** Coffee that splashed on the lens of the camera, runs down, and dries up. */
export class CoffeeStains {
  private readonly canvas = document.createElement("canvas");
  private readonly random = seededRandom(23);
  private stains: Stain[] = [];
  private age = LIFE;

  constructor(parent: HTMLElement) {
    this.canvas.className = "lens";
    this.canvas.hidden = true;
    parent.prepend(this.canvas);
  }

  splat(): void {
    this.age = 0;
    this.stains = Array.from({ length: COUNT }, () => this.stain());
  }

  update(dt: number): void {
    this.age += dt;
    this.canvas.hidden = this.age >= LIFE;
    if (this.canvas.hidden) return;
    const [width, height] = [window.innerWidth, window.innerHeight];
    if (this.canvas.width !== width || this.canvas.height !== height) Object.assign(this.canvas, { width, height });
    const pen = this.canvas.getContext("2d")!;
    pen.clearRect(0, 0, width, height);
    pen.globalAlpha = Math.min(1, (LIFE - this.age) / FADE);
    for (const stain of this.stains) {
      const since = this.age - stain.wait;
      if (since < 0) continue;
      stain.run += stain.speed * dt * Math.exp(-since * 0.9);
      this.paint(pen, stain, width, height, Math.min(1, 0.4 + since * 9));
    }
  }

  /** Most of them hit the edges, so the splash stays in sight. */
  private stain(): Stain {
    const { random } = this;
    const turn = random() * Math.PI * 2;
    const far = 0.32 + random() * 0.2;
    return {
      x: 0.5 + Math.cos(turn) * far,
      y: 0.46 + Math.sin(turn) * far,
      size: 0.022 + 0.06 * random() ** 1.8,
      run: 0,
      speed: 0.05 + random() * 0.16,
      wait: 0.12 + random() * 0.3,
      bumps: Array.from({ length: BUMPS }, () => 0.72 + random() * 0.5),
    };
  }

  private paint(pen: CanvasRenderingContext2D, { x, y, size, run, bumps }: Stain, width: number, height: number, grown: number): void {
    const r = size * Math.min(width, height * 0.7) * grown;
    const [cx, cy, end] = [x * width, y * height, run * height];
    pen.fillStyle = "rgb(84 44 20 / .86)";
    pen.beginPath();
    bumps.forEach((bump, i) => {
      const [a, b] = [i, i + 1].map((k) => (k / BUMPS) * Math.PI * 2) as [number, number];
      const next = bumps[(i + 1) % BUMPS]!;
      const middle = (a + b) / 2;
      if (i === 0) pen.moveTo(cx + r * bump, cy);
      pen.quadraticCurveTo(cx + Math.cos(middle) * r * 1.12, cy + Math.sin(middle) * r * 1.12, cx + Math.cos(b) * r * next, cy + Math.sin(b) * r * next);
    });
    pen.fill();
    // The drop that runs down.
    pen.beginPath();
    pen.roundRect?.(cx - r * 0.24, cy, r * 0.48, end + r * 0.7, r * 0.24);
    pen.fill();
    pen.beginPath();
    pen.arc(cx, cy + end + r * 0.6, r * 0.36, 0, Math.PI * 2);
    pen.fill();
    pen.fillStyle = "rgb(255 236 205 / .55)";
    pen.beginPath();
    pen.ellipse(cx - r * 0.32, cy - r * 0.36, r * 0.24, r * 0.13, -0.7, 0, Math.PI * 2);
    pen.fill();
  }
}
