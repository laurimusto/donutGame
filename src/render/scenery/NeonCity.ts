import { Color, ConeGeometry, Matrix4, Vector3 } from "three";
import { StreetSection } from "../../level/StreetSection";
import { FRONT, SceneryPart, type Site } from "./SceneryPart";

const NEON = ["#ff3fc8", "#36e6ff", "#a24dff", "#ffe14d", "#4dffa0"].map((hex) => new Color(hex).multiplyScalar(1.7));
const NIGHT = new Color("#1a1030");
/** Pixels of a creature from an old game. */
const INVADER = ["00100000100", "00010001000", "00111111100", "01101110110", "11111111111", "10111111101", "10100000101", "00011011000"];

/** Inside an old video game: a glowing grid, towers of light, and pixel creatures. */
export class NeonCity extends SceneryPart {
  build(site: Site): void {
    const { level, random } = site;
    this.grid(site);
    for (const side of [-1, 1] as const) {
      for (let s = -20; s < level.plan.length + 40; s += 10 + random() * 9) {
        const far = random();
        if (far < 0.75) this.tower(site, side * (FRONT + 4 + random() * 5), s, 7 + random() * 12);
        else this.pyramid(site, side * (FRONT + 7), s);
        this.tower(site, side * (32 + random() * 30), s, 16 + random() * 26);
      }
      for (let s = side > 0 ? 60 : 105; s < level.plan.length; s += 90) this.invader(site, side, s);
    }
    for (let s = 76; s < level.plan.length - 60; s += 118) this.arch(site, s, NEON[Math.round(s / 118) % NEON.length]!);
  }

  private spot(site: Site, x: number, s: number, up: number): Matrix4 {
    return new Matrix4().setPosition(x, this.height(site, s) + up, -s);
  }

  /** Lines on the ground and along both kerbs. */
  private grid(site: Site): void {
    const { level, batch, materials } = site;
    const [pink, blue] = [NEON[0]!.clone().multiplyScalar(0.55), NEON[1]!];
    const step = 4;
    for (let s = -30; s < level.plan.length + 40; s += step) {
      const glow = batch.at(s, materials.glow, false);
      const p = (x: number, at: number, up: number) => new Vector3(x, this.height(site, at) + up, -at);
      for (const side of [-1, 1]) {
        const edge = side * (StreetSection.ROAD + 0.14);
        glow.quad([p(edge - 0.06, s, 0.15), p(edge + 0.06, s, 0.15), p(edge + 0.06, s + step, 0.15), p(edge - 0.06, s + step, 0.15)], blue);
        for (const far of [11.5, 16, 21, 27, 34, 42]) glow.quad([p(side * far - 0.05, s, 0.16), p(side * far + 0.05, s, 0.16), p(side * far + 0.05, s + step, 0.16), p(side * far - 0.05, s + step, 0.16)], pink);
        const [l, r] = side > 0 ? [10.7, 46] : [-46, -10.7];
        glow.quad([p(l, s, 0.16), p(r, s, 0.16), p(r, s + 0.1, 0.16), p(l, s + 0.1, 0.16)], pink);
      }
    }
  }

  private tower(site: Site, x: number, s: number, high: number): void {
    const { batch, materials, random } = site;
    const [w, d] = [3 + random() * 3, 3 + random() * 3];
    batch.at(s, materials.trim).box(new Vector3(w, high, d), this.spot(site, x, s, high / 2), NIGHT);
    const glow = batch.at(s, materials.glow, false);
    const tint = this.pick(site, NEON);
    for (const a of [-1, 1]) for (const b of [-1, 1]) glow.box(new Vector3(0.08, high, 0.08), this.spot(site, x + (a * w) / 2, s - (b * d) / 2, high / 2), tint);
    const dim = tint.clone().multiplyScalar(0.5);
    for (let up = 1.6; up < high - 1; up += 1.5) if (random() < 0.7) glow.box(new Vector3(w * 0.8, 0.3, d + 0.04), this.spot(site, x, s, up), dim);
  }

  private pyramid(site: Site, x: number, s: number): void {
    const { batch, materials } = site;
    batch.at(s, materials.trim).add(new ConeGeometry(4, 5, 4), this.spot(site, x, s, 2.5), NIGHT);
    const glow = batch.at(s, materials.glow, false);
    for (let i = 0; i < 4; i++) glow.add(new ConeGeometry(4.04 - i, 0.1, 4, 1, true), this.spot(site, x, s, 0.1 + i * 1.25), NEON[(i + 1) % NEON.length]!);
  }

  private invader(site: Site, side: number, s: number): void {
    const glow = site.batch.at(s, site.materials.glow, false);
    const tint = NEON[Math.round(s / 45) % NEON.length]!;
    const dot = 0.34;
    INVADER.forEach((row, r) => [...row].forEach((bit, c) => {
      if (bit === "1") glow.box(new Vector3(dot * 0.94, dot * 0.94, dot * 0.94), this.spot(site, side * (FRONT + 1.6) + (c - 5) * dot * 0.8, s + (c - 5) * dot * 0.6 * side, 7.4 - r * dot), tint);
    }));
  }

  /** A frame of light over the road. */
  private arch(site: Site, s: number, tint: Color): void {
    const glow = site.batch.at(s, site.materials.glow, false);
    const [wide, high] = [8.4, 7.4];
    for (const side of [-1, 1]) glow.box(new Vector3(0.18, high, 0.18), this.spot(site, side * wide, s, high / 2), tint);
    glow.box(new Vector3(wide * 2, 0.18, 0.18), this.spot(site, 0, s, high), tint);
  }
}
