import { BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, Group, LatheGeometry, Mesh, MeshPhysicalMaterial, Vector2, Vector3 } from "three";
import type { Slingshot } from "../level/Slingshot";
import type { DonutBody } from "../physics/DonutBody";
import type { Materials } from "./Materials";

const SEGMENTS = 44;
const AROUND = 8;
/** The icing is thicker than the dough underneath, so the band sits outside it. */
const ICING = 0.04; // m

/** Two rolling pins and a band of liquorice. */
export class SlingshotView {
  readonly group = new Group();
  private readonly band: Mesh<BufferGeometry, MeshPhysicalMaterial>;
  private readonly posts: Mesh[] = [];
  private thickness = 0.035;
  private sinceRelease = 0;

  constructor(materials: Materials) {
    const pin = this.rollingPin();
    const wood = materials.wood.clone();
    wood.vertexColors = false;
    wood.color = new Color("#f3dcb8");
    for (let i = 0; i < 2; i++) {
      const post = new Mesh(pin, wood);
      post.castShadow = true;
      post.receiveShadow = true;
      this.posts.push(post);
    }

    const geometry = new BufferGeometry();
    const count = (SEGMENTS + 1) * (AROUND + 1);
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(count * 3), 3));
    geometry.setAttribute("normal", new BufferAttribute(new Float32Array(count * 3), 3));
    const index: number[] = [];
    for (let i = 0; i < SEGMENTS; i++) {
      for (let k = 0; k < AROUND; k++) {
        const a = i * (AROUND + 1) + k;
        const b = a + AROUND + 1;
        index.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
    geometry.setIndex(index);
    this.band = new Mesh(geometry, new MeshPhysicalMaterial({ color: "#a5122f", roughness: 0.35, clearcoat: 0.7, clearcoatRoughness: 0.2 }));
    this.band.castShadow = true;
    this.band.frustumCulled = false;
    this.group.add(this.band, ...this.posts);
  }

  /** Stands the posts for a new run. A stronger band looks thicker. */
  setUp(slingshot: Slingshot, level: number): void {
    this.thickness = 0.03 + level * 0.004;
    this.sinceRelease = 0;
    [slingshot.leftPost, slingshot.rightPost].forEach((top, i) => {
      this.posts[i]!.position.set(top.x, top.y - 0.92, top.z);
      this.posts[i]!.rotation.set(0.06, i, top.x > 0 ? -0.05 : 0.05);
    });
  }

  update(slingshot: Slingshot, donut: DonutBody, hooked: boolean, dt: number): void {
    const { leftPost, rightPost } = slingshot;
    if (hooked) {
      this.sinceRelease = 0;
      this.stretch(this.aroundDonut(leftPost, rightPost, donut));
      return;
    }
    this.sinceRelease += dt;
    const t = this.sinceRelease;
    if (t > 1.6) return;
    const swing = Math.cos(t * 34) * Math.exp(-t * 4.2) * 0.75;
    const middle = leftPost.clone().lerp(rightPost, 0.5);
    middle.z -= swing;
    middle.y -= Math.abs(swing) * 0.1;
    this.stretch(new CatmullRomCurve3([leftPost, middle, rightPost], false, "centripetal"));
  }

  /** From the left post, behind the donut, to the right post. */
  private aroundDonut(left: Vector3, right: Vector3, donut: DonutBody): CatmullRomCurve3 {
    const { outerRadius, tubeRadius } = donut.shape;
    const back = donut.position.clone();
    back.z += outerRadius + ICING + this.thickness;
    const wide = tubeRadius + ICING + this.thickness;
    const pull = Math.max(0, back.z - left.z);
    const wrap = Math.min(0.34, pull * 0.24);
    const points = [
      left.clone(),
      new Vector3(back.x - wide, back.y, back.z - wrap),
      new Vector3(back.x - wide * 0.6, back.y, back.z - wrap * 0.22),
      back.clone(),
      new Vector3(back.x + wide * 0.6, back.y, back.z - wrap * 0.22),
      new Vector3(back.x + wide, back.y, back.z - wrap),
      right.clone(),
    ];
    return new CatmullRomCurve3(points, false, "centripetal");
  }

  private stretch(path: CatmullRomCurve3): void {
    const position = this.band.geometry.getAttribute("position");
    const normal = this.band.geometry.getAttribute("normal");
    const middle = new Vector3();
    const along = new Vector3();
    const side = new Vector3();
    const up = new Vector3(0, 1, 0);
    const out = new Vector3();
    for (let i = 0, v = 0; i <= SEGMENTS; i++) {
      path.getPoint(i / SEGMENTS, middle);
      path.getTangent(i / SEGMENTS, along);
      side.crossVectors(along, up).normalize();
      for (let k = 0; k <= AROUND; k++, v++) {
        const angle = (k / AROUND) * Math.PI * 2;
        const [c, h] = [Math.cos(angle), Math.sin(angle)];
        out.set(0, h, 0).addScaledVector(side, c);
        normal.setXYZ(v, out.x, out.y, out.z);
        // The band is taller than it is thick.
        position.setXYZ(v, middle.x + side.x * c * this.thickness, middle.y + h * this.thickness * 1.9, middle.z + side.z * c * this.thickness);
      }
    }
    position.needsUpdate = true;
    normal.needsUpdate = true;
  }

  private rollingPin(): BufferGeometry {
    const outline: [number, number][] = [
      [0, -0.4], [0.05, -0.4], [0.055, -0.1], [0.05, 0.05], [0.125, 0.08], [0.14, 0.13], [0.14, 1.12], [0.125, 1.17],
      [0.05, 1.19], [0.045, 1.24], [0.062, 1.34], [0.06, 1.44], [0.03, 1.5], [0, 1.505],
    ];
    const geometry = new LatheGeometry(outline.map(([r, y]) => new Vector2(r, y)), 24);
    const uv = geometry.getAttribute("uv");
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i) * 2, uv.getX(i));
    return geometry;
  }
}
