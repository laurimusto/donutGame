import {
  BufferAttribute,
  CapsuleGeometry,
  Color,
  Group,
  InstancedMesh,
  LatheGeometry,
  MathUtils,
  Matrix4,
  Mesh,
  MeshPhysicalMaterial,
  Quaternion,
  Vector2,
  Vector3,
  type BufferGeometry,
} from "three";
import type { BodyShape, Icing, Outfit } from "../looks/Cosmetic";
import type { DonutSpec } from "../mods/DonutSpec";
import type { ModLevels } from "../mods/ModLoadout";
import type { Outline } from "../physics/Outline";
import { seededRandom } from "../seededRandom";
import { DonutGeometry } from "./DonutGeometry";
import { CosmicRing } from "./CosmicRing";
import { DoughBender } from "./DoughBender";
import { BODY_BAKERS } from "./bodies";
import type { Pastry } from "./ghosts/Pastry";
import type { KitchenMaterials } from "./KitchenMaterials";
import { ToppingView } from "./ToppingView";

const MAX_SPRINKLES = 300;
const FULL_LEVEL = 10;

/** The donut you see. Upgrades change how it looks, and so does the outfit. */
export class DonutModel {
  readonly group = new Group();
  private parts: Mesh[] = [];
  private bender!: DoughBender;
  private readonly dough: MeshPhysicalMaterial;
  private readonly icing: MeshPhysicalMaterial;
  private readonly sprinkle = new MeshPhysicalMaterial({ roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.12 });
  private readonly jam = new MeshPhysicalMaterial({ color: "#8f0d1f", roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.04 });
  private readonly bottle = new MeshPhysicalMaterial({ vertexColors: true, roughness: 0.12, clearcoat: 1 });
  /** Fresh dough, where the donut is torn. */
  private readonly fluff = new MeshPhysicalMaterial({ color: "#f2d08e", roughness: 0.95 });
  /** Everything that brings its own colours. */
  private readonly crumb: MeshPhysicalMaterial;
  private readonly pastries = new Map<BodyShape, Pastry>();
  private readonly toppings = new ToppingView();

  constructor(materials: KitchenMaterials) {
    this.dough = materials.dough();
    this.icing = materials.icing();
    this.crumb = materials.crumb();
  }

  /** Rebuilds the donut for a new set of upgrades or a new outfit. */
  dress(spec: DonutSpec, mods: ModLevels, { body, icing, topping }: Outfit): void {
    this.clear();
    const geometry = new DonutGeometry(spec.shape);
    this.bender = new DoughBender(spec.shape);
    const share = (id: string) => Math.min(1, (mods[id] ?? 0) / FULL_LEVEL);
    this.paint(icing, share("glaze"), share("crust"), share("honey"));

    if (body.shape === "cosmic") {
      const { ringRadius, tubeRadius } = spec.shape;
      for (const part of new CosmicRing(ringRadius, tubeRadius).parts) this.addMesh(part);
      return;
    }
    if (body.shape !== "donut") return this.addPastry(body.shape, spec, mods);
    this.addPart(geometry.dough(), this.dough);
    this.addPart(this.coat(geometry, icing), this.icing);
    this.addSprinkles(geometry, mods.studs ?? 0, icing.sprinkles);
    const top = this.toppings.build(topping, geometry);
    if (top) this.addMesh(top);
    if (mods.jelly) this.addPart(geometry.jam(share("jelly")), this.jam);
    this.knead(spec.outline);
    if (mods.fizz) this.addPart(this.bottleGeometry(spec), this.bottle); // glass does not bend
  }

  /** Something else rolls instead of the donut. It has no icing, but the soda bottle fits everywhere. */
  private addPastry(shape: Exclude<BodyShape, "donut" | "cosmic">, spec: DonutSpec, mods: ModLevels): void {
    const pastry = this.pastries.get(shape) ?? BODY_BAKERS[shape]();
    this.pastries.set(shape, pastry);
    const share = spec.shape.outerRadius / pastry.radius;
    this.addPart(pastry.geometry.clone().scale(share, share, share), shape === "bagel" ? this.dough : this.crumb);
    if (shape === "bagel") this.dough.color.set("#ffffff");
    this.knead(spec.outline);
    if (mods.fizz) this.addPart(this.bottleGeometry(spec), this.bottle);
  }

  /** The parts that can be cut into slices. Sprinkles fly on their own. */
  get solid(): readonly Mesh[] {
    return this.parts.filter((part): part is Mesh => part instanceof Mesh && !(part instanceof InstancedMesh) && part.material !== this.bottle);
  }

  /** What the donut looks like inside. */
  get inside(): MeshPhysicalMaterial {
    return this.fluff;
  }

  /** Pushes dough, icing and everything on it into another outline. */
  knead(outline: Outline): void {
    this.bender.bend(outline);
    for (const { geometry } of this.parts) if (geometry.userData.columns) DonutGeometry.smooth(geometry);
  }

  /** Glaze makes it wet, crust bakes it darker, honey makes the dough shine. */
  private paint(look: Icing, wet: number, baked: number, sticky: number): void {
    const { metal = 0, shimmer = 0, glow = 0 } = look;
    this.icing.color.set(look.colour).lerp(new Color(look.wet), wet);
    this.icing.metalness = metal;
    this.icing.roughness = MathUtils.lerp(0.4 - wet * 0.3, 0.16, metal);
    this.icing.clearcoat = 0.45 + wet * 0.55;
    this.icing.clearcoatRoughness = 0.22 - wet * 0.19;
    this.icing.iridescence = shimmer;
    this.icing.emissive.set(look.wet);
    this.icing.emissiveIntensity = glow;
    this.dough.color.set(look.dough).lerp(new Color("#a8693a"), baked * 0.55);
    this.dough.clearcoat = Math.min(1, 0.08 + sticky * 0.9 + wet * 0.2);
    this.dough.clearcoatRoughness = 0.5 - sticky * 0.42;
  }

  private coat(geometry: DonutGeometry, look: Icing): BufferGeometry {
    const coat = geometry.icing();
    const { rainbow } = look;
    if (!rainbow) return coat;
    const colours = coat.getAttribute("color");
    const uv = coat.getAttribute("uv");
    const paint = new Color();
    for (let i = 0; i < colours.count; i++) {
      paint.setHSL(((uv.getX(i) / 4) * rainbow.bands) % 1, rainbow.saturation, rainbow.light).multiplyScalar(colours.getX(i));
      colours.setXYZ(i, paint.r, paint.g, paint.b);
    }
    return coat;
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
    this.bender.remember(mesh);
    this.group.add(mesh);
  }

  private addSprinkles(geometry: DonutGeometry, level: number, colours: readonly string[]): void {
    const wanted = Math.min(MAX_SPRINKLES, 105 + level * 18);
    const size = 1 + level * 0.038;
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
      mesh.setColorAt(placed.length, colour.set(colours[Math.floor(random() * colours.length)]!));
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
      paint.set(y > 0.362 ? "#f4c542" : "#16563b").toArray(colours, i * 3);
    }
    geometry.setAttribute("color", new BufferAttribute(colours, 3));
    geometry.rotateZ(-Math.PI / 2);
    return geometry;
  }
}
