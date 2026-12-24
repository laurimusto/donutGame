import { BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, Group, Mesh, MeshPhysicalMaterial, Vector3 } from "three";
import type { Level } from "../level/Level";
import { Slingshot } from "../level/Slingshot";
import type { ModLevels } from "../mods/ModLoadout";
import type { DonutBody } from "../physics/DonutBody";
import { ElasticBand } from "../physics/forces/ElasticBand";
import { CaramelView, type CaramelStrip } from "./CaramelView";
import type { KitchenMaterials } from "./KitchenMaterials";
import { BAND_AT, SlingshotPosts } from "./SlingshotPosts";

const SEGMENTS = 44;
const AROUND = 8;
/** The icing is thicker than the dough underneath, so the band sits outside it. */
const ICING = 0.04; // m
/** Liquorice gets darker, then wild, then golden. */
const BANDS = ["#b3142f", "#8f0f3c", "#4b1230", "#2a1a22", "#7a2ad6", "#ff3f98", "#ff7a1a", "#ffb01f"].map((hex) => new Color(hex));

/** Two posts, a band of liquorice, and the caramel in front of them. */
export class SlingshotView {
  readonly group = new Group();
  private readonly band: Mesh<BufferGeometry, MeshPhysicalMaterial>;
  private readonly posts: Mesh[] = [];
  private thickness = 0.035;
  private sinceRelease = 0;
  private readonly looks: SlingshotPosts;
  private runway: CaramelView | null = null;

  constructor(materials: KitchenMaterials) {
    this.looks = new SlingshotPosts(materials);
    for (let i = 0; i < 2; i++) {
      const post = new Mesh();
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

  /** Stands the slingshot for a new run, or after an upgrade. */
  setUp(level: Level, slingshot: Slingshot, { band = 0, posts = 0 }: ModLevels): void {
    this.thickness = 0.034 + band * 0.0035;
    const shade = (band / 10) * (BANDS.length - 1);
    this.band.material.color.lerpColors(BANDS[Math.floor(shade)]!, BANDS[Math.ceil(shade)]!, shade % 1);
    this.sinceRelease = 0;
    const { geometry, material } = this.looks.lookOf(posts);
    const size = 1 + posts * 0.022;
    [slingshot.leftPost, slingshot.rightPost].forEach((top, i) => {
      const post = this.posts[i]!;
      post.geometry = geometry;
      post.material = material;
      post.scale.set(size, 1, size);
      post.position.set(top.x, top.y - BAND_AT, top.z);
      const isRight = top.x > 0;
      post.rotation.set(0.06, isRight ? 0 : Math.PI, isRight ? -0.05 : 0.05);
    });
    this.pour(level, slingshot);
  }

  private pour(level: Level, { runway }: Slingshot): void {
    const strips: CaramelStrip[] = runway > 0 ? [{ from: Slingshot.RUNWAY_FROM, length: runway, x: 0, halfWidth: Slingshot.RUNWAY_HALF_WIDTH }] : [];
    if (this.runway) this.runway.repour(level, strips);
    else this.group.add((this.runway = new CaramelView(level, strips)).mesh);
    this.runway!.mesh.visible = strips.length > 0;
  }

  update(slingshot: Slingshot, donut: DonutBody, hooked: boolean, dt: number): void {
    const { leftPost, rightPost } = slingshot;
    this.runway?.update(dt, !hooked && slingshot.contains(donut.position.x, -donut.position.z));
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
    const { tubeRadius } = donut.shape;
    const back = ElasticBand.pressPoint(donut, new Vector3());
    back.z += ICING + this.thickness;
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
}
