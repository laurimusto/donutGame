import { BufferAttribute, CanvasTexture, CircleGeometry, Color, CylinderGeometry, DoubleSide, Group, Matrix4, Mesh, MeshPhysicalMaterial, RingGeometry, Sprite, SpriteMaterial, SRGBColorSpace, TorusGeometry, Vector3 } from "three";
import { FinishCup } from "../level/FinishCup";
import type { Level } from "../level/Level";
import type { Materials } from "./Materials";
import { CoffeeSplash } from "./CoffeeSplash";
import type { Theme } from "./themes/Theme";
import { MeshWriter } from "./MeshWriter";
import { SignPainter } from "./SignPainter";

const WALL = 0.3; // m, thickness of the china
const DOOR_HEIGHT = 5.2; // m above the road
const TOP = 8.4; // m above the road
const DEEP = 4; // m below the road

/** The goal at the end of the street: a coffee cup as big as a house. */
export class CupView {
  readonly group = new Group();
  private readonly coffee: Mesh<RingGeometry, MeshPhysicalMaterial>;
  private readonly flat: Float32Array;
  private readonly steam: Sprite[] = [];
  private readonly dropPoint = new Vector3();
  private time = 0;
  private splashAt = -100;
  private readonly splashView = new CoffeeSplash(FinishCup.RADIUS);

  /** The street goes on, so there is a tunnel here. */
  private readonly isHidden: boolean;

  constructor(level: Level, theme: Theme, materials: Materials) {
    this.isHidden = level.plan.leadsOn === true;
    const { cup, plan } = level;
    const road = level.hills.heightAt(plan.length);
    const china = new MeshPhysicalMaterial({
      color: "#fbf7ef",
      roughness: 0.22,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
      emissive: "#fff1df",
      emissiveIntensity: theme.lampsLit ? 0.3 : 0.12,
      side: DoubleSide,
    });
    const stripe = new MeshPhysicalMaterial({ color: "#d9457c", roughness: 0.25, clearcoat: 1, side: DoubleSide });
    const at = (y: number) => new Vector3(0, road + y, cup.centre.z);
    const outer = FinishCup.RADIUS + WALL;
    const doorAngle = Math.asin(FinishCup.DOOR_HALF_WIDTH / FinishCup.RADIUS);

    const wall = (radius: number, from: number, to: number, material: MeshPhysicalMaterial, open: boolean) => {
      const start = open ? doorAngle : 0;
      const length = open ? Math.PI * 2 - doorAngle * 2 : Math.PI * 2;
      const mesh = new Mesh(new CylinderGeometry(radius, radius, to - from, 72, 1, true, start, length), material);
      mesh.position.copy(at((from + to) / 2));
      mesh.castShadow = radius === outer; // the inside would only shade itself
      mesh.receiveShadow = radius === outer;
      this.group.add(mesh);
    };
    for (const radius of [FinishCup.RADIUS, outer]) {
      wall(radius, -DEEP, -0.12, china, false);
      wall(radius, -0.12, DOOR_HEIGHT, china, true);
      wall(radius, DOOR_HEIGHT, TOP, china, false);
    }
    wall(outer + 0.02, TOP - 0.75, TOP - 0.35, stripe, false);

    const edge = (y: number, thick = WALL / 2) => {
      const ring = new Mesh(new TorusGeometry(FinishCup.RADIUS + WALL / 2, thick, 12, 90), china);
      ring.rotation.x = Math.PI / 2;
      ring.position.copy(at(y));
      ring.castShadow = true;
      this.group.add(ring);
    };
    edge(TOP, WALL * 0.62);
    edge(DOOR_HEIGHT);

    const jamb = new CylinderGeometry(WALL * 0.62, WALL * 0.62, DOOR_HEIGHT + 0.2, 14);
    for (const side of [-1, 1]) {
      const post = new Mesh(jamb, stripe);
      post.position.copy(at(DOOR_HEIGHT / 2));
      post.position.x += side * Math.sin(doorAngle) * (FinishCup.RADIUS + WALL / 2);
      post.position.z += Math.cos(doorAngle) * (FinishCup.RADIUS + WALL / 2);
      post.castShadow = true;
      this.group.add(post);
    }

    const handle = new Mesh(new TorusGeometry(2.5, 0.52, 18, 48, Math.PI), china);
    handle.position.copy(at(3.4));
    handle.position.x += outer - 0.2;
    handle.rotation.z = -Math.PI / 2;
    handle.castShadow = true;
    this.group.add(handle);

    this.hangSign(at(0), outer);
    this.floor(level, road);
    if (theme.ground.finish !== "water") this.meadow(level, theme, materials, road);

    const crema = new MeshPhysicalMaterial({ map: this.cremaTexture(), roughness: 0.2, envMapIntensity: 0.55, clearcoat: 0.6, clearcoatRoughness: 0.05 });
    this.coffee = new Mesh(new RingGeometry(0, FinishCup.RADIUS, 64, 22), crema);
    this.coffee.rotation.x = -Math.PI / 2;
    this.coffee.position.copy(cup.centre);
    this.flat = Float32Array.from(this.coffee.geometry.getAttribute("position").array);
    this.group.add(this.coffee);
    this.addSteam(at(TOP));
    this.splashView.group.position.copy(cup.centre);
    this.group.add(this.splashView.group);
  }

  /** The coffee is calm again. */
  reset(): void {
    this.splashAt = -100;
    this.splashView.clear();
  }

  /** @param force 0..1 */
  splash(point: Vector3, force: number): void {
    this.splashAt = this.time;
    this.dropPoint.copy(point).sub(this.coffee.position);
    this.splashView.start(this.dropPoint, force);
  }

  update(dt: number, viewerZ: number): void {
    const distance = viewerZ - this.coffee.position.z;
    this.group.visible = distance < 480 && !this.isHidden;
    if (!this.group.visible) return;
    this.time += dt;
    this.steam.forEach((puff, i) => {
      const t = (this.time * 0.11 + i / this.steam.length) % 1;
      puff.position.y = this.coffee.position.y + 7 + t * 11;
      puff.position.x = Math.sin(i * 2.4 + t * 2.2) * (1.4 + t * 1.6);
      puff.scale.setScalar(3 + t * 6);
      puff.material.opacity = Math.sin(t * Math.PI) * 0.34;
    });
    this.splashView.update(dt);
    if (distance < 60) this.ripple();
  }

  /** Rings that run out from where the donut fell in. */
  private ripple(): void {
    const position = this.coffee.geometry.getAttribute("position");
    const since = this.time - this.splashAt;
    const strength = since < 9 ? Math.exp(-since * 0.5) * 0.6 : 0;
    for (let i = 0; i < position.count; i++) {
      const x = this.flat[i * 3]!;
      const y = this.flat[i * 3 + 1]!;
      const far = Math.hypot(x - this.dropPoint.x, -y - this.dropPoint.z);
      const reached = Math.min(1, Math.max(0, since * 4.5 - far + 1));
      const idle = 0.018 * Math.sin(x * 1.3 + this.time * 1.4) * Math.cos(y * 1.1 - this.time);
      position.setZ(i, idle + (strength * reached * Math.cos(far * 2.6 - since * 8.5)) / (1 + far * 0.35));
    }
    position.needsUpdate = true;
    this.coffee.geometry.computeVertexNormals();
  }

  private hangSign(at: Vector3, radius: number): void {
    const painter = new SignPainter(["Dunk here"]);
    const writer = new MeshWriter();
    const z = at.z + radius + 0.32;
    const board = new MeshWriter();
    board.box(new Vector3(6.6, 1.75, 0.16), new Matrix4().setPosition(0, at.y + 6.5, z - 0.1), new Color("#b8335f"));
    painter.hang(writer, "Dunk here", new Matrix4().setPosition(0, at.y + 6.45, z), 1.55);
    const wood = new MeshPhysicalMaterial({ vertexColors: true, roughness: 0.4, clearcoat: 0.6 });
    this.group.add(new Mesh(board.build(), wood), new Mesh(writer.build(), painter.material));
  }

  /** Land around the cup, so there is no hole in the world. */
  private meadow({ plan }: Level, { ground }: Theme, materials: Materials, road: number): void {
    const name = ground.finish === "water" ? "grass" : ground.finish;
    const land = ground.isLandTinted && name === ground.land ? materials.tintedSurface(name) : materials.surface(name);
    const ring = new RingGeometry(FinishCup.RADIUS + 0.1, 70, 48, 1);
    const uv = ring.getAttribute("uv");
    const position = ring.getAttribute("position");
    const colour = new Float32Array(position.count * 3);
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, position.getX(i) / 3, position.getY(i) / 3);
      ground.landTint.toArray(colour, i * 3);
    }
    ring.setAttribute("color", new BufferAttribute(colour, 3));
    const lawn = new Mesh(ring, land);
    lawn.rotation.x = -Math.PI / 2;
    lawn.position.set(0, road - 0.28, -(plan.length + 5));
    lawn.receiveShadow = true;
    this.group.add(lawn);
  }

  /** Bottom of the cup, under the coffee. */
  private floor({ plan }: Level, road: number): void {
    const bottom = new Mesh(new CircleGeometry(FinishCup.RADIUS, 48), new MeshPhysicalMaterial({ color: "#3a2016" }));
    bottom.rotation.x = -Math.PI / 2;
    bottom.position.set(0, road - DEEP, -(plan.length + 5));
    this.group.add(bottom);
  }

  private addSteam(top: Vector3): void {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 128;
    const pen = canvas.getContext("2d")!;
    const glow = pen.createRadialGradient(64, 64, 4, 64, 64, 62);
    glow.addColorStop(0, "rgba(255,255,255,0.9)");
    glow.addColorStop(0.5, "rgba(255,255,255,0.35)");
    glow.addColorStop(1, "rgba(255,255,255,0)");
    pen.fillStyle = glow;
    pen.fillRect(0, 0, 128, 128);
    const texture = new CanvasTexture(canvas);
    for (let i = 0; i < 9; i++) {
      const puff = new Sprite(new SpriteMaterial({ map: texture, transparent: true, depthWrite: false, opacity: 0 }));
      puff.position.copy(top);
      this.steam.push(puff);
      this.group.add(puff);
    }
  }

  private cremaTexture(): CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 512;
    const pen = canvas.getContext("2d")!;
    const base = pen.createRadialGradient(256, 256, 20, 256, 256, 256);
    base.addColorStop(0, "#4a2614");
    base.addColorStop(0.62, "#5b2f18");
    base.addColorStop(0.86, "#8d5a2e");
    base.addColorStop(0.95, "#cb9a62");
    base.addColorStop(1, "#e2bd8a");
    pen.fillStyle = base;
    pen.fillRect(0, 0, 512, 512);
    // Streaks of foam that follow a slow swirl.
    pen.lineCap = "round";
    for (let i = 0; i < 90; i++) {
      const far = 90 + ((i * 53) % 150);
      const start = i * 2.39996;
      pen.strokeStyle = `rgba(222, 178, 124, ${0.05 + (far / 256) ** 3 * 0.3})`;
      pen.lineWidth = 1.5 + (i % 5) * 1.6;
      pen.beginPath();
      pen.arc(256, 256, far, start, start + 0.25 + (i % 7) * 0.09);
      pen.stroke();
    }
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    return texture;
  }
}
