import { Color, Vector3 } from "three";
import type { LocalFrame } from "./LocalFrame";
import type { Materials } from "./Materials";
import type { MeshWriter } from "./MeshWriter";
import type { SignPainter } from "./SignPainter";
import type { StaticBatch } from "./StaticBatch";
import type { HouseStyle } from "./themes/Theme";

const WHITE = new Color("#f3efe6");
const STONE = new Color("#a39c92");
const SILL = new Color("#d9d3c7");
const DARK = new Color("#2b2d2e");
const GLASS = new Color(0.035, 0.05, 0.065);
const CURTAIN = new Color(0.42, 0.4, 0.36);
/** Rooms with the light on. */
const ROOM_LIGHT = [new Color(2.3, 1.45, 0.62), new Color(1.8, 1.2, 0.6), new Color(1.5, 1.15, 0.8), new Color(1.1, 0.62, 0.3)];

export type WallStyle = "plaster" | "brick" | "siding";

export interface HousePlan {
  width: number;
  depth: number;
  floors: number;
  floorHeight: number;
  wall: WallStyle;
  colour: Color;
  accent: Color;
  /** True when the pointed end faces the street. */
  gableFront: boolean;
  /** Name over the shop window, or null for a home. */
  shop: string | null;
  /** How far the walls continue below the ground floor, because of the hill. */
  plinth: number;
  /** Which end of the front is level with the street: -1 or 1. */
  doorSide: number;
}

const size = (x: number, y: number, z: number) => new Vector3(x, y, z);

/** Builds one town house, front side first. */
export class HouseBuilder {
  private wallMesh!: MeshWriter;
  private trim!: MeshWriter;
  private glass!: MeshWriter;
  private glow!: MeshWriter;
  private roof!: MeshWriter;
  private stone!: MeshWriter;
  private chimney!: MeshWriter;
  private readonly roofTint: Color;

  constructor(
    private readonly batch: StaticBatch,
    private readonly materials: Materials,
    private readonly signs: SignPainter,
    private readonly style: HouseStyle,
    private readonly random: () => number,
  ) {
    this.roofTint = new Color(style.roofTint);
  }

  build(plan: HousePlan, frame: LocalFrame, s: number): void {
    const { batch, materials } = this;
    this.wallMesh = batch.at(s, materials.surface(plan.wall));
    this.trim = batch.at(s, materials.trim);
    this.glass = batch.at(s, materials.glass, false);
    this.glow = batch.at(s, materials.glow, false);
    this.roof = batch.at(s, materials.surface(this.style.roof));
    this.stone = batch.at(s, materials.surface("pavement"));
    this.chimney = batch.at(s, materials.surface("brick"));

    const eaves = plan.floors * plan.floorHeight + 0.35;
    this.walls(plan, frame, eaves);
    if (plan.gableFront) this.gableRoof(plan, frame, eaves);
    else this.streetRoof(plan, frame, eaves);
    this.front(plan, frame, eaves);
    if (plan.shop) {
      const at = frame.at(0, plan.floorHeight - 0.25, 0.185);
      this.signs.hang(batch.at(s, this.signs.material, false), plan.shop, at, 0.42);
    }
  }

  private walls({ width, depth, plinth, colour, wall }: HousePlan, frame: LocalFrame, eaves: number): void {
    const tile = wall === "plaster" ? 3 : wall === "brick" ? 2.08 : 2.4;
    const [l, r, b] = [-width / 2, width / 2, -depth];
    const tint = wall === "brick" ? WHITE : colour;
    const side = (x0: number, z0: number, x1: number, z1: number, length: number) => {
      const p = (x: number, y: number, z: number) => frame.point(x, y, z);
      const [u, v] = [length / tile, eaves / tile];
      this.wallMesh.quad([p(x0, 0, z0), p(x1, 0, z1), p(x1, eaves, z1), p(x0, eaves, z0)], tint, [[0, 0], [u, 0], [u, v], [0, v]], [0.78, 0.78, 1, 1]);
      const deep = plinth + 0.6;
      this.stone.quad([p(x0, -deep, z0), p(x1, -deep, z1), p(x1, 0, z1), p(x0, 0, z0)], STONE, [[0, 0], [length / 2, 0], [length / 2, deep / 2], [0, deep / 2]], [0.6, 0.6, 0.95, 0.95]);
    };
    side(l, 0, r, 0, width);
    side(r, 0, r, b, depth);
    side(l, b, l, 0, depth);
    this.trim.box(size(width + 0.1, 0.16, 0.12), frame.at(0, 0.02, 0.04), SILL);
    if (wall === "siding") {
      for (const x of [l, r]) this.trim.box(size(0.2, eaves, 0.08), frame.at(x * 0.985, eaves / 2, 0.03), WHITE);
    }
  }

  /** Ridge runs along the street. */
  private streetRoof({ width, depth, wall, colour }: HousePlan, frame: LocalFrame, eaves: number): void {
    const rise = depth * (0.36 + this.random() * 0.1);
    const over = 0.42;
    const drop = (over * rise) / (depth / 2);
    const [l, r] = [-width / 2 - 0.22, width / 2 + 0.22];
    const mid = -depth / 2;
    const p = (x: number, y: number, z: number) => frame.point(x, y, z);
    const slope = Math.hypot(depth / 2 + over, rise + drop);
    const [u, v] = [(r - l) / 2, slope / 2.1];
    const top = eaves + rise;
    const low = eaves - drop;
    const shade = this.roofTint;
    this.roof.quad([p(l, low, over), p(r, low, over), p(r, top, mid), p(l, top, mid)], shade, [[0, 0], [u, 0], [u, v], [0, v]]);
    this.roof.quad([p(r, low, -depth - over), p(l, low, -depth - over), p(l, top, mid), p(r, top, mid)], shade, [[0, 0], [u, 0], [u, v], [0, v]]);

    const tint = wall === "brick" ? WHITE : colour;
    for (const x of [-width / 2, width / 2]) this.gable(frame, x, eaves, top, depth, tint);
    this.trim.box(size(width + 0.44, 0.16, 0.14), frame.at(0, low - 0.04, over - 0.04), DARK); // gutter
    this.trim.box(size(width + 0.1, 0.28, 0.2), frame.at(0, eaves - 0.22, 0.08), WHITE); // cornice
    this.addChimney(frame, (this.random() - 0.5) * width * 0.6, top, mid);
  }

  /** The triangle under the roof on the short sides. */
  private gable(frame: LocalFrame, x: number, eaves: number, top: number, depth: number, tint: Color): void {
    const a = frame.point(x, eaves, 0);
    const b = frame.point(x, eaves, -depth);
    const c = frame.point(x, top, -depth / 2);
    const [first, second] = x > 0 ? [a, b] : [b, a];
    this.wallMesh.quad([first, second, c, c], tint, [[0, 0], [depth / 3, 0], [depth / 6, 1], [depth / 6, 1]]);
  }

  /** Pointed end towards the street. */
  private gableRoof({ width, depth, wall, colour, accent }: HousePlan, frame: LocalFrame, eaves: number): void {
    const rise = width * (0.42 + this.random() * 0.14);
    const over = 0.34;
    const half = width / 2;
    const top = eaves + rise;
    const drop = (over * rise) / half;
    const low = eaves - drop;
    const front = 0.32;
    const p = (x: number, y: number, z: number) => frame.point(x, y, z);
    const slope = Math.hypot(half + over, rise + drop);
    const [u, v] = [(depth + front) / 2, slope / 2.1];
    const map = [[0, 0], [u, 0], [u, v], [0, v]] as const;
    this.roof.quad([p(half + over, low, front), p(half + over, low, -depth), p(0, top, -depth), p(0, top, front)], this.roofTint, map);
    this.roof.quad([p(-half - over, low, -depth), p(-half - over, low, front), p(0, top, front), p(0, top, -depth)], this.roofTint, map);

    const tint = wall === "brick" ? WHITE : colour;
    const w = width / 3;
    this.wallMesh.quad([p(-half, eaves, 0), p(half, eaves, 0), p(0, top, 0), p(0, top, 0)], tint, [[0, 0], [w, 0], [w / 2, rise / 3], [w / 2, rise / 3]]);

    const tilt = Math.atan2(rise + drop, half + over);
    for (const x of [-1, 1]) {
      const board = frame.at((x * (half + over)) / 2, (low + top) / 2 - 0.1, front - 0.02, 0, 0, -x * tilt);
      this.trim.box(size(slope, 0.24, 0.07), board, WHITE);
    }
    this.window(frame, 0, eaves + rise * 0.3, 0.8, Math.min(1.15, rise * 0.4), accent, false);
    this.addChimney(frame, half * 0.45, eaves + rise * 0.62, -depth * 0.55);
  }

  private addChimney(frame: LocalFrame, x: number, y: number, z: number): void {
    this.chimney.box(size(0.62, 1.7, 0.62), frame.at(x, y + 0.35, z), WHITE, 2.08);
    this.trim.box(size(0.76, 0.12, 0.76), frame.at(x, y + 1.22, z), STONE);
  }

  private front(plan: HousePlan, frame: LocalFrame, eaves: number): void {
    const { width, floors, floorHeight, accent, shop, doorSide } = plan;
    const doorX = doorSide * (width / 2 - 1.15);
    if (shop) this.shopFront(plan, frame, doorX);
    else this.door(frame, doorX, accent);

    const columns = Math.max(2, Math.floor((width - 0.9) / 2.05));
    const gap = width / columns;
    const shutters = plan.wall !== "brick" && this.random() > 0.45;
    const flowers = this.random() > 0.55;
    for (let floor = shop ? 1 : 0; floor < floors; floor++) {
      for (let c = 0; c < columns; c++) {
        const x = (c + 0.5) * gap - width / 2;
        if (floor === 0 && Math.abs(x - doorX) < 1.35) continue;
        const tall = floor === floors - 1 ? 1.35 : 1.6;
        const y = floor * floorHeight + 0.95 + tall / 2;
        if (y + tall / 2 > eaves - 0.3) continue;
        this.window(frame, x, y, Math.min(1.05, gap * 0.52), tall, accent, shutters);
        if (flowers && floor === 1) this.flowerBox(frame, x, y - tall / 2 - 0.12, 1.1);
      }
    }
  }

  private window(frame: LocalFrame, x: number, y: number, w: number, h: number, accent: Color, shutters: boolean): void {
    const roll = this.random();
    const half = w / 2;
    const p = (px: number, py: number) => frame.point(x + px, y + py, 0.02);
    this.pane([p(-half, -h / 2), p(half, -h / 2), p(half, h / 2), p(-half, h / 2)], roll > 0.62 ? CURTAIN : GLASS);

    const t = 0.1;
    this.trim.box(size(w + t * 2, t * 1.2, 0.13), frame.at(x, y + h / 2 + t / 2, 0.05), WHITE);
    this.trim.box(size(w + t * 3.2, 0.09, 0.26), frame.at(x, y - h / 2 - 0.05, 0.11), SILL);
    for (const side of [-1, 1]) this.trim.box(size(t, h, 0.13), frame.at(x + side * (half + t / 2), y, 0.05), WHITE);
    this.trim.box(size(0.05, h, 0.05), frame.at(x, y, 0.04), WHITE);
    this.trim.box(size(w, 0.05, 0.05), frame.at(x, y + h * 0.16, 0.04), WHITE);
    if (!shutters) return;
    for (const side of [-1, 1]) {
      this.trim.box(size(half * 0.92, h + 0.06, 0.05), frame.at(x + side * (half * 1.5 + t + 0.02), y, 0.04), accent);
    }
  }

  /** Dark glass, or a warm room behind it. */
  private pane(corners: readonly [Vector3, Vector3, Vector3, Vector3], dark: Color): void {
    const { lit } = this.style;
    if (lit === 0 || this.random() > lit) {
      this.glass.quad(corners, dark);
      return;
    }
    const light = ROOM_LIGHT[Math.floor(this.random() * ROOM_LIGHT.length)]!;
    this.glow.quad(corners, light, undefined, [0.75, 0.75, 1.1, 1.1]);
  }

  private door(frame: LocalFrame, x: number, accent: Color): void {
    this.trim.box(size(1.3, 2.5, 0.12), frame.at(x, 1.28, 0.03), WHITE);
    this.trim.box(size(1, 2.12, 0.08), frame.at(x, 1.1, 0.09), accent);
    for (const y of [0.55, 1.35]) {
      for (const side of [-1, 1]) this.trim.box(size(0.34, 0.6, 0.03), frame.at(x + side * 0.22, y, 0.135), accent.clone().multiplyScalar(0.8));
    }
    this.trim.box(size(0.07, 0.07, 0.09), frame.at(x + 0.4, 1.02, 0.17), new Color("#c9a24a"));
    this.stone.box(size(1.5, 0.3, 0.7), frame.at(x, -0.12, 0.33), STONE, 2);
  }

  private shopFront({ width, accent, floorHeight }: HousePlan, frame: LocalFrame, doorX: number): void {
    const inner = width - 0.7;
    const top = floorHeight - 0.35;
    this.trim.box(size(inner + 0.3, top + 0.1, 0.1), frame.at(0, top / 2, 0.02), accent);
    this.trim.box(size(inner + 0.4, 0.55, 0.2), frame.at(0, top + 0.1, 0.07), accent.clone().multiplyScalar(0.72));

    const doorSide = Math.sign(doorX);
    const from = doorSide > 0 ? -inner / 2 : -inner / 2 + 1.5;
    const paneWidth = (inner - 1.5) / 2;
    for (let i = 0; i < 2; i++) {
      const x = from + (i + 0.5) * paneWidth;
      const p = (px: number, py: number) => frame.point(x + px, py, 0.085);
      const w = paneWidth / 2 - 0.09;
      this.pane([p(-w, 0.62), p(w, 0.62), p(w, top - 0.32), p(-w, top - 0.32)], GLASS);
      this.trim.box(size(w * 2 + 0.1, 0.08, 0.16), frame.at(x, 0.58, 0.1), WHITE);
    }
    const p = (px: number, py: number) => frame.point(doorX + px, py, 0.1);
    this.trim.box(size(1.1, 2.3, 0.06), frame.at(doorX, 1.15, 0.06), WHITE);
    this.pane([p(-0.4, 0.4), p(0.4, 0.4), p(0.4, 2.1), p(-0.4, 2.1)], GLASS);
    this.awning(frame, top - 0.12, inner, accent);
  }

  /** Striped cloth over a shop window. */
  private awning(frame: LocalFrame, y: number, width: number, accent: Color): void {
    const stripes = Math.max(6, Math.round(width / 0.55));
    const step = width / stripes;
    const [out, fall] = [1.25, 0.62];
    for (let i = 0; i < stripes; i++) {
      const x0 = -width / 2 + i * step;
      const x1 = x0 + step;
      const colour = i % 2 ? WHITE : accent;
      const p = (x: number, py: number, z: number) => frame.point(x, y + py, z);
      this.trim.quad([p(x0, -fall, out), p(x1, -fall, out), p(x1, 0, 0.15), p(x0, 0, 0.15)], colour);
      this.trim.quad([p(x0, 0, 0.13), p(x1, 0, 0.13), p(x1, -fall - 0.02, out - 0.02), p(x0, -fall - 0.02, out - 0.02)], colour, undefined, [0.55, 0.55, 0.55, 0.55]);
      this.trim.quad([p(x0, -fall - 0.24, out), p(x1, -fall - 0.24, out), p(x1, -fall, out), p(x0, -fall, out)], colour);
    }
  }

  private flowerBox(frame: LocalFrame, x: number, y: number, width: number): void {
    this.trim.box(size(width, 0.18, 0.2), frame.at(x, y, 0.2), new Color("#6b4a33"));
    const petals = [new Color("#d8315b"), new Color("#f5f1e8"), new Color("#e9742b")];
    const colour = petals[Math.floor(this.random() * petals.length)]!;
    for (let i = 0; i < 9; i++) {
      const at = frame.at(x + (this.random() - 0.5) * width * 0.9, y + 0.12 + this.random() * 0.12, 0.2 + (this.random() - 0.5) * 0.16, this.random(), this.random() * 3);
      const petal = i % 3 === 0;
      this.trim.box(size(0.13, 0.11, 0.13), at, petal ? new Color("#3f6b2c") : colour);
    }
  }
}
