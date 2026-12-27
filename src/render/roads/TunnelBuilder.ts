import { Color, IcosahedronGeometry, Matrix4, Vector3 } from "three";
import type { Level } from "../../level/Level";
import { Tunnel } from "../../level/Tunnel";
import type { Materials } from "../Materials";
import type { StaticBatch } from "../StaticBatch";

const STEP = 3; // m
const AROUND = 18;
const [SPONGE, CREAM, CRUST] = [new Color("#c98246"), new Color("#fff3e2"), new Color("#7a431f")];
const [INSIDE, STRIPE] = [new Color("#a8653a"), new Color("#ffe3c4")];
const BULBS = ["#ff6fa8", "#ffd35a", "#7fe9ff", "#9dffb0", "#c79bff"].map((hex) => new Color(hex).multiplyScalar(2.2));
const BULBS_EVERY = 6; // m
/** The arch begins a bit under the road. */
const LOW = -0.12;

/** Bakes tunnels: a Swiss roll with cream in its stripes, and party lights inside. */
export class TunnelBuilder {
  private readonly bulb = new IcosahedronGeometry(0.13, 1);

  constructor(
    private readonly level: Level,
    private readonly materials: Materials,
    private readonly batch: StaticBatch,
  ) {}

  build({ plan: { from, to } }: Tunnel): void {
    const outside = Tunnel.RADIUS + Tunnel.THICKNESS;
    const rows = Math.ceil((to - from) / STEP);
    for (let i = 0; i < rows; i++) {
      const [a, b] = [from + i * STEP, Math.min(to, from + (i + 1) * STEP)];
      const writer = this.batch.at(a, this.materials.trim);
      for (let k = 0; k < AROUND; k++) {
        const isCream = (k + i) % 6 === 0;
        writer.quad([this.at(a, k, outside), this.at(a, k + 1, outside), this.at(b, k + 1, outside), this.at(b, k, outside)], isCream ? CREAM : SPONGE);
        writer.quad([this.at(a, k + 1, Tunnel.RADIUS), this.at(a, k, Tunnel.RADIUS), this.at(b, k, Tunnel.RADIUS), this.at(b, k + 1, Tunnel.RADIUS)], i % 4 === 0 ? STRIPE : INSIDE);
      }
    }
    this.face(from, 1);
    this.face(to, -1);
    for (let s = from + 2, n = 0; s < to - 1; s += BULBS_EVERY, n++) this.lights(s, n);
  }

  private at(s: number, k: number, radius: number): Vector3 {
    const angle = LOW + ((Math.PI - LOW * 2) * k) / AROUND;
    return new Vector3(Math.cos(angle) * radius, this.level.hills.heightAt(s) + Math.sin(angle) * radius, -s);
  }

  /** The cut end: crust outside, a ring of cream, sponge. `facing` 1 = towards the slingshot. */
  private face(s: number, facing: 1 | -1): void {
    const writer = this.batch.at(s, this.materials.carPaint);
    const outside = Tunnel.RADIUS + Tunnel.THICKNESS;
    const rings = [[outside + 0.12, outside - 0.08, CRUST], [outside - 0.08, outside - 0.26, CREAM], [outside - 0.26, Tunnel.RADIUS - 0.06, SPONGE]] as const;
    const near = s - facing * 0.04;
    for (const [out, inner, tint] of rings) {
      for (let k = 0; k < AROUND; k++) {
        const ring = [this.at(near, k, inner), this.at(near, k, out), this.at(near, k + 1, out), this.at(near, k + 1, inner)] as [Vector3, Vector3, Vector3, Vector3];
        writer.quad(facing > 0 ? ring : [ring[3], ring[2], ring[1], ring[0]], tint);
      }
    }
  }

  private lights(s: number, n: number): void {
    const writer = this.batch.at(s, this.materials.glow, false);
    for (let k = 3; k <= AROUND - 3; k += 3) {
      writer.add(this.bulb, new Matrix4().setPosition(this.at(s, k, Tunnel.RADIUS - 0.16)), BULBS[(k / 3 + n) % BULBS.length]!);
    }
  }
}
