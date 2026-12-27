import { Color, ConeGeometry, CylinderGeometry, IcosahedronGeometry, Matrix4, Mesh, MeshPhysicalMaterial, PlaneGeometry, Quaternion, Vector2, Vector3 } from "three";
import type { MeshWriter } from "../MeshWriter";
import { FRONT, SceneryPart, type Site } from "./SceneryPart";

/** The sea is this far below the lowest place of the road. */
const SEA_BELOW_ROAD = 1.55; // m
const WAVE_TILE = 9; // m
const ROCK = new Color("#8d8a86");
const WHITE = new Color("#f6f1e6");
const RED = new Color("#c7382d");
const POST = new Color("#6d5846");
const up = new Vector3(0, 1, 0);

/** Below every part of the street, so the road never runs under water. */
function seaLevel({ level }: Site): number {
  let lowest = Infinity;
  for (let s = -30; s <= level.plan.length + 40; s += 2) lowest = Math.min(lowest, level.hills.heightAt(s));
  return lowest - SEA_BELOW_ROAD;
}

/** Water to the horizon, on the right of the street and behind the cup. */
export class Sea extends SceneryPart {
  constructor(private readonly colour: string) {
    super();
  }

  build(site: Site): void {
    const { level, materials } = site;
    const { length } = level.plan;
    const waves = materials.bumps("water").clone();
    const [width, depth] = [1500, length + 1300];
    waves.repeat.set(width / WAVE_TILE, depth / WAVE_TILE);
    waves.needsUpdate = true;
    const water = new MeshPhysicalMaterial({
      color: this.colour,
      roughness: 0.16,
      normalMap: waves,
      normalScale: new Vector2(0.55, 0.55),
      envMapIntensity: 1.25,
      specularIntensity: 1,
    });
    const sea = new Mesh(new PlaneGeometry(width, depth), water);
    sea.rotation.x = -Math.PI / 2;
    sea.position.set(0, seaLevel(site), -(length / 2));
    let time = 0;
    site.add(sea, (dt) => {
      time += dt;
      waves.offset.set(time * 0.012, time * 0.02);
    });
  }
}

/** Posts and ropes at the edge, and rocks on the slope below. */
export class Railing extends SceneryPart {
  constructor(private readonly side: 1 | -1) {
    super();
  }

  build(site: Site): void {
    const { batch, materials, level, random } = site;
    const post = new CylinderGeometry(0.07, 0.085, 1.15, 8).translate(0, 0.57, 0);
    const x = this.side * (FRONT - 0.05);
    const step = 2.4;
    for (let s = -30; s < level.plan.length - 1; s += step) {
      const writer = batch.at(s, materials.trim);
      const foot = level.placeAt(x, s);
      writer.add(post, new Matrix4().setPosition(foot), POST);
      const next = level.placeAt(x, s + step);
      for (const high of [0.55, 1]) this.rail(writer, foot.clone().add(new Vector3(0, high, 0)), next.clone().add(new Vector3(0, high, 0)));
    }
    const rock = new IcosahedronGeometry(1, 1);
    for (let s = -20; s < level.plan.length + 10; s += 3.4 + random() * 5) {
      const far = 1.4 + random() ** 2 * 9;
      const big = 0.35 + random() * 0.85;
      const ground = this.height(site, s) - far * 0.42;
      const turn = new Quaternion().setFromAxisAngle(new Vector3(random(), random(), random()).normalize(), random() * 6);
      const place = new Matrix4().compose(new Vector3(this.side * (FRONT + 0.65 + far), ground, -s), turn, new Vector3(big * 1.4, big, big * 1.2));
      batch.at(s, materials.surface("pavement")).add(rock, place, ROCK.clone().multiplyScalar(0.8 + random() * 0.4));
    }
  }

  private rail(writer: MeshWriter, a: Vector3, b: Vector3): void {
    const along = b.clone().sub(a);
    const turn = new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), along.clone().normalize());
    writer.box(new Vector3(0.05, 0.07, along.length()), new Matrix4().makeRotationFromQuaternion(turn).setPosition(a.lerp(b, 0.5)), POST);
  }
}

/** Sailing boats far out, and one lighthouse near the end. */
export class SeaMarks extends SceneryPart {
  build(site: Site): void {
    const { level, random } = site;
    const { length } = level.plan;
    const level0 = seaLevel(site);
    for (let s = 60; s < length + 260; s += 62 + random() * 60) {
      const far = 70 + random() * 190;
      this.sail(site, new Vector3(far, level0, -s), 0.9 + random() * 0.9, s);
    }
    this.lighthouse(site, new Vector3(58, level0, -(length + 74)));
  }

  private sail(site: Site, at: Vector3, scale: number, s: number): void {
    const writer = site.batch.at(s, site.materials.trim, false);
    const turn = new Quaternion().setFromAxisAngle(up, 0.6 + site.random() * 2);
    const place = new Matrix4().compose(at, turn, new Vector3(scale, scale, scale));
    const hull = new Color(this.pick(site, ["#f2efe6", "#2c4a6e", "#9c2f2a", "#f2efe6"]));
    writer.box(new Vector3(1.5, 1, 6), new Matrix4().makeTranslation(0, 0.5, 0).premultiply(place), hull);
    writer.box(new Vector3(0.16, 9, 0.16), new Matrix4().makeTranslation(0, 5, 0.4).premultiply(place), POST);
    const p = (x: number, y: number, z: number) => new Vector3(x, y, z).applyMatrix4(place);
    for (const [low, high, back, front] of [[1.6, 9, 0.6, 4.6], [1.6, 8, -0.1, -3]] as const) {
      const [a, b, c] = [p(0, low, back), p(0.4, low, front), p(0, high, back)];
      writer.quad([a, b, c, c.clone()], WHITE);
      writer.quad([b.clone(), a.clone(), c.clone(), c.clone()], WHITE);
    }
  }

  private lighthouse(site: Site, at: Vector3): void {
    const s = -at.z;
    const trim = site.batch.at(s, site.materials.trim);
    const put = (geometry: CylinderGeometry | ConeGeometry | IcosahedronGeometry, y: number, colour: Color) =>
      trim.add(geometry, new Matrix4().setPosition(at.x, at.y + y, at.z), colour);
    put(new IcosahedronGeometry(11, 2).scale(1.3, 0.42, 1) as IcosahedronGeometry, 0, ROCK);
    const [bottom, top, bands, high] = [3, 1.9, 6, 4];
    for (let i = 0; i < bands; i++) {
      const [r0, r1] = [bottom + ((top - bottom) * i) / bands, bottom + ((top - bottom) * (i + 1)) / bands];
      put(new CylinderGeometry(r1, r0, high, 28), 4 + high * (i + 0.5), i % 2 ? WHITE : RED);
    }
    const roof = 4 + bands * high;
    put(new CylinderGeometry(2.7, 2.7, 0.4, 28), roof + 0.2, new Color("#33383d"));
    put(new ConeGeometry(2.1, 1.9, 28), roof + 4, RED);
    site.batch.at(s, site.materials.glow, false).add(new CylinderGeometry(1.4, 1.4, 2.6, 20), new Matrix4().setPosition(at.x, at.y + roof + 1.7, at.z), new Color(3.2, 2.5, 1.3));
  }
}

