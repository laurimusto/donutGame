import { Color, CylinderGeometry, Group, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, SphereGeometry, TorusGeometry, Vector3 } from "three";
import { MeshWriter } from "../MeshWriter";
import { SceneryPart, type Site } from "./SceneryPart";

const RADIUS = 12; // m
const CABINS = 12;
const BULBS = 48;
const COLOURS = ["#ff4fa0", "#ffd447", "#3fe0ff", "#7dff7a"];

/** A big wheel full of lights, turning slowly behind the houses. */
export class FerrisWheel extends SceneryPart {
  /** @param at share of the street, 0..1 */
  constructor(
    private readonly at: number,
    private readonly x: number,
  ) {
    super();
  }

  build(site: Site): void {
    const s = site.level.plan.length * this.at;
    const centre = new Vector3(this.x, this.height(site, s) + RADIUS + 4.5, -s);
    const wheel = new Group();
    wheel.position.copy(centre);
    const steel = new MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.3 });
    const glow = new MeshBasicMaterial({ vertexColors: true });
    wheel.add(new Mesh(this.frame(), steel), new Mesh(this.lights(), glow));

    const cabins = Array.from({ length: CABINS }, (_, i) => {
      const cabin = new Mesh(this.cabin(new Color(COLOURS[i % COLOURS.length]!)), steel);
      const angle = (i / CABINS) * Math.PI * 2;
      cabin.position.set(Math.cos(angle) * RADIUS, Math.sin(angle) * RADIUS, 0);
      wheel.add(cabin);
      return cabin;
    });
    const legs = new Mesh(this.legs(), steel);
    legs.position.copy(centre);
    site.add(legs);
    site.add(wheel, (dt) => {
      wheel.rotation.z += dt * 0.16;
      for (const cabin of cabins) cabin.rotation.z = -wheel.rotation.z; // cabins hang straight down
    });
  }

  private frame() {
    const writer = new MeshWriter();
    const white = new Color("#e8e4f2");
    for (const z of [-0.9, 0.9]) {
      for (const radius of [RADIUS, RADIUS * 0.86]) writer.add(new TorusGeometry(radius, 0.09, 6, 64), new Matrix4().setPosition(0, 0, z), white);
      for (let i = 0; i < CABINS; i++) {
        const turn = new Matrix4().makeRotationZ((i / CABINS) * Math.PI * 2);
        writer.box(new Vector3(RADIUS, 0.09, 0.09), new Matrix4().makeTranslation(RADIUS / 2, 0, z).premultiply(turn), white);
      }
    }
    writer.add(new CylinderGeometry(0.7, 0.7, 2.6, 16).rotateX(Math.PI / 2), new Matrix4(), new Color("#ff4fa0"));
    return writer.build();
  }

  private lights() {
    const writer = new MeshWriter();
    const bulb = new SphereGeometry(0.2, 8, 6);
    for (let i = 0; i < BULBS; i++) {
      const angle = (i / BULBS) * Math.PI * 2;
      const colour = new Color(COLOURS[i % COLOURS.length]!).multiplyScalar(2.4);
      writer.add(bulb, new Matrix4().setPosition(Math.cos(angle) * RADIUS, Math.sin(angle) * RADIUS, 1.05), colour);
    }
    for (let i = 0; i < CABINS; i++) {
      const angle = (i / CABINS) * Math.PI * 2;
      for (let k = 2; k < 8; k++) {
        const far = (k / 8) * RADIUS;
        writer.add(bulb, new Matrix4().setPosition(Math.cos(angle) * far, Math.sin(angle) * far, 1.05), new Color(2.6, 1.9, 1));
      }
    }
    return writer.build();
  }

  private cabin(colour: Color) {
    const writer = new MeshWriter();
    writer.box(new Vector3(1.7, 0.9, 1.5), new Matrix4().setPosition(0, -1.5, 0), colour);
    writer.box(new Vector3(1.9, 0.16, 1.7), new Matrix4().setPosition(0, -0.35, 0), colour);
    for (const x of [-0.75, 0.75]) writer.box(new Vector3(0.07, 0.8, 0.07), new Matrix4().setPosition(x, -0.75, 0), new Color("#ffffff"));
    return writer.build();
  }

  private legs() {
    const writer = new MeshWriter();
    const grey = new Color("#b9b4c9");
    for (const z of [-1.5, 1.5]) {
      for (const lean of [-0.36, 0.36]) {
        const long = RADIUS + 7;
        const place = new Matrix4().makeTranslation(0, -long / 2, z).premultiply(new Matrix4().makeRotationZ(lean));
        writer.box(new Vector3(0.45, long, 0.45), place, grey);
      }
    }
    return writer.build();
  }
}
