import { BufferAttribute, CanvasTexture, CircleGeometry, Group, Mesh, MeshStandardMaterial, SRGBColorSpace, type BufferGeometry, type Vector3 } from "three";
import type { FortuneKind } from "../../level/fortunes";
import type { Level } from "../../level/Level";
import type { LuckyGate, LuckyLane } from "../../level/LuckyGate";
import { CaramelView } from "../CaramelView";
import { ArchBuilder } from "./ArchBuilder";
import { paintFortune } from "./fortunePictures";

const RANGE = 170; // m
const TURN_TIME = 0.4; // s
const CELL = 256; // px
const PICTURES: readonly (FortuneKind | "unknown")[] = ["unknown", "jackpot", "boost", "gift", "syrup", "nothing"];
const [COLUMNS, ROWS] = [3, 2];

/** One disc: a question mark in front, and what the road really has on its back. */
class Disc {
  readonly mesh: Mesh<BufferGeometry, MeshStandardMaterial>;
  private turned = 0;

  constructor(
    private readonly lane: LuckyLane,
    material: MeshStandardMaterial,
  ) {
    this.mesh = new Mesh(Disc.twoSides(), material);
    this.show("unknown", 0);
  }

  reset(): void {
    this.turned = 0;
    this.mesh.rotation.y = 0;
  }

  update(dt: number, isOpen: boolean): void {
    if (!isOpen) return;
    if (this.turned === 0) this.show(this.lane.fortune.kind, 1);
    this.turned = Math.min(1, this.turned + dt / TURN_TIME);
    this.mesh.rotation.y = Math.PI * this.turned ** 0.6;
  }

  /** Puts a picture on the front (0) or on the back (1). */
  private show(picture: (typeof PICTURES)[number], side: 0 | 1): void {
    const i = PICTURES.indexOf(picture);
    const [column, row] = [i % COLUMNS, Math.floor(i / COLUMNS)];
    const uv = this.mesh.geometry.getAttribute("uv") as BufferAttribute;
    const position = this.mesh.geometry.getAttribute("position");
    const half = uv.count / 2;
    for (let k = side * half; k < (side + 1) * half; k++) {
      const x = (position.getX(k) / ArchBuilder.DISC_RADIUS) * (side ? -1 : 1);
      const y = position.getY(k) / ArchBuilder.DISC_RADIUS;
      uv.setXY(k, (column + 0.5 + x * 0.49) / COLUMNS, 1 - (row + 0.5 - y * 0.49) / ROWS);
    }
    uv.needsUpdate = true;
  }

  private static twoSides(): BufferGeometry {
    const circle = new CircleGeometry(ArchBuilder.DISC_RADIUS, 36);
    const position = circle.getAttribute("position");
    const corners: number[] = [];
    const normals: number[] = [];
    const index: number[] = [];
    const around = Array.from(circle.index!.array);
    for (const side of [1, -1]) {
      const first = corners.length / 3;
      for (let i = 0; i < position.count; i++) {
        corners.push(position.getX(i), position.getY(i), side * 0.02);
        normals.push(0, 0, side);
      }
      for (let i = 0; i < around.length; i += 3) index.push(first + around[i]!, first + around[i + (side > 0 ? 1 : 2)]!, first + around[i + (side > 0 ? 2 : 1)]!);
    }
    circle.setAttribute("position", new BufferAttribute(new Float32Array(corners), 3));
    circle.setAttribute("normal", new BufferAttribute(new Float32Array(normals), 3));
    circle.setAttribute("uv", new BufferAttribute(new Float32Array((corners.length / 3) * 2), 2));
    circle.setIndex(index);
    return circle;
  }
}

/** One gate: three discs, and the caramel that may lie behind them. */
class GateView {
  readonly group = new Group();
  private readonly discs: readonly Disc[];
  private readonly caramel = new Map<LuckyLane, CaramelView>();

  constructor(
    private readonly gate: LuckyGate,
    level: Level,
    material: MeshStandardMaterial,
  ) {
    const { at } = gate.plan;
    this.discs = gate.lanes.map((lane) => {
      const disc = new Disc(lane, material);
      disc.mesh.position.set(lane.x, level.hills.heightAt(at) + ArchBuilder.DISC_HEIGHT, -at);
      const caramel = new CaramelView(level, lane.pads.map(({ plan }) => ({ from: plan.at, length: 5, x: plan.x, halfWidth: 1.05 })));
      this.caramel.set(lane, caramel);
      this.group.add(disc.mesh, caramel.mesh);
      return disc;
    });
  }

  reset(): void {
    for (const disc of this.discs) disc.reset();
  }

  update(dt: number, viewer: Vector3): void {
    const { gate, group } = this;
    const ahead = viewer.z + gate.plan.at;
    group.visible = ahead < RANGE && ahead > -60;
    if (!group.visible) return;
    for (const disc of this.discs) disc.update(dt, gate.taken !== null);
    for (const [lane, { mesh }] of this.caramel) mesh.visible = lane.pads.some(({ isThere }) => isThere);
    for (const view of this.caramel.values()) if (view.mesh.visible) view.update(dt);
  }
}

/** Everything about the lucky gates that changes during a run. */
export class LuckyDiscs {
  readonly group = new Group();
  private readonly gates: readonly GateView[];

  constructor(level: Level) {
    const material = new MeshStandardMaterial({ map: LuckyDiscs.paint(), roughness: 0.45, emissive: "#ffffff", emissiveIntensity: 0.12 });
    this.gates = level.gates.map((gate) => new GateView(gate, level, material));
    for (const { group } of this.gates) this.group.add(group);
  }

  reset(): void {
    for (const gate of this.gates) gate.reset();
  }

  update(dt: number, viewer: Vector3): void {
    for (const gate of this.gates) gate.update(dt, viewer);
  }

  private static paint(): CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = CELL * COLUMNS;
    canvas.height = CELL * ROWS;
    const pen = canvas.getContext("2d")!;
    PICTURES.forEach((picture, i) => {
      pen.save();
      pen.translate((i % COLUMNS) * CELL, Math.floor(i / COLUMNS) * CELL);
      paintFortune(pen, picture, CELL);
      pen.restore();
    });
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 8;
    return texture;
  }
}
