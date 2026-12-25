import { Color, Matrix4, Quaternion, Vector3 } from "three";
import { Bridge } from "../../level/Bridge";
import type { Level } from "../../level/Level";
import type { Materials } from "../Materials";
import type { MeshWriter } from "../MeshWriter";
import type { StaticBatch } from "../StaticBatch";
import { MOOD_TINTS } from "./moods";

const STEP = 1; // m between two rows of corners
const TILE = 1.2; // m, one piece of the wafer picture
const PLAIN = new Color("#ffffff");
const CRUST = new Color("#b5742c");
const DARK = new Color("#5e3617");
const CREAM = new Color("#fff1dc");
const SPONGE = new Color("#e2ad5e");
const JAM = new Color("#b8294a");
const STRIPES = [new Color("#fffaf2"), MOOD_TINTS.risk] as const;
/** Layers of the floor, from its top down. */
const SLAB = [[0, 0.1, CRUST], [0.1, 0.2, CREAM], [0.2, Bridge.THICKNESS, CRUST]] as const;
/** Layers of the cake that carries the way up, from the street up. */
const CAKE = [[0, 0.62, SPONGE], [0.62, 0.76, CREAM], [0.76, 1.36, SPONGE], [1.36, 1.48, JAM], [1.48, 2.06, SPONGE], [2.06, 2.2, CREAM], [2.2, 3, SPONGE]] as const;
const KERB = 0.13; // m wide
/** Yellow and brown checks before a hole. */
const WARNING = [new Color("#ffcf3a"), new Color("#4a2413")] as const;
const WARNING_ROW = 0.75; // m
const WARNING_ROWS = 3;
const RAIL_HEIGHT = 0.95; // m
const along = new Vector3();
const turn = new Quaternion();
const Z = new Vector3(0, 0, 1);

/** Bakes the bridges: a cake to roll up on, a wafer floor, glaze that drips from it, and rails. */
export class BridgeBuilder {
  constructor(
    private readonly level: Level,
    private readonly materials: Materials,
    private readonly batch: StaticBatch,
  ) {}

  build(bridge: Bridge): void {
    let from = bridge.from;
    for (const { at, length } of [...bridge.plan.gaps, { at: bridge.to, length: 0 }]) {
      this.floor(bridge, from, at);
      from = at + length;
    }
    this.cake(bridge);
    if (bridge.plan.hasRails) this.rails(bridge);
  }

  /** A corner of the floor. `side` -1..1 runs over its width, `down` is measured from its top. */
  private point(bridge: Bridge, s: number, side: number, down = 0, out = 0): Vector3 {
    return new Vector3(bridge.middleAt(s) + side * bridge.halfWidthAt(s) + Math.sign(side) * out, bridge.floorAt(s) - down, -s);
  }

  /** One piece of floor, between two holes. */
  private floor(bridge: Bridge, from: number, to: number): void {
    const wafer = this.materials.surface("wafer");
    const rows = Math.ceil((to - from) / STEP);
    const sAt = (i: number) => from + ((to - from) * i) / rows;
    for (let i = 0; i < rows; i++) {
      const [a, b] = [sAt(i), sAt(i + 1)];
      const p = (s: number, side: number, down = 0, out = 0) => this.point(bridge, s, side, down, out);
      const corners = [p(a, -1), p(a, 1), p(b, 1), p(b, -1)] as const;
      const uv = corners.map(({ x, z }) => [x / TILE, -z / TILE] as const);
      this.batch.at(a, wafer).quad(corners, PLAIN, [uv[0]!, uv[1]!, uv[2]!, uv[3]!]);

      const body = this.batch.at(a, this.materials.waffle);
      const isUp = a >= bridge.top - STEP;
      for (const [high, low, colour] of SLAB) {
        body.quad([p(b, -1, low), p(a, -1, low), p(a, -1, high), p(b, -1, high)], colour);
        body.quad([p(a, 1, low), p(b, 1, low), p(b, 1, high), p(a, 1, high)], colour);
      }
      if (isUp) body.quad([p(b, -1, Bridge.THICKNESS), p(b, 1, Bridge.THICKNESS), p(a, 1, Bridge.THICKNESS), p(a, -1, Bridge.THICKNESS)], DARK);
      if (!bridge.plan.hasRails) this.kerb(bridge, a, b, i);
    }
    for (const side of [-1, 1]) this.glaze(bridge, from, to, side);
    this.edge(bridge, from, 1);
    this.edge(bridge, to, -1);
    if (to < bridge.to) this.warning(bridge, to);
  }

  /** Red and white, so nobody misses where the floor ends. */
  private kerb(bridge: Bridge, a: number, b: number, i: number): void {
    const writer = this.batch.at(a, this.materials.trim);
    const colour = STRIPES[i % 2]!;
    const high = -0.05;
    for (const side of [-1, 1] as const) {
      const p = (s: number, inside: number, down: number) => this.point(bridge, s, side, down, -inside);
      const [near, far] = side < 0 ? [0, KERB] : [KERB, 0];
      writer.quad([p(a, near, high), p(a, far, high), p(b, far, high), p(b, near, high)], colour);
      const [low, top] = [0, high];
      if (side < 0) writer.quad([p(a, KERB, low), p(b, KERB, low), p(b, KERB, top), p(a, KERB, top)], colour);
      else writer.quad([p(b, KERB, low), p(a, KERB, low), p(a, KERB, top), p(b, KERB, top)], colour);
    }
  }

  /** Stripes across the floor right before a hole, because you cannot see one from far away. */
  private warning(bridge: Bridge, hole: number): void {
    const blocks = 6;
    for (let row = 0; row < WARNING_ROWS; row++) {
      const [a, b] = [hole - (row + 1) * WARNING_ROW, hole - row * WARNING_ROW];
      const writer = this.batch.at(a, this.materials.trim);
      for (let i = 0; i < blocks; i++) {
        const [l, r] = [-1 + (2 * i) / blocks, -1 + (2 * (i + 1)) / blocks] as const;
        const p = (s: number, side: number) => this.point(bridge, s, side * 0.9, -0.015);
        writer.quad([p(a, l), p(a, r), p(b, r), p(b, l)], WARNING[(i + row) % 2]!);
      }
    }
  }

  /** The front of a piece of floor, where it begins or ends. `facing` 1 = towards the slingshot. */
  private edge(bridge: Bridge, s: number, facing: 1 | -1): void {
    if (s <= bridge.from) return;
    const writer = this.batch.at(s, this.materials.trim);
    const blocks = 8;
    for (let i = 0; i < blocks; i++) {
      const [l, r] = [-1 + (2 * i) / blocks, -1 + (2 * (i + 1)) / blocks].map((side) => side * facing) as [number, number];
      const p = (side: number, down: number) => new Vector3(bridge.middleAt(s) + side * bridge.halfWidthAt(s), bridge.floorAt(s) - down, -s + facing * 0.005);
      writer.quad([p(l, Bridge.THICKNESS), p(r, Bridge.THICKNESS), p(r, -0.02), p(l, -0.02)], bridge.plan.hasRails ? CREAM : STRIPES[i % 2]!);
    }
  }

  /** Glaze that has run over the edge and stopped halfway down. */
  private glaze(bridge: Bridge, from: number, to: number, side: number): void {
    const tint = MOOD_TINTS[bridge.plan.hasRails ? "safe" : "risk"];
    const step = 0.24;
    const rows = Math.ceil((to - from) / step);
    const drip = (s: number) => 0.13 + 0.17 * Math.max(0, Math.sin(s * 2.7 + side * 1.3) * 0.6 + Math.sin(s * 6.1 + side) * 0.4) ** 1.4 + 0.03 * Math.sin(s * 1.1);
    for (let i = 0; i < rows; i++) {
      const [a, b] = [from + ((to - from) * i) / rows, from + ((to - from) * (i + 1)) / rows];
      const writer = this.batch.at(a, this.materials.carPaint, false);
      const p = (s: number, down: number, out: number) => this.point(bridge, s, side, down, out);
      const strip = (upA: number, upB: number, lowA: number, lowB: number, outUp: number, outLow: number) => {
        if (side > 0) writer.quad([p(a, lowA, outLow), p(b, lowB, outLow), p(b, upB, outUp), p(a, upA, outUp)], tint);
        else writer.quad([p(b, lowB, outLow), p(a, lowA, outLow), p(a, upA, outUp), p(b, upB, outUp)], tint);
      };
      strip(-0.012, -0.012, 0.02, 0.02, -0.02, 0.03);
      strip(0.02, 0.02, drip(a), drip(b), 0.03, 0.02);
    }
  }

  /** The solid part under the way up, in layers. */
  private cake(bridge: Bridge): void {
    const rows = Math.ceil(Bridge.RISE / STEP);
    const { hills } = this.level;
    for (let i = 0; i < rows; i++) {
      const [a, b] = [bridge.from + i * STEP, Math.min(bridge.top, bridge.from + (i + 1) * STEP)];
      const writer = this.batch.at(a, this.materials.waffle);
      for (const [low, high, colour] of CAKE) {
        const roof = (s: number) => Math.max(0, bridge.liftAt(s) - 0.08);
        if (roof(b) <= low) continue;
        const p = (s: number, side: number, y: number) => new Vector3(bridge.middleAt(s) + side * (bridge.halfWidthAt(s) - 0.03), hills.heightAt(s) - 0.04 + Math.min(y, roof(s)), -s);
        writer.quad([p(b, -1, low), p(a, -1, low), p(a, -1, high), p(b, -1, high)], colour);
        writer.quad([p(a, 1, low), p(b, 1, low), p(b, 1, high), p(a, 1, high)], colour);
      }
    }
    const s = bridge.top;
    const writer = this.batch.at(s, this.materials.waffle);
    for (const [low, high, colour] of CAKE) {
      const p = (side: number, y: number) => new Vector3(bridge.middleAt(s) + side * bridge.halfWidthAt(s), hills.heightAt(s) + Math.min(y, Bridge.HEIGHT - 0.1), -s);
      writer.quad([p(1, low), p(-1, low), p(-1, high), p(1, high)], colour);
    }
  }

  private rails(bridge: Bridge): void {
    const start = bridge.from + Bridge.RISE * 0.35;
    const every = 2.2;
    const count = Math.floor((bridge.to - start) / every);
    const [white, mint] = [new Color("#fffaf2"), MOOD_TINTS.safe];
    for (const side of [-1, 1]) {
      for (let i = 0; i <= count; i++) {
        const s = start + ((bridge.to - start) * i) / count;
        const foot = this.point(bridge, s, side, 0, -0.06);
        const writer = this.batch.at(s, this.materials.trim);
        writer.box(new Vector3(0.12, RAIL_HEIGHT, 0.12), new Matrix4().setPosition(foot.x, foot.y + RAIL_HEIGHT / 2, foot.z), white);
        writer.box(new Vector3(0.2, 0.1, 0.2), new Matrix4().setPosition(foot.x, foot.y + RAIL_HEIGHT + 0.03, foot.z), mint);
        if (i === count) continue;
        const next = this.point(bridge, start + ((bridge.to - start) * (i + 1)) / count, side, 0, -0.06);
        for (const [high, thick, colour] of [[0.42, 0.07, white], [0.86, 0.1, mint]] as const) BridgeBuilder.beam(writer, foot, next, high, thick, colour);
      }
    }
  }

  /** A bar from post to post. */
  private static beam(writer: MeshWriter, a: Vector3, b: Vector3, high: number, thick: number, colour: Color): void {
    along.subVectors(b, a);
    turn.setFromUnitVectors(Z, along.clone().normalize());
    const middle = a.clone().lerp(b, 0.5);
    middle.y += high;
    writer.box(new Vector3(thick, thick * 1.3, along.length()), new Matrix4().makeRotationFromQuaternion(turn).setPosition(middle), colour);
  }
}
