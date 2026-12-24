import { Color, Group, InstancedMesh, LatheGeometry, Matrix4, Vector2, Vector3, type BufferGeometry, type Material } from "three";
import { PROP_BUILDS, type Prop, type PropKind } from "../level/Prop";
import type { Materials } from "./Materials";
import { MeshWriter } from "./MeshWriter";

const ONE = new Vector3(1, 1, 1);
const size = (x: number, y: number, z: number) => new Vector3(x, y, z);

/** Cups, cones, crates and milk. One draw call per kind. */
export class PropView {
  readonly group = new Group();
  private readonly sets: { mesh: InstancedMesh; props: Prop[] }[] = [];
  private readonly matrix = new Matrix4();

  constructor(props: readonly Prop[], materials: Materials) {
    for (const kind of Object.keys(PROP_BUILDS) as PropKind[]) {
      const mine = props.filter((prop) => prop.kind === kind);
      if (mine.length === 0) continue;
      const material: Material = kind === "crate" ? materials.wood : materials.trim;
      const mesh = new InstancedMesh(this.shape(kind), material, mine.length);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      this.sets.push({ mesh, props: mine });
      this.group.add(mesh);
    }
    this.place(true);
  }

  /** Only things that were hit can move, so only those are updated. */
  update(): void {
    this.place(false);
  }

  /** Puts everything back, for the next run. */
  reset(): void {
    this.place(true);
  }

  private place(all: boolean): void {
    for (const { mesh, props } of this.sets) {
      let changed = false;
      props.forEach((prop, i) => {
        if (!all && !prop.isKnocked) return;
        mesh.setMatrixAt(i, this.matrix.compose(prop.position, prop.orientation, ONE));
        changed = true;
      });
      if (changed) mesh.instanceMatrix.needsUpdate = true;
    }
  }

  private shape(kind: PropKind): BufferGeometry {
    const writer = new MeshWriter();
    const { height } = PROP_BUILDS[kind];
    const down = -height / 2;
    if (kind === "cup") this.cup(writer, down);
    else if (kind === "cone") this.cone(writer, down);
    else if (kind === "crate") this.crate(writer);
    else this.milk(writer, down);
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
}
