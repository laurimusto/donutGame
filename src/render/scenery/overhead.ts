import { AdditiveBlending, CanvasTexture, Color, CylinderGeometry, Matrix4, MeshBasicMaterial, SphereGeometry, Vector3 } from "three";
import { FRONT, SceneryPart, type Site } from "./SceneryPart";

const IRON = new Color("#23352f");
const STRING = new Color("#4a4540");
const LANTERN = new Color("#fbf3d8");
const LIT = new Color(4, 2.7, 1.35);
const FLAG_EVERY = 71; // m

/** Street lamps, left and right by turns. At night they shine on the road. */
export class Lamps extends SceneryPart {
  build(site: Site): void {
    const { batch, materials, theme, level } = site;
    const post = new CylinderGeometry(0.045, 0.075, 3.6, 8).translate(0, 1.8, 0);
    const foot = new CylinderGeometry(0.1, 0.15, 0.55, 8).translate(0, 0.27, 0);
    const cap = new CylinderGeometry(0.03, 0.25, 0.17, 6);
    const light = new CylinderGeometry(0.19, 0.12, 0.36, 6);
    const pool = theme.lampsLit ? Lamps.poolMaterial() : null;
    for (let i = 0, s = -12; s < level.plan.length - 6; s += 23, i++) {
      const side = i % 2 ? 1 : -1;
      const writer = batch.at(s, materials.trim);
      const base = new Vector3(side * (FRONT - 0.32), this.height(site, s) + 0.12, -s);
      const at = (y: number) => new Matrix4().setPosition(base.x, base.y + y, base.z);
      writer.add(post, at(0), IRON);
      writer.add(foot, at(0), IRON);
      writer.add(cap, at(4.06), IRON);
      if (!pool) {
        writer.add(light, at(3.8), LANTERN);
        continue;
      }
      batch.at(s, materials.glow, false).add(light, at(3.8), LIT);
      this.shineOn(site, pool, side, s);
    }
  }

  /** A round spot of light that follows the road. */
  private shineOn(site: Site, pool: MeshBasicMaterial, side: number, s: number): void {
    const writer = site.batch.at(s, pool, false);
    const tint = new Color(1, 0.72, 0.38);
    const [half, middle] = [5.8, side * 5.2];
    const steps = 6;
    const p = (x: number, at: number) => new Vector3(x, site.level.placeAt(x, at).y + 0.02, -at);
    for (let i = 0; i < steps; i++) {
      const [a, b] = [i / steps, (i + 1) / steps];
      const [s0, s1] = [s - half + a * half * 2, s - half + b * half * 2];
      const [l, r] = [middle - half, middle + half];
      writer.quad([p(l, s0), p(r, s0), p(r, s1), p(l, s1)], tint, [[0, a], [1, a], [1, b], [0, b]]);
    }
  }

  private static poolMaterial(): MeshBasicMaterial {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 128;
    const pen = canvas.getContext("2d")!;
    const spot = pen.createRadialGradient(64, 64, 2, 64, 64, 64);
    spot.addColorStop(0, "rgba(255,255,255,0.62)");
    spot.addColorStop(0.45, "rgba(255,255,255,0.24)");
    spot.addColorStop(1, "rgba(255,255,255,0)");
    pen.fillStyle = spot;
    pen.fillRect(0, 0, 128, 128);
    return new MeshBasicMaterial({
      map: new CanvasTexture(canvas),
      vertexColors: true,
      transparent: true,
      blending: AdditiveBlending,
      fog: false,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    });
  }
}

/** Something that hangs on a string from house to house. */
abstract class Hanging extends SceneryPart {
  protected abstract readonly every: number;
  protected abstract hang(site: Site, s: number, at: (t: number) => Vector3): void;

  build(site: Site): void {
    for (let s = 34; s < site.level.plan.length - 20; s += this.every) {
      const [left, right, top] = [-FRONT, FRONT, this.height(site, s) + 5.9];
      const at = (t: number) =>
        new Vector3(left + (right - left) * t, top - 1.15 * 4 * t * (1 - t), -s - Math.sin(t * 9) * 0.05);
      this.hang(site, s, at);
    }
  }

  protected rope({ batch, materials }: Site, s: number, a: Vector3, b: Vector3): void {
    const middle = a.clone().lerp(b, 0.5);
    const tilt = Math.atan2(b.y - a.y, b.x - a.x);
    const matrix = new Matrix4().makeRotationZ(tilt).setPosition(middle);
    batch.at(s, materials.trim).box(new Vector3(a.distanceTo(b), 0.02, 0.02), matrix, STRING);
  }
}

/** Little flags. */
export class Bunting extends Hanging {
  protected readonly every = FLAG_EVERY;

  constructor(private readonly colours: readonly string[]) {
    super();
  }

  protected hang(site: Site, s: number, at: (t: number) => Vector3): void {
    const writer = site.batch.at(s, site.materials.trim);
    const parts = 26;
    for (let i = 0; i < parts; i++) {
      const [a, b] = [at(i / parts), at((i + 1) / parts)];
      this.rope(site, s, a, b);
      const colour = new Color(this.colours[i % this.colours.length]!);
      const tip = a.clone().lerp(b, 0.5).add(new Vector3(0, -0.46, (site.random() - 0.5) * 0.22));
      const [l, r] = [a.clone().lerp(b, 0.14), a.clone().lerp(b, 0.86)];
      writer.quad([tip, r, l, l.clone()], colour);
      writer.quad([tip.clone(), l.clone(), r.clone(), r.clone()], colour, undefined, [0.8, 0.8, 0.8, 0.8]);
    }
  }
}

/** Light bulbs in many colours. */
export class LightString extends Hanging {
  constructor(
    private readonly colours: readonly string[],
    private readonly power: number,
    protected readonly every = 44,
  ) {
    super();
  }

  protected hang(site: Site, s: number, at: (t: number) => Vector3): void {
    const glow = site.batch.at(s, site.materials.glow, false);
    const bulb = new SphereGeometry(0.085, 8, 6);
    const parts = 22;
    for (let i = 0; i < parts; i++) {
      const [a, b] = [at(i / parts), at((i + 1) / parts)];
      this.rope(site, s, a, b);
      const colour = new Color(this.colours[i % this.colours.length]!).multiplyScalar(this.power);
      glow.add(bulb, new Matrix4().setPosition(a.lerp(b, 0.5).add(new Vector3(0, -0.11, 0))), colour);
    }
  }
}

/** "300 m" on a board over the road. */
export class DistanceSigns extends SceneryPart {
  constructor(private readonly colour = "#b8335f") {
    super();
  }

  override words(length: number): readonly string[] {
    return Array.from({ length: Math.floor((length - 1) / 100) }, (_, i) => `${(i + 1) * 100} m`);
  }

  build(site: Site): void {
    this.words(site.level.plan.length).forEach((text, i) => this.sign(site, text, (i + 1) * 100));
  }

  private sign(site: Site, text: string, s: number): void {
    const { batch, materials, signs, theme } = site;
    const wood = batch.at(s, materials.trim);
    const frame = new Color(theme.fence);
    const y = this.height(site, s) + 5.1;
    wood.box(new Vector3(FRONT * 2, 0.035, 0.035), new Matrix4().setPosition(0, y + 0.72, -s), STRING);
    wood.box(new Vector3(2.9, 0.98, 0.07), new Matrix4().setPosition(0, y, -s), new Color(this.colour));
    wood.box(new Vector3(3.06, 1.14, 0.05), new Matrix4().setPosition(0, y, -s), frame);
    for (const x of [-1.1, 1.1]) wood.box(new Vector3(0.03, 0.24, 0.03), new Matrix4().setPosition(x, y + 0.62, -s), STRING);
    signs.hang(batch.at(s, signs.material, false), text, new Matrix4().setPosition(0, y, -s + 0.045), 0.86);
  }
}

/** Poles for the signs where there are no houses to hang them from. */
export class SignPoles extends SceneryPart {
  constructor(private readonly sides: readonly (1 | -1)[]) {
    super();
  }

  build(site: Site): void {
    const pole = new CylinderGeometry(0.07, 0.09, 6.2, 8).translate(0, 3.1, 0);
    const wood = new Color("#7b5a3e");
    for (let s = 100; s < site.level.plan.length; s += 100) {
      for (const side of this.sides) {
        const place = new Matrix4().setPosition(side * FRONT, this.height(site, s), -s);
        site.batch.at(s, site.materials.trim).add(pole, place, wood);
      }
    }
  }
}
