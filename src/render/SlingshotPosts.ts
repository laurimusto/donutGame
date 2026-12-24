import {
  BufferAttribute,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  ExtrudeGeometry,
  LatheGeometry,
  Matrix4,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Shape,
  SphereGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  type BufferGeometry,
  type Material,
} from "three";
import type { KitchenMaterials } from "./KitchenMaterials";
import { MeshWriter } from "./MeshWriter";

/** The band sits this high on every post, m. */
export const BAND_AT = 0.92;
const NEW_POSTS_EVERY = 3; // levels

export interface PostLook {
  geometry: BufferGeometry;
  material: Material;
}

/** What the slingshot is made of. Better posts look better, too. */
export class SlingshotPosts {
  private readonly looks: PostLook[];

  constructor(materials: KitchenMaterials) {
    this.looks = [
      { geometry: SlingshotPosts.rollingPin(), material: materials.wood() },
      { geometry: SlingshotPosts.candyCane(), material: new MeshPhysicalMaterial({ vertexColors: true, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08 }) },
      { geometry: SlingshotPosts.whisk(), material: new MeshStandardMaterial({ vertexColors: true, metalness: 0.85, roughness: 0.22, envMapIntensity: 1.4 }) },
      { geometry: SlingshotPosts.fork(), material: new MeshStandardMaterial({ color: "#ffc24a", metalness: 0.92, roughness: 0.18, envMapIntensity: 1.5, emissive: "#6b3c00", emissiveIntensity: 0.35 }) },
    ];
  }

  /** @param level of the posts, 0 to 10 */
  lookOf(level: number): PostLook {
    return this.looks[Math.min(this.looks.length - 1, Math.floor(level / NEW_POSTS_EVERY))]!;
  }

  private static rollingPin(): BufferGeometry {
    const outline: [number, number][] = [
      [0, -0.4], [0.05, -0.4], [0.055, -0.1], [0.05, 0.05], [0.125, 0.08], [0.14, 0.13], [0.14, 1.12], [0.125, 1.17],
      [0.05, 1.19], [0.045, 1.24], [0.062, 1.34], [0.06, 1.44], [0.03, 1.5], [0, 1.505],
    ];
    const geometry = new LatheGeometry(outline.map(([r, y]) => new Vector2(r, y)), 24);
    const uv = geometry.getAttribute("uv");
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i) * 2, uv.getX(i));
    return geometry;
  }

  /** Red stripes run around it like a barber's pole. */
  private static candyCane(): BufferGeometry {
    const path = new CatmullRomCurve3(
      [[0, -0.5, 0], [0, 0.2, 0], [0, 0.9, 0], [0.01, 1.25, 0], [0.09, 1.5, 0], [0.25, 1.58, 0], [0.4, 1.48, 0], [0.45, 1.28, 0]].map(([x, y, z]) => new Vector3(x, y, z)),
      false,
      "centripetal",
    );
    const [along, around] = [220, 20];
    const geometry = new TubeGeometry(path, along, 0.1, around);
    const colour = new Float32Array(geometry.getAttribute("position").count * 3);
    const [red, green, white] = [new Color("#d9142f"), new Color("#1c9a56"), new Color("#fffaf5")];
    for (let i = 0, k = 0; i <= along; i++) {
      for (let j = 0; j <= around; j++, k++) {
        const turn = (i / along) * 15 + j / around;
        const part = turn - Math.floor(turn);
        (part < 0.42 ? red : part > 0.68 && part < 0.76 ? green : white).toArray(colour, k * 3);
      }
    }
    geometry.setAttribute("color", new BufferAttribute(colour, 3));
    return geometry;
  }

  /** A steel whisk that stands on its handle. */
  private static whisk(): BufferGeometry {
    const writer = new MeshWriter();
    const [steel, grip] = [new Color("#e6ebef"), new Color("#c43d6b")];
    const still = new Matrix4();
    writer.add(new CylinderGeometry(0.075, 0.09, 1.05, 24).translate(0, 0.02, 0), still, grip);
    writer.add(new CylinderGeometry(0.082, 0.082, 0.07, 24).translate(0, 0.57, 0), still, steel);
    writer.add(new CylinderGeometry(0.05, 0.075, 0.16, 24).translate(0, 0.68, 0), still, steel);
    const wire = new TubeGeometry(
      new CatmullRomCurve3([[0.03, 0.7], [0.1, 0.86], [0.2, 1.12], [0.21, 1.38], [0.12, 1.55], [0, 1.6], [-0.12, 1.55], [-0.21, 1.38], [-0.2, 1.12], [-0.1, 0.86], [-0.03, 0.7]].map(([x, y]) => new Vector3(x, y, 0))),
      60,
      0.013,
      8,
    );
    for (let i = 0; i < 6; i++) writer.add(wire, new Matrix4().makeRotationY((i / 6) * Math.PI), steel);
    writer.add(new CylinderGeometry(0.115, 0.115, 0.05, 24).translate(0, BAND_AT, 0), still, steel);
    return writer.build();
  }

  /** A golden cake fork with four teeth. */
  private static fork(): BufferGeometry {
    const writer = new MeshWriter();
    const gold = new Color("#ffffff");
    const handle = new Shape()
      .moveTo(-0.09, -0.5)
      .lineTo(-0.055, 0.7)
      .bezierCurveTo(-0.055, 0.9, -0.2, 0.92, -0.2, 1.12)
      .lineTo(0.2, 1.12)
      .bezierCurveTo(0.2, 0.92, 0.055, 0.9, 0.055, 0.7)
      .lineTo(0.09, -0.5);
    const bevel = { bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.025, bevelSegments: 4 };
    writer.add(new ExtrudeGeometry(handle, { depth: 0.05, curveSegments: 16, ...bevel }).translate(0, 0, -0.025), new Matrix4(), gold);
    for (let i = 0; i < 4; i++) {
      const x = -0.165 + i * 0.11;
      writer.add(new CylinderGeometry(0.016, 0.036, 0.5, 12).translate(x, 1.36, 0), new Matrix4(), gold);
      writer.add(new SphereGeometry(0.016, 10, 8).translate(x, 1.61, 0), new Matrix4(), gold);
    }
    return writer.build();
  }
}
