import {
  BufferAttribute,
  CapsuleGeometry,
  Color,
  Group,
  InstancedMesh,
  LatheGeometry,
  Matrix4,
  Mesh,
  MeshPhysicalMaterial,
  Quaternion,
  Vector2,
  Vector3,
  type BufferGeometry,
} from "three";
import type { ModLevels } from "../mods/ModLoadout";
import type { DonutSpec } from "../mods/DonutSpec";
import { DonutGeometry } from "./DonutGeometry";
import type { Materials } from "./Materials";
import { seededRandom } from "./seededRandom";

const SPRINKLE_COLOURS = ["#ffffff", "#ffd447", "#46d3b4", "#4a9cf0", "#e23b52", "#ff9736"];
const MAX_SPRINKLES = 300;
const ICING_MATT = new Color("#f58db4");
const ICING_WET = new Color("#ef4f8c");

/** The donut you see. Every mod changes how it looks, not only how it rolls. */
export class DonutModel {
  readonly group = new Group();
  private parts: Mesh[] = [];
  private readonly dough: MeshPhysicalMaterial;
  private readonly icing: MeshPhysicalMaterial;
  private readonly sprinkle = new MeshPhysicalMaterial({ roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.12 });
  private readonly jam = new MeshPhysicalMaterial({ color: "#8f0d1f", roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.04 });
  private readonly bottle = new MeshPhysicalMaterial({ vertexColors: true, roughness: 0.12, clearcoat: 1 });

  constructor(materials: Materials) {
    this.dough = materials.dough();
    this.icing = materials.icing("#f58db4");
  }

  /** Rebuilds the donut for a new set of mods. */
  dress(spec: DonutSpec, mods: ModLevels): void {
    this.clear();
    const geometry = new DonutGeometry(spec.shape);
    const wet = Math.min(1, (mods.glaze ?? 0) / 8);
    this.icing.color.lerpColors(ICING_MATT, ICING_WET, wet);
    this.icing.roughness = 0.4 - wet * 0.3;
    this.icing.clearcoat = 0.45 + wet * 0.55;
    this.icing.clearcoatRoughness = 0.22 - wet * 0.19;
    this.dough.clearcoat = 0.08 + wet * 0.8;
    this.dough.clearcoatRoughness = 0.5 - wet * 0.4;

    this.addPart(geometry.dough(), this.dough);
    this.addPart(geometry.icing(), this.icing);
    this.addSprinkles(geometry, mods.studs ?? 0);
    if (mods.jelly) this.addPart(geometry.jam(mods.jelly / 8), this.jam);
    if (mods.fizz) this.addPart(this.bottleGeometry(spec), this.bottle);
  }

  private clear(): void {
    for (const part of this.parts) {
      this.group.remove(part);
      part.geometry.dispose();
      if (part instanceof InstancedMesh) part.dispose();
    }
    this.parts = [];
  }

  private addPart(geometry: BufferGeometry, material: MeshPhysicalMaterial): void {
    this.addMesh(new Mesh(geometry, material));
  }

  private addMesh(mesh: Mesh): void {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.parts.push(mesh);
    this.group.add(mesh);
  }

  private addSprinkles(geometry: DonutGeometry, level: number): void {
    const wanted = Math.min(MAX_SPRINKLES, 105 + level * 22);
    const size = 1 + level * 0.045;
    const mesh = new InstancedMesh(new CapsuleGeometry(0.0092 * size, 0.05 * size, 3, 8), this.sprinkle, wanted);
    const random = seededRandom(77);
    const placed: Vector3[] = [];
    const point = { position: new Vector3(), normal: new Vector3() };
    const matrix = new Matrix4();
    const lay = new Quaternion();
    const along = new Vector3();
    const up = new Vector3(0, 1, 0);
    const colour = new Color();

    for (let tries = 0; placed.length < wanted && tries < 9000; tries++) {
      const u = random() * Math.PI * 2;
      const v = geometry.icingStart(u) + 0.17 + random() * (geometry.icingEnd(u) - geometry.icingStart(u) - 0.34);
      // The outside of the ring is longer than the inside: keep the spread even.
      if (random() > (0.36 + 0.19 * Math.cos(v)) / 0.55) continue;
      geometry.surface(u, v, 0.028, point);
      if (placed.some((other) => other.distanceToSquared(point.position) < 0.0024)) continue;

      along.set(random() - 0.5, random() - 0.5, random() - 0.5);
      along.addScaledVector(point.normal, -along.dot(point.normal)).normalize();
      lay.setFromUnitVectors(up, along);
      matrix.makeRotationFromQuaternion(lay).setPosition(point.position);
      mesh.setMatrixAt(placed.length, matrix);
      mesh.setColorAt(placed.length, colour.set(SPRINKLE_COLOURS[Math.floor(random() * SPRINKLE_COLOURS.length)]!));
      placed.push(point.position.clone());
    }
    mesh.count = placed.length;
    this.addMesh(mesh);
  }

  /** A soda bottle pushed through the hole. */
  private bottleGeometry(spec: DonutSpec): BufferGeometry {
    const wide = Math.min(0.125, spec.ringRadius - spec.tubeRadius - 0.035);
    const outline: [number, number][] = [
      [0, -0.36], [wide * 0.8, -0.36], [wide, -0.33], [wide, 0.1], [wide * 0.92, 0.18],
      [wide * 0.45, 0.3], [wide * 0.4, 0.36], [wide * 0.5, 0.365], [wide * 0.5, 0.41], [0, 0.415],
    ];
    const geometry = new LatheGeometry(outline.map(([r, y]) => new Vector2(r, y)), 24);
    const position = geometry.getAttribute("position");
    const colours = new Float32Array(position.count * 3);
    const paint = new Color();
    for (let i = 0; i < position.count; i++) {
      const y = position.getY(i);
      paint.set(y > 0.362 ? "#f4c542" : "#16563b");
      paint.toArray(colours, i * 3);
    }
    geometry.setAttribute("color", new BufferAttribute(colours, 3));
    geometry.rotateZ(-Math.PI / 2);
    return geometry;
  }
}
