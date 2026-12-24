import { Color, CylinderGeometry, Matrix4, SphereGeometry, Vector3 } from "three";
import { END_WALL, type Level } from "../level/Level";
import { HouseBuilder, type HousePlan, type WallStyle } from "./HouseBuilder";
import { LocalFrame } from "./LocalFrame";
import type { Materials } from "./Materials";
import { seededRandom } from "./seededRandom";
import { SignPainter } from "./SignPainter";
import type { StaticBatch } from "./StaticBatch";
import { STREET_START } from "./StreetView";
import { TreeBuilder } from "./TreeBuilder";
import { VehicleBuilder } from "./VehicleBuilder";

const FRONT = 8.95; // m from the middle of the road to the house fronts
const SHOPS = ["Coffee", "Books", "Flowers", "Cheese", "Toys", "Bicycles", "Tea room", "Hats"];
const PAINT: Record<WallStyle, readonly string[]> = {
  plaster: ["#f4d08a", "#f0bfa9", "#d5e0c6", "#c1d6e4", "#f8edd4", "#e9a685", "#f2dda9", "#d9cfe4"],
  siding: ["#e2b944", "#a84a39", "#7ba28c", "#94b2c4", "#f5ecd6", "#d98a55"],
  brick: ["#ffffff"],
};
const ACCENTS = ["#2f5d50", "#234f78", "#8c2f39", "#46415f", "#a9572a", "#3d6b74"];
const CAR_COLOURS = ["#c2412d", "#2f6fa3", "#e9e4d8", "#4d7a5a", "#e0a72e", "#7a8791"];
const FLAGS = ["#ef6a9b", "#fff6e6", "#59bfa4", "#f4c13d"];
const IRON = new Color("#23352f");
const STRING = new Color("#4a4540");
const LANTERN = new Color("#fbf3d8");
const SACK = new Color("#e6d8bd");
const FENCE = new Color("#f2ece0");

/** Everything beside and above the road that the donut never touches. */
export class Scenery {
  private readonly random = seededRandom(20);
  private readonly signs: SignPainter;
  private readonly houses: HouseBuilder;
  private readonly trees: TreeBuilder;
  private readonly vehicles: VehicleBuilder;

  constructor(
    private readonly level: Level,
    private readonly materials: Materials,
    private readonly batch: StaticBatch,
  ) {
    const marks = Array.from({ length: Math.floor((level.plan.length - 1) / 100) }, (_, i) => `${(i + 1) * 100} m`);
    this.signs = new SignPainter(["Bakery", ...SHOPS, ...marks]);
    this.houses = new HouseBuilder(batch, materials, this.signs, this.random);
    this.trees = new TreeBuilder(batch, materials, this.random);
    this.vehicles = new VehicleBuilder(batch, materials);

    this.bakery();
    for (const side of [-1, 1]) this.lineStreet(side);
    this.lamps();
    this.parkVehicles();
    for (let s = 34; s < level.plan.length - 20; s += 71) this.bunting(s);
    marks.forEach((text, i) => this.distanceSign(text, (i + 1) * 100));
    this.flourSacks();
  }

  private height(s: number): number {
    return this.level.hills.heightAt(s);
  }

  /** Houses in a row, with a garden now and then. */
  private lineStreet(side: number): void {
    const end = this.level.plan.length - 2;
    let s = STREET_START + 4;
    let sinceGarden = side > 0 ? 2 : 0;
    while (s < end) {
      if (sinceGarden > 3 && this.random() > 0.55) {
        const width = 8 + this.random() * 7;
        this.garden(side, s, width);
        s += width;
        sinceGarden = 0;
        continue;
      }
      const width = 6.4 + this.random() * 4.6;
      this.houses.build(this.houseAt(side, s, width), this.frameAt(side, s, width), s + width / 2);
      s += width + (this.random() > 0.7 ? 1.1 : 0.12);
      sinceGarden++;
    }
  }

  private frameAt(side: number, s: number, width: number): LocalFrame {
    const floor = Math.max(this.height(s), this.height(s + width)) + 0.2;
    return LocalFrame.facingRoad(side, new Vector3(side * FRONT, floor, -(s + width / 2)));
  }

  private houseAt(side: number, s: number, width: number): HousePlan {
    const pick = <T>(list: readonly T[]) => list[Math.floor(this.random() * list.length)]!;
    const roll = this.random();
    const wall: WallStyle = roll < 0.56 ? "plaster" : roll < 0.84 ? "siding" : "brick";
    const fall = this.height(s) - this.height(s + width);
    const shop = this.random() < 0.3 && Math.abs(fall) < 1.1 ? pick(SHOPS) : null;
    return {
      width,
      depth: 8 + this.random() * 2.5,
      floors: wall === "siding" ? 2 : this.random() > 0.6 ? 3 : 2,
      floorHeight: 2.95 + this.random() * 0.35,
      wall,
      colour: new Color(pick(PAINT[wall])),
      accent: new Color(pick(ACCENTS)),
      gableFront: this.random() > 0.62,
      shop,
      plinth: Math.abs(fall),
      doorSide: Math.sign(fall || 1) * side,
    };
  }

  /** The house behind the slingshot. This is where the donut comes from. */
  private bakery(): void {
    const s = STREET_START + 6;
    const frame = LocalFrame.facingDownhill(new Vector3(0, this.height(s) + 0.2, -s));
    const plan: HousePlan = {
      width: 13,
      depth: 9,
      floors: 2,
      floorHeight: 3.3,
      wall: "plaster",
      colour: new Color("#f3dfc0"),
      accent: new Color("#c43d6b"),
      gableFront: true,
      shop: "Bakery",
      plinth: 0.6,
      doorSide: 1,
    };
    this.houses.build(plan, frame, s);
  }

  private garden(side: number, s: number, width: number): void {
    const middle = s + width / 2;
    const wood = this.batch.at(middle, this.materials.trim);
    const x = side * (FRONT + 0.1);
    for (let at = s + 0.25; at < s + width - 0.1; at += 0.24) {
      const foot = this.height(at) + 0.1;
      wood.box(new Vector3(0.05, 1, 0.13), new Matrix4().setPosition(x, foot + 0.5, -at), FENCE);
    }
    for (let at = s; at <= s + width; at += width / 4) {
      wood.box(new Vector3(0.14, 1.2, 0.14), new Matrix4().setPosition(x, this.height(at) + 0.6, -at), FENCE);
    }
    for (let at = s + 1; at < s + width - 0.8; at += 1.9) {
      this.trees.hedge(new Vector3(side * (FRONT + 1.1), this.height(at) + 0.75, -at), 1.1, middle);
    }
    const count = width > 11 ? 2 : 1;
    for (let i = 0; i < count; i++) {
      const at = s + (width * (i + 0.5)) / count;
      const foot = new Vector3(side * (FRONT + 3.4 + this.random() * 1.5), this.height(at) + 0.2, -at);
      this.trees.tree(foot, 7 + this.random() * 3, middle);
    }
  }

  private lamps(): void {
    const post = new CylinderGeometry(0.045, 0.075, 3.6, 8).translate(0, 1.8, 0);
    const foot = new CylinderGeometry(0.1, 0.15, 0.55, 8).translate(0, 0.27, 0);
    const cap = new CylinderGeometry(0.03, 0.25, 0.17, 6);
    const light = new CylinderGeometry(0.19, 0.12, 0.36, 6);
    for (let i = 0, s = -12; s < this.level.plan.length - 6; s += 23, i++) {
      const side = i % 2 ? 1 : -1;
      const writer = this.batch.at(s, this.materials.trim);
      const base = new Vector3(side * (FRONT - 0.32), this.height(s) + 0.12, -s);
      const at = (y: number) => new Matrix4().setPosition(base.x, base.y + y, base.z);
      writer.add(post, at(0), IRON);
      writer.add(foot, at(0), IRON);
      writer.add(light, at(3.8), LANTERN);
      writer.add(cap, at(4.06), IRON);
    }
  }

  private parkVehicles(): void {
    this.level.plan.vehicles.forEach(({ kind, at, x, yaw = 0 }, i) => {
      const colour = new Color(CAR_COLOURS[(i * 5 + (kind === "van" ? 2 : 0)) % CAR_COLOURS.length]!);
      const facing = x < 0 ? Math.PI : 0;
      this.vehicles.park(kind, this.level.placeAt(x, at), yaw + facing, -this.level.hills.slopeAt(at), colour, at);
    });
  }

  /** Little flags on a string from house to house. */
  private bunting(s: number): void {
    const writer = this.batch.at(s, this.materials.trim);
    const [left, right, top] = [-FRONT, FRONT, this.height(s) + 5.9];
    const at = (t: number) => new Vector3(left + (right - left) * t, top - 1.15 * 4 * t * (1 - t), -s - Math.sin(t * 9) * 0.05);
    const parts = 26;
    for (let i = 0; i < parts; i++) {
      const [a, b] = [at(i / parts), at((i + 1) / parts)];
      const middle = a.clone().lerp(b, 0.5);
      const tilt = Math.atan2(b.y - a.y, b.x - a.x);
      writer.box(new Vector3(a.distanceTo(b), 0.02, 0.02), new Matrix4().makeRotationZ(tilt).setPosition(middle), STRING);
      const colour = new Color(FLAGS[i % FLAGS.length]!);
      const swing = (this.random() - 0.5) * 0.22;
      const tip = middle.clone().add(new Vector3(0, -0.46, swing));
      const [l, r] = [a.clone().lerp(b, 0.14), a.clone().lerp(b, 0.86)];
      writer.quad([tip, r, l, l].map((p) => p.clone()) as [Vector3, Vector3, Vector3, Vector3], colour);
      writer.quad([tip, l, r, r].map((p) => p.clone()) as [Vector3, Vector3, Vector3, Vector3], colour, undefined, [0.8, 0.8, 0.8, 0.8]);
    }
  }

  private distanceSign(text: string, s: number): void {
    const wood = this.batch.at(s, this.materials.trim);
    const y = this.height(s) + 5.1;
    const board = new Color("#b8335f");
    wood.box(new Vector3(FRONT * 2, 0.035, 0.035), new Matrix4().setPosition(0, y + 0.72, -s), STRING);
    wood.box(new Vector3(2.9, 0.98, 0.07), new Matrix4().setPosition(0, y, -s), board);
    wood.box(new Vector3(3.06, 1.14, 0.05), new Matrix4().setPosition(0, y, -s), FENCE);
    for (const x of [-1.1, 1.1]) wood.box(new Vector3(0.03, 0.24, 0.03), new Matrix4().setPosition(x, y + 0.62, -s), STRING);
    this.signs.hang(this.batch.at(s, this.signs.material, false), text, new Matrix4().setPosition(0, y, -s + 0.045), 0.86);
  }

  /** Soft barrier at the end of both pavements. */
  private flourSacks(): void {
    const { x, half } = END_WALL;
    const s = this.level.plan.length - half.z;
    const writer = this.batch.at(s, this.materials.trim);
    const sack = new SphereGeometry(0.5, 14, 10);
    const position = sack.getAttribute("position");
    for (let i = 0; i < position.count; i++) {
      const puff = (v: number, k: number) => Math.sign(v) * Math.abs(v * 2) ** k * 0.5;
      position.setXYZ(i, puff(position.getX(i), 0.55), puff(position.getY(i), 0.75), puff(position.getZ(i), 0.6));
    }
    sack.computeVertexNormals();
    for (const side of [-1, 1]) {
      for (let row = 0; row < 3; row++) {
        const count = 3 - (row === 2 ? 1 : 0);
        for (let i = 0; i < count; i++) {
          const px = side * x + (i - (count - 1) / 2) * 1.08;
          const place = new Matrix4().makeRotationY((this.random() - 0.5) * 0.3).scale(new Vector3(1.12, 0.66, 1.15));
          writer.add(sack, place.setPosition(px, this.height(s) + 0.42 + row * 0.58, -s), SACK);
        }
      }
    }
  }
}
