import { Color, CylinderGeometry, Group, Matrix4, Mesh, MeshStandardMaterial, Quaternion, SphereGeometry, Vector3 } from "three";
import { LocalFrame } from "../LocalFrame";
import { MeshWriter } from "../MeshWriter";
import { FRONT, SceneryPart, type Site } from "./SceneryPart";
import { StrawBale } from "./StrawBale";

const PUMPKIN = new Color("#e0701c");
const STALK = new Color("#5f6b2e");
const BARN_EVERY = 210; // m
const up = new Vector3(0, 1, 0);

/** Fences, trees, barns, bales and pumpkins on both sides. */
export class Fields extends SceneryPart {
  build(site: Site): void {
    for (const side of [-1, 1] as const) {
      this.fence(site, side);
      this.plants(site, side);
      this.harvest(site, side);
      for (let s = side > 0 ? 70 : 170; s < site.level.plan.length - 30; s += BARN_EVERY) this.barn(site, side, s);
    }
  }

  private fence(site: Site, side: number): void {
    const { level, batch, materials, theme, random } = site;
    const wood = new Color(theme.fence);
    const post = new CylinderGeometry(0.065, 0.075, 1.35, 7).translate(0, 0.62, 0);
    const x = side * (FRONT - 0.05);
    const step = 2.6;
    for (let s = -32; s < level.plan.length - 1; s += step) {
      const writer = batch.at(s, materials.trim);
      const [foot, next] = [level.placeAt(x, s), level.placeAt(x, s + step)];
      writer.add(post, new Matrix4().makeRotationZ((random() - 0.5) * 0.1).setPosition(foot), wood);
      for (const high of [0.5, 0.95]) {
        const [a, b] = [foot.clone(), next.clone()].map((p) => p.add(new Vector3(0, high + (random() - 0.5) * 0.07, 0))) as [Vector3, Vector3];
        const along = b.clone().sub(a);
        const turn = new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), along.clone().normalize());
        writer.box(new Vector3(0.045, 0.13, along.length() + 0.1), new Matrix4().makeRotationFromQuaternion(turn).setPosition(a.lerp(b, 0.5)), wood);
      }
    }
  }

  private plants(site: Site, side: number): void {
    const { level, trees, random } = site;
    for (let s = -20; s < level.plan.length + 20; s += 9 + random() * 13) {
      const far = random() ** 1.5 * 30;
      trees.tree(new Vector3(side * (FRONT + 3 + far), this.height(site, s) + far * 0.045, -s), 6 + random() * 4.5, s);
    }
  }

  private harvest(site: Site, side: number): void {
    const { level, batch, materials, random } = site;
    const bales = new StrawBale(batch, materials);
    const ball = new SphereGeometry(0.22, 12, 8).scale(1, 0.78, 1);
    const stalk = new CylinderGeometry(0.02, 0.035, 0.12, 5);
    for (let s = 12; s < level.plan.length - 10; s += 16 + random() * 22) {
      if (random() > 0.45) {
        const far = random() * 18;
        const foot = new Vector3(side * (FRONT + 4 + far), this.height(site, s) + 0.35 + far * 0.045, -s);
        bales.put(LocalFrame.onHill(foot, random() * 3, -level.hills.slopeAt(s)), s);
        continue;
      }
      for (let i = 0; i < 7; i++) {
        const at = s + (random() - 0.5) * 4;
        const big = 0.8 + random() * 0.9;
        const place = new Vector3(side * (FRONT + 0.85 + random() * 2), this.height(site, at) + 0.27 * big, -at);
        const writer = batch.at(s, materials.trim);
        writer.add(ball, new Matrix4().makeScale(big, big, big).setPosition(place), PUMPKIN.clone().multiplyScalar(0.85 + random() * 0.3));
        writer.add(stalk, new Matrix4().setPosition(place.x, place.y + 0.2 * big, place.z), STALK);
      }
    }
  }

  private barn(site: Site, side: number, s: number): void {
    const width = 11;
    const foot = new Vector3(side * (FRONT + 12), this.height(site, s + width / 2) + 0.6, -(s + width / 2));
    site.houses.build(
      {
        width,
        depth: 14,
        floors: 1,
        floorHeight: 4.6,
        wall: "siding",
        colour: new Color("#a3372b"),
        accent: new Color("#f2ece0"),
        gableFront: true,
        shop: null,
        plinth: 1.4,
        doorSide: side,
      },
      LocalFrame.facingRoad(side, foot),
      s,
    );
  }
}

/** An old windmill with turning sails. */
export class Windmill extends SceneryPart {
  constructor(
    private readonly at: number,
    private readonly x: number,
  ) {
    super();
  }

  build(site: Site): void {
    const s = site.level.plan.length * this.at;
    const foot = new Vector3(this.x, this.height(site, s) + 1, -s);
    const trim = site.batch.at(s, site.materials.trim);
    const stone = new Color("#e9e0cf");
    const dark = new Color("#5a3b28");
    const put = (geometry: CylinderGeometry, y: number, colour: Color) => trim.add(geometry, new Matrix4().setPosition(foot.x, foot.y + y, foot.z), colour);
    put(new CylinderGeometry(2.6, 3.9, 12, 24), 6, stone);
    put(new CylinderGeometry(4.6, 4.6, 0.25, 24), 4.6, dark);
    put(new CylinderGeometry(0.3, 2.9, 2.9, 24), 13.4, dark);

    const writer = new MeshWriter();
    const cloth = new Color("#f4ecdc");
    for (let i = 0; i < 4; i++) {
      const turn = new Matrix4().makeRotationZ((i * Math.PI) / 2);
      const place = (x: number, y: number) => new Matrix4().makeTranslation(x, y, 0).premultiply(turn);
      writer.box(new Vector3(0.22, 9, 0.2), place(0, 4.5), dark);
      writer.box(new Vector3(1.5, 6.6, 0.05), place(0.85, 5.4), cloth);
      for (let bar = 0; bar < 6; bar++) writer.box(new Vector3(1.6, 0.07, 0.12), place(0.85, 2.3 + bar * 1.24), dark);
    }
    const sails = new Group();
    const mesh = new Mesh(writer.build(), new MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }));
    mesh.castShadow = true;
    sails.add(mesh);
    // Turned so that you see the sails from the front while rolling towards it.
    sails.position.set(foot.x, foot.y + 11.6, foot.z + 3.3);
    sails.quaternion.setFromAxisAngle(up, this.x > 0 ? -0.35 : 0.35);
    site.add(sails, (dt) => mesh.rotateZ(dt * 0.55));
  }
}
