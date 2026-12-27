import {
  Color,
  ConeGeometry,
  CylinderGeometry,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  LatheGeometry,
  Matrix4,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
  type BufferGeometry,
  type Material,
} from "three";
import { PROP_BUILDS, type Prop, type PropKind } from "../level/Prop";
import type { Materials } from "./Materials";
import { MeshWriter } from "./MeshWriter";
import { cactus } from "./scenery/Canyon";
import { gumdrop } from "./scenery/sweets";

const DRAW_RANGE = 170; // m ahead of the donut
const BEHIND = 9; // m
const ONE = new Vector3(1, 1, 1);
/** Kinds that come in many colours. */
const TINTS: Partial<Record<PropKind, readonly Color[]>> = {
  gumdrop: ["#ff5f9a", "#58cfa8", "#ffb02e", "#8f6ae6", "#5cb8ff"].map((hex) => new Color(hex)),
};
const size = (x: number, y: number, z: number) => new Vector3(x, y, z);

/** Cups, crates, snowmen and the rest. One draw call per kind. */
export class PropView {
  readonly group = new Group();
  private readonly sets: { mesh: InstancedMesh; props: Prop[]; tints?: readonly Color[] }[] = [];
  private readonly matrix = new Matrix4();

  constructor(props: readonly Prop[], materials: Materials) {
    for (const kind of Object.keys(PROP_BUILDS) as PropKind[]) {
      const mine = props.filter((prop) => prop.kind === kind);
      if (mine.length === 0) continue;
      const material: Material = kind === "crate" ? materials.surface("wood") : kind === "gumdrop" ? materials.carPaint : materials.trim;
      const mesh = new InstancedMesh(this.shape(kind), material, mine.length);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      const tints = TINTS[kind];
      if (tints) mine.forEach((_, i) => mesh.setColorAt(i, tints[i % tints.length]!));
      this.sets.push({ mesh, props: mine, tints });
      this.group.add(mesh);
    }
  }

  /** Draws only what is near, so a long street costs no more than a short one. */
  update(donutZ: number): void {
    for (const { mesh, props, tints } of this.sets) {
      let shown = 0;
      props.forEach(({ position, orientation }, i) => {
        const ahead = donutZ - position.z;
        if (ahead < -BEHIND || ahead > DRAW_RANGE) return;
        if (tints) mesh.setColorAt(shown, tints[i % tints.length]!);
        mesh.setMatrixAt(shown++, this.matrix.compose(position, orientation, ONE));
      });
      mesh.count = shown;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  }

  private shape(kind: PropKind): BufferGeometry {
    const writer = new MeshWriter();
    const down = -PROP_BUILDS[kind].height / 2;
    const draw: Record<PropKind, () => void> = {
      cup: () => this.cup(writer, down),
      cone: () => this.cone(writer, down),
      crate: () => this.crate(writer),
      milk: () => this.milk(writer, down),
      snowman: () => this.snowman(writer, down),
      gift: () => this.gift(writer),
      barrel: () => this.barrel(writer, down),
      pumpkin: () => this.pumpkin(writer, down),
      popcorn: () => this.popcorn(writer, down),
      cactus: () => writer.add(cactus(), new Matrix4().makeScale(1.15, 1.15, 1.15).setPosition(0, down, 0), new Color("#ffffff")),
      chest: () => this.chest(writer, down),
      gumdrop: () => writer.add(gumdrop(), new Matrix4().makeScale(0.68, 0.62, 0.68).setPosition(0, down, 0), new Color("#ffffff")),
    };
    draw[kind]();
    return writer.build();
  }

  /** Turned shape with colour bands. Points are [radius, height, colour]. */
  private turned(writer: MeshWriter, down: number, points: readonly (readonly [number, number, string])[]): void {
    for (let i = 0; i + 1 < points.length; i++) {
      const [r0, y0, colour] = points[i]!;
      const [r1, y1] = points[i + 1]!;
      const ring = new LatheGeometry([new Vector2(r0, y0 + down), new Vector2(r1, y1 + down)], 22);
      writer.add(ring, new Matrix4(), new Color(colour));
    }
  }

  private cup(writer: MeshWriter, down: number): void {
    const [paper, sleeve, lid] = ["#f6f1e7", "#b98656", "#4a2f25"];
    this.turned(writer, down, [
      [0, 0, paper], [0.25, 0, paper], [0.275, 0.26, paper], [0.283, 0.26, sleeve], [0.316, 0.66, sleeve],
      [0.306, 0.66, paper], [0.33, 0.92, lid], [0.352, 0.92, lid], [0.352, 0.97, lid], [0.32, 0.985, lid],
      [0.31, 1.045, lid], [0.28, 1.05, lid], [0, 1.03, lid],
    ]);
  }

  private cone(writer: MeshWriter, down: number): void {
    const [orange, white] = ["#f0641e", "#f7f3ea"];
    writer.box(size(0.5, 0.05, 0.5), new Matrix4().setPosition(0, down + 0.025, 0), new Color(orange));
    this.turned(writer, down, [
      [0.2, 0.05, orange], [0.158, 0.28, white], [0.125, 0.45, orange], [0.09, 0.62, white], [0.07, 0.72, orange], [0.045, 0.8, orange], [0, 0.805, orange],
    ]);
  }

  private crate(writer: MeshWriter): void {
    const [plank, frame] = [new Color("#fff3df"), new Color("#d8b98e")];
    writer.box(size(0.66, 0.66, 0.66), new Matrix4(), plank, 0.7);
    for (const a of [-1, 1]) {
      for (const b of [-1, 1]) {
        writer.box(size(0.1, 0.74, 0.1), new Matrix4().setPosition(a * 0.32, 0, b * 0.32), frame, 0.7);
        writer.box(size(0.74, 0.1, 0.1), new Matrix4().setPosition(0, a * 0.32, b * 0.32), frame, 0.7);
        writer.box(size(0.1, 0.1, 0.74), new Matrix4().setPosition(a * 0.32, b * 0.32, 0), frame, 0.7);
      }
      const slant = new Matrix4().makeRotationZ(Math.PI / 4).setPosition(0, 0, a * 0.34);
      writer.box(size(0.78, 0.09, 0.05), slant, frame, 0.7);
    }
  }

  private milk(writer: MeshWriter, down: number): void {
    const [white, blue] = [new Color("#f7f6f1"), new Color("#2f7fc4")];
    writer.box(size(0.5, 0.8, 0.5), new Matrix4().setPosition(0, down + 0.4, 0), white);
    writer.box(size(0.508, 0.26, 0.508), new Matrix4().setPosition(0, down + 0.2, 0), blue);
    const [h, top, ridge] = [0.25, down + 0.8, down + 1.04];
    const p = (x: number, y: number, z: number) => new Vector3(x, y, z);
    writer.quad([p(-h, top, h), p(h, top, h), p(h, ridge, 0.02), p(-h, ridge, 0.02)], blue);
    writer.quad([p(h, top, -h), p(-h, top, -h), p(-h, ridge, -0.02), p(h, ridge, -0.02)], blue);
    writer.quad([p(h, top, h), p(h, top, -h), p(h, ridge, 0), p(h, ridge, 0)], white);
    writer.quad([p(-h, top, -h), p(-h, top, h), p(-h, ridge, 0), p(-h, ridge, 0)], white);
    writer.box(size(0.5, 0.12, 0.04), new Matrix4().setPosition(0, down + 1.09, 0), white);
  }

  private snowman(writer: MeshWriter, down: number): void {
    const [snow, coal, carrot, scarf] = [new Color("#f7faff"), new Color("#23262b"), new Color("#f07a1f"), new Color("#c9283a")];
    const ball = (radius: number, y: number) => writer.add(new SphereGeometry(radius, 18, 12), new Matrix4().setPosition(0, down + y, 0), snow);
    ball(0.35, 0.3);
    ball(0.25, 0.74);
    ball(0.175, 1.05);
    writer.add(new TorusGeometry(0.165, 0.045, 8, 20).rotateX(Math.PI / 2), new Matrix4().setPosition(0, down + 0.92, 0), scarf);
    writer.box(size(0.09, 0.26, 0.03), new Matrix4().makeRotationZ(0.2).setPosition(0.13, down + 0.8, 0.22), scarf);
    writer.add(new ConeGeometry(0.03, 0.2, 8).rotateX(Math.PI / 2), new Matrix4().setPosition(0, down + 1.05, 0.25), carrot);
    const pebble = new SphereGeometry(0.022, 8, 6);
    for (const [x, y, z] of [[-0.062, 1.11, 0.155], [0.062, 1.11, 0.155], [0, 0.82, 0.237], [0, 0.7, 0.247]] as const) {
      writer.add(pebble, new Matrix4().setPosition(x, down + y, z), coal);
    }
    writer.add(new CylinderGeometry(0.2, 0.2, 0.02, 20), new Matrix4().setPosition(0, down + 1.17, 0), coal);
    writer.add(new CylinderGeometry(0.125, 0.135, 0.17, 20), new Matrix4().setPosition(0, down + 1.26, 0), coal);
  }

  private gift(writer: MeshWriter): void {
    const [paper, ribbon] = [new Color("#1f7a55"), new Color("#ffd45a")];
    writer.box(size(0.62, 0.52, 0.62), new Matrix4().setPosition(0, -0.07, 0), paper);
    writer.box(size(0.66, 0.12, 0.66), new Matrix4().setPosition(0, 0.2, 0), paper);
    writer.box(size(0.1, 0.665, 0.672), new Matrix4().setPosition(0, 0.005, 0), ribbon);
    writer.box(size(0.672, 0.665, 0.1), new Matrix4().setPosition(0, 0.005, 0), ribbon);
    for (const side of [-1, 1]) {
      const loop = new TorusGeometry(0.085, 0.026, 8, 18).scale(1.3, 0.8, 1);
      writer.add(loop, new Matrix4().makeRotationZ(side * 0.35).setPosition(side * 0.1, 0.32, 0), ribbon);
    }
  }

  /** A pirate would know what to do. */
  private chest(writer: MeshWriter, down: number): void {
    const [wood, gold, shine] = [new Color("#8a4f22"), new Color("#ffc53a"), new Color("#ffe27a")];
    writer.box(size(0.84, 0.4, 0.56), new Matrix4().setPosition(0, down + 0.2, 0), wood);
    writer.add(new CylinderGeometry(0.28, 0.28, 0.84, 18, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), new Matrix4().makeRotationX(-0.5).setPosition(0, down + 0.44, -0.04), wood);
    for (const x of [-0.3, 0.3]) writer.box(size(0.09, 0.42, 0.59), new Matrix4().setPosition(x, down + 0.2, 0), gold);
    writer.box(size(0.16, 0.18, 0.04), new Matrix4().setPosition(0, down + 0.36, 0.29), gold);
    for (let i = 0; i < 9; i++) writer.add(new SphereGeometry(0.07, 8, 6), new Matrix4().setPosition(-0.32 + i * 0.08, down + 0.43, 0.2 - (i % 3) * 0.06), shine);
  }

  private barrel(writer: MeshWriter, down: number): void {
    const [wood, dark, iron] = ["#a9733f", "#94622f", "#4d4f53"];
    this.turned(writer, down, [
      [0, 0, dark], [0.29, 0, wood], [0.318, 0.13, iron], [0.332, 0.2, wood], [0.36, 0.42, iron], [0.362, 0.48, wood],
      [0.36, 0.56, iron], [0.357, 0.62, wood], [0.33, 0.82, iron], [0.314, 0.89, wood], [0.29, 1, dark], [0.26, 0.98, dark], [0, 0.97, dark],
    ]);
  }

  private pumpkin(writer: MeshWriter, down: number): void {
    const [orange, deep, stalk] = [new Color("#e8771d"), new Color("#c95a10"), new Color("#64702d")];
    const ribs = 9;
    for (let i = 0; i < ribs; i++) {
      const angle = (i / ribs) * Math.PI * 2;
      const rib = new SphereGeometry(0.2, 12, 12).scale(1, 1.34, 0.82);
      const place = new Matrix4().makeRotationY(-angle).setPosition(Math.cos(angle) * 0.19, down + 0.27, Math.sin(angle) * 0.19);
      writer.add(rib, place, i % 2 ? orange : deep);
    }
    writer.add(new CylinderGeometry(0.025, 0.05, 0.16, 7), new Matrix4().makeRotationZ(0.25).setPosition(0, down + 0.55, 0), stalk);
  }

  private popcorn(writer: MeshWriter, down: number): void {
    const [red, white] = [new Color("#d8263c"), new Color("#fff6ea")];
    const [low, high, top] = [0.19, 0.29, 0.6];
    const corner = (i: number, radius: number, y: number) => {
      const angle = Math.PI / 4 + (i * Math.PI) / 2;
      return new Vector3(Math.cos(angle) * radius * 1.35, down + y, Math.sin(angle) * radius * 1.35);
    };
    const stripes = 5;
    for (let side = 0; side < 4; side++) {
      const [a, b, c, d] = [corner(side + 1, low, 0), corner(side, low, 0), corner(side, high, top), corner(side + 1, high, top)];
      for (let i = 0; i < stripes; i++) {
        const at = (p: Vector3, q: Vector3, t: number) => p.clone().lerp(q, t);
        const [t0, t1] = [i / stripes, (i + 1) / stripes];
        writer.quad([at(a, b, t0), at(a, b, t1), at(d, c, t1), at(d, c, t0)], i % 2 ? white : red);
      }
    }
    const kernel = new IcosahedronGeometry(0.078, 0);
    for (let i = 0; i < 26; i++) {
      const far = Math.sqrt(i / 26) * 0.26;
      const angle = i * 2.39996;
      const y = down + top + 0.02 + (1 - far / 0.26) * 0.17 + (i % 3) * 0.015;
      writer.add(kernel, new Matrix4().setPosition(Math.cos(angle) * far, y, Math.sin(angle) * far), new Color(i % 4 ? "#fff3cf" : "#ffdf8a"));
    }
  }
}
