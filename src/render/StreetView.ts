import { BufferAttribute, BufferGeometry, Color, Group, Mesh, Vector3, type Material } from "three";
import type { IcingLane } from "../level/IcingLane";
import type { Level } from "../level/Level";
import type { Ramp } from "../level/Ramp";
import { StreetSection } from "../level/StreetSection";
import { Surface } from "../physics/Surface";
import { seededRandom } from "../seededRandom";
import type { Materials } from "./Materials";
import type { StaticBatch } from "./StaticBatch";
import type { LandPoint, Theme } from "./themes/Theme";

const PLAIN = new Color("#ffffff");
const CRUST = new Color("#b5742c");
const CRUMB = new Color("#efc27a");
const STEP = 1; // m between rows of vertices
export const STREET_START = -34;

interface Column {
  x: number;
  lift: number;
  shade: number;
}

/** Road, pavements, icing and waffles: everything the donut can touch. */
export class StreetView {
  readonly group = new Group();
  private readonly random = seededRandom(3);
  private readonly tone: number[] = [];

  constructor(
    private readonly level: Level,
    private readonly theme: Theme,
    private readonly materials: Materials,
    private readonly batch: StaticBatch,
  ) {
    for (let i = 0; i < 1200; i++) this.tone.push(0.9 + 0.13 * Math.sin(i * 0.21) * Math.sin(i * 0.057 + 2) + this.random() * 0.06);
    this.layRoad();
    for (const side of [-1, 1] as const) this.layEdges(side);
    if (theme.ground.hasMarkings) this.paintRoad();
    for (const lane of level.lanes) this.group.add(this.pourIcing(lane));
    for (const ramp of level.ramps) this.bakeWaffle(ramp);
  }

  private layRoad(): void {
    const { plan } = this.level;
    const columns = this.roadColumns();
    let from = STREET_START;
    const lay = (to: number, surface: Surface) => {
      if (to <= from) return;
      const { material, tile } = this.materials.road(surface);
      this.strip(from, to, columns, material, tile, PLAIN);
      from = to;
    };
    for (const { from: start, to, surface } of plan.paving) {
      lay(start, plan.road);
      lay(to, surface);
    }
    lay(plan.length, plan.road);
  }

  /** Darker at the curbs, and where wheels have been. */
  private roadColumns(): Column[] {
    const { ROAD } = StreetSection;
    const track = 1 - this.theme.ground.tracks;
    const half: Column[] = [
      { x: 0, lift: 0, shade: 0.95 },
      { x: 1, lift: 0, shade: 0.99 },
      { x: 1.35, lift: 0, shade: track },
      { x: 2.15, lift: 0, shade: track * 1.02 },
      { x: 2.5, lift: 0, shade: 1.02 },
      { x: ROAD - 0.35, lift: 0, shade: 0.88 },
      { x: ROAD, lift: 0, shade: 0.62 },
    ];
    return [...half.slice(1).map((c) => ({ ...c, x: -c.x })).reverse(), ...half];
  }

  /** Curb, pavement and the land behind it. */
  private layEdges(side: -1 | 1): void {
    const { plan } = this.level;
    const { ROAD, CURB_WIDTH, CURB_HEIGHT } = StreetSection;
    const { ground } = this.theme;
    const place = (columns: readonly LandPoint[]): Column[] =>
      side > 0 ? [...columns] : columns.map((c) => ({ ...c, x: -c.x })).reverse();
    const edge = ROAD + CURB_WIDTH;
    const curb = place([
      { x: ROAD - 0.02, lift: -0.02, shade: 0.55 },
      { x: ROAD + 0.05, lift: CURB_HEIGHT * 0.8, shade: 0.9 },
      { x: ROAD + 0.1, lift: CURB_HEIGHT, shade: 1.08 },
      { x: edge, lift: CURB_HEIGHT, shade: 1 },
    ]);
    const walk = place([
      { x: edge, lift: CURB_HEIGHT, shade: 0.86 },
      { x: edge + 0.3, lift: CURB_HEIGHT, shade: 1 },
      { x: 8.3, lift: CURB_HEIGHT, shade: 0.96 },
      { x: 9.4, lift: CURB_HEIGHT, shade: 0.62 },
    ]);
    const land = ground.isLandTinted ? this.materials.tintedSurface(ground.land) : this.materials.surface(ground.land);
    const isGreen = ground.walk === ground.land;
    const walkway = isGreen ? land : this.materials.surface(ground.walk);
    this.strip(STREET_START, plan.length, curb, this.materials.surface(ground.walk === "snow" ? "snow" : "pavement"), 1.3, new Color(ground.curbTint));
    this.strip(STREET_START, plan.length, walk, walkway, isGreen ? 3 : 2, isGreen ? ground.landTint : new Color(ground.walkTint));
    const shape = side > 0 ? ground.landRight : ground.landLeft;
    this.strip(STREET_START - 40, plan.length + 60, place(shape), land, 3, ground.landTint, 4);
  }

  /** A long carpet that follows the hills. Columns run from left to right. */
  private strip(from: number, to: number, columns: Column[], material: Material, tile: number, tint: Color, step = STEP): void {
    const { hills } = this.level;
    const position = new Vector3();
    const normal = new Vector3();
    let previous: number[] = [];
    let writer = this.batch.at(from, material, false);
    const rows = Math.ceil((to - from) / step);
    for (let i = 0; i <= rows; i++) {
      const s = Math.min(from + i * step, to);
      const next = this.batch.at(s + 0.001, material, false);
      const height = hills.heightAt(s);
      const slope = hills.slopeAt(s);
      const tone = this.tone[(Math.round(s) + 100) % this.tone.length]!;
      const write = (target: typeof writer) =>
        columns.map(({ x, lift, shade }, c) => {
          const [a, b] = [columns[Math.max(0, c - 1)]!, columns[Math.min(columns.length - 1, c + 1)]!];
          normal.set(-(b.lift - a.lift) / (b.x - a.x), 1, slope).normalize();
          return target.vertex(position.set(x, height + lift, -s), normal, x / tile, s / tile, tint, shade * tone);
        });
      const row = write(writer);
      for (let c = 0; c + 1 < columns.length && i > 0; c++) {
        writer.triangle(previous[c]!, previous[c + 1]!, row[c + 1]!);
        writer.triangle(previous[c]!, row[c + 1]!, row[c]!);
      }
      previous = next === writer ? row : write(next);
      writer = next;
    }
  }

  /** Worn lines, a few zebra crossings and drain covers. */
  private paintRoad(): void {
    const { plan } = this.level;
    const isCobbled = (s: number) => plan.paving.some(({ from, to }) => s > from - 2 && s < to + 2);
    const isCovered = (x: number, s: number) =>
      this.level.lanes.some((lane) => lane.contains(x - 0.3, s) || lane.contains(x + 0.3, s)) ||
      plan.ramps.some((ramp) => s > ramp.at - 0.2 && s < ramp.at + ramp.length + 0.2 && Math.abs(x - ramp.x) < ramp.width / 2 + 0.3);
    const paint = (x: number, s: number, width: number, length: number) => {
      if (!isCobbled(s) && !isCovered(x, s) && !isCovered(x, s + length)) this.decal(x, s, width, length);
    };
    for (let s = 14; s < plan.length - 8; s += 7.5) paint(0, s, 0.14, 3);
    for (const at of [8, 122, 342, 484]) {
      for (let x = -4.4; x <= 4.4; x += 0.98) paint(x, at, 0.5, 2.6);
    }
  }

  private decal(x: number, s: number, width: number, length: number): void {
    const writer = this.batch.at(s, this.materials.roadPaint, false);
    const p = (px: number, ps: number) => new Vector3(px, this.level.hills.heightAt(ps) + 0.006, -ps);
    const shift = this.random();
    const [u, v] = [width / 1.5, length / 1.5];
    writer.quad(
      [p(x - width / 2, s), p(x + width / 2, s), p(x + width / 2, s + length), p(x - width / 2, s + length)],
      PLAIN,
      [[shift, shift], [shift + u, shift], [shift + u, shift + v], [shift, shift + v]],
    );
  }

  /** Thick, glossy icing with a round rim. Same outline as the physics uses. */
  private pourIcing(lane: IcingLane): Mesh {
    const { from, to, x } = lane.plan;
    const across = 14;
    const step = 0.2;
    const rows = Math.round((to - from) / step);
    const position: number[] = [];
    const uv: number[] = [];
    const index: number[] = [];
    for (let r = 0; r <= rows; r++) {
      const s = from + ((to - from) * r) / rows;
      const left = lane.halfWidthAt(s, -1);
      const right = lane.halfWidthAt(s, 1);
      for (let c = 0; c <= across; c++) {
        const q = -Math.cos((c / across) * Math.PI); // more points near the rim
        const px = x + (q < 0 ? q * left : q * right);
        const toRim = (1 - Math.abs(q)) * Math.min(left, right);
        const round = Math.sqrt(1 - (1 - Math.min(1, toRim / 0.045)) ** 2);
        const swell = 0.012 * Math.exp(-(((toRim - 0.06) / 0.05) ** 2));
        position.push(px, this.level.hills.heightAt(s) - 0.006 + round * 0.034 + swell, -s);
        uv.push(px / 1.6, s / 1.6);
      }
    }
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < across; c++) {
        const a = r * (across + 1) + c;
        const b = a + across + 1;
        index.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(position), 3));
    geometry.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
    geometry.setIndex(index);
    geometry.computeVertexNormals();
    const mesh = new Mesh(geometry, this.materials.spilledIcing);
    mesh.receiveShadow = true;
    return mesh;
  }

  /** The grid tops of the waffle are exactly where the donut rolls. */
  private bakeWaffle(ramp: Ramp): void {
    const { at, x, length, width, height } = ramp.plan;
    const cell = 0.5;
    const perCell = 6;
    const columns = Math.round(width / cell) * perCell;
    const rows = Math.round(length / cell) * perCell;
    const position: number[] = [];
    const uv: number[] = [];
    const colour: number[] = [];
    const index: number[] = [];
    const tint = new Color();
    for (let r = 0; r <= rows; r++) {
      const s = at + (length * r) / rows;
      for (let c = 0; c <= columns; c++) {
        const px = x - width / 2 + (width * c) / columns;
        const lift = ramp.heightAt(px, s);
        const pocket = this.pocket(c / perCell) * this.pocket(r / perCell);
        const depth = Math.min(lift * 0.75, 0.12) * pocket;
        position.push(px, this.level.hills.heightAt(s) + lift - depth, -s);
        uv.push(px / 0.8, s / 0.8);
        tint.lerpColors(CRUST, CRUMB, 0.12 + pocket * 0.75 + (this.random() - 0.5) * 0.18).multiplyScalar(1 - pocket * 0.14);
        colour.push(tint.r, tint.g, tint.b);
      }
    }
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < columns; c++) {
        const a = r * (columns + 1) + c;
        const b = a + columns + 1;
        index.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(position), 3));
    geometry.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
    geometry.setAttribute("color", new BufferAttribute(new Float32Array(colour), 3));
    geometry.setIndex(index);
    geometry.computeVertexNormals();
    const mesh = new Mesh(geometry, this.materials.waffle);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.group.add(mesh);

    const writer = this.batch.at(at, this.materials.waffle);
    const s = at + length;
    const base = this.level.hills.heightAt(s);
    const [l, r, inset] = [x - width / 2, x + width / 2, height / 2];
    writer.quad(
      [new Vector3(r, base - 0.05, -s), new Vector3(l, base - 0.05, -s), new Vector3(l + inset, base + height, -s), new Vector3(r - inset, base + height, -s)],
      CRUMB,
    );
  }

  /** 0 on a ridge, 1 at the bottom of a pocket. */
  private pocket(cells: number): number {
    const toRidge = 0.5 - Math.abs((cells % 1) - 0.5);
    const t = Math.min(1, Math.max(0, (toRidge - 0.13) / 0.14));
    return t * t * (3 - 2 * t);
  }
}
