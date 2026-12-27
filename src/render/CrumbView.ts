import { AdditiveBlending, CanvasTexture, Group, IcosahedronGeometry, MathUtils, Mesh, MeshStandardMaterial, Sprite, SpriteMaterial, SRGBColorSpace, Vector3, type BufferGeometry } from "three";
import type { Crumb } from "../level/CrumbField";
import { seededRandom } from "../seededRandom";

const RANGE = 150; // m
const SIZE = 0.3; // m
const POP_TIME = 0.4; // s
/** From this distance on, the glint stays as big on the screen as it is, m. */
const CLEAR = 32;

/** One crumb, turning slowly, with a glint you can see from far away. */
class Treasure {
  readonly group = new Group();
  private popping = 0;

  constructor(
    readonly crumb: Crumb,
    private readonly nugget: Mesh,
    private readonly glint: Sprite,
    /** You see it from here on, m. */
    private readonly range: number,
  ) {
    this.group.add(nugget, glint);
  }

  reset(): void {
    this.popping = this.crumb.taken ? POP_TIME : 0;
  }

  update(dt: number, time: number, viewer: Vector3, donut: Vector3): void {
    const { crumb, group, nugget, glint } = this;
    if (crumb.taken) this.popping += dt;
    const ahead = viewer.z - crumb.position.z;
    group.visible = this.popping < POP_TIME && ahead > -2 && ahead < this.range;
    if (!group.visible) return;
    const t = this.popping / POP_TIME;
    group.position.copy(crumb.position).lerp(donut, t * t);
    group.position.y += Math.sin(time * 2.2 + crumb.index) * 0.07 + Math.sin(t * Math.PI) * 0.8;
    nugget.rotation.set(time * 0.9, time * 1.7 + t * 9, 0);
    nugget.scale.setScalar(1 - t * t);
    const twinkle = 0.55 + 0.45 * Math.sin(time * 5.3 + crumb.index * 2) * Math.sin(time * 3.1);
    glint.scale.setScalar((0.95 + twinkle * 0.7) * Math.max(1, ahead / CLEAR) * (1 + t * 2));
    glint.material.rotation = time * 0.5;
    glint.material.opacity = (0.45 + 0.55 * twinkle) * (1 - t) * MathUtils.smoothstep(ahead, 1, 5) * (1 - MathUtils.smoothstep(ahead, this.range * 0.4, this.range));
  }
}

/** The golden crumbs of a street that are still to find. */
export class CrumbView {
  readonly group = new Group();
  private readonly treasures: Treasure[];
  private time = 0;

  /** @param sight how far you can see in the fog, m */
  constructor(crumbs: readonly Crumb[], sight?: number) {
    const gold = new MeshStandardMaterial({ color: "#ffc53a", metalness: 0.7, roughness: 0.2, emissive: "#d98600", emissiveIntensity: 0.55, flatShading: true });
    const star = crumbs.length > 0 ? CrumbView.star() : null;
    this.treasures = crumbs.map((crumb) => {
      const nugget = new Mesh(CrumbView.nugget(crumb.index), gold);
      nugget.castShadow = true;
      const glint = new Sprite(new SpriteMaterial({ map: star, color: "#ffe9a8", transparent: true, depthWrite: false, blending: AdditiveBlending, fog: false }));
      return new Treasure(crumb, nugget, glint, sight ? sight * 0.8 : RANGE);
    });
    for (const { group } of this.treasures) this.group.add(group);
  }

  reset(): void {
    for (const treasure of this.treasures) treasure.reset();
  }

  update(dt: number, viewer: Vector3, donut: Vector3): void {
    this.time += dt;
    for (const treasure of this.treasures) treasure.update(dt, this.time, viewer, donut);
  }

  /** A lump with corners. No two are the same. */
  private static nugget(seed: number): BufferGeometry {
    const geometry = new IcosahedronGeometry(SIZE, 1);
    const position = geometry.getAttribute("position");
    const spot = new Vector3();
    // Corners that belong together have the same place, so they get the same dent.
    const dents = new Map<string, number>();
    const random = seededRandom(seed + 11);
    for (let i = 0; i < position.count; i++) {
      spot.fromBufferAttribute(position, i);
      const key = spot.toArray().map((value) => value.toFixed(3)).join();
      const dent = dents.get(key) ?? 0.72 + random() * 0.5;
      dents.set(key, dent);
      spot.multiplyScalar(dent);
      position.setXYZ(i, spot.x, spot.y * 0.85, spot.z);
    }
    geometry.computeVertexNormals();
    return geometry;
  }

  /** A star of light with four long rays. */
  private static star(): CanvasTexture {
    const size = 128;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const pen = canvas.getContext("2d")!;
    pen.translate(size / 2, size / 2);
    const glow = pen.createRadialGradient(0, 0, 0, 0, 0, size * 0.32);
    glow.addColorStop(0, "rgb(255 255 255 / .95)");
    glow.addColorStop(0.25, "rgb(255 220 130 / .45)");
    glow.addColorStop(1, "rgb(255 190 60 / 0)");
    pen.fillStyle = glow;
    pen.fillRect(-size / 2, -size / 2, size, size);
    pen.fillStyle = "#fff";
    for (let ray = 0; ray < 4; ray++) {
      pen.rotate(Math.PI / 2);
      pen.beginPath();
      pen.moveTo(0, -3.4);
      pen.lineTo(size * 0.47, 0);
      pen.lineTo(0, 3.4);
      pen.fill();
    }
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    return texture;
  }
}
