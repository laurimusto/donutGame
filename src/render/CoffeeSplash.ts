import { type BufferAttribute, CapsuleGeometry, CylinderGeometry, DoubleSide, Group, InstancedMesh, LatheGeometry, MathUtils, Color, Matrix4, Mesh, MeshPhysicalMaterial, Quaternion, SphereGeometry, Vector2, Vector3 } from "three";

const AROUND = 144;
const UP = 8;
const SPIKES = 12;
/** Seconds. */
const CROWN_LIFE = 1.15;
const JET_FROM = 0.45;
const JET_LIFE = 1.5;
const SWEETS = 14;
const GRAVITY = 9.81;
const TINTS = ["#ffffff", "#ffc2dc", "#fff3c9", "#c9f1e3"].map((tint) => new Color(tint));

interface Sweet {
  readonly position: Vector3;
  readonly velocity: Vector3;
  readonly turn: Quaternion;
  readonly axis: Vector3;
  spin: number;
  floats: boolean;
}

/**
 * What a donut does to a cup of coffee: a crown jumps up around it, then a column of
 * coffee in the middle, and marshmallows fly out and float.
 */
export class CoffeeSplash {
  readonly group = new Group();
  private readonly crown: Mesh<CylinderGeometry, MeshPhysicalMaterial>;
  private readonly jet: Mesh<LatheGeometry, MeshPhysicalMaterial>;
  private readonly drop: Mesh<SphereGeometry, MeshPhysicalMaterial>;
  private readonly marshmallows: InstancedMesh;
  private readonly sweets: Sweet[] = [];
  private readonly centre = new Vector3();
  private readonly matrix = new Matrix4();
  private readonly step = new Quaternion();
  private readonly one = new Vector3(1, 1, 1);
  private age = Infinity;
  private force = 1;

  /** @param radius of the cup, m */
  constructor(private readonly radius: number) {
    const coffee = new MeshPhysicalMaterial({ color: "#6d3a1b", roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05, side: DoubleSide, emissive: "#3a1a08", emissiveIntensity: 0.5 });
    this.crown = new Mesh(new CylinderGeometry(1, 1, 1, AROUND, UP, true), coffee);
    const outline = [[0.6, 0], [0.34, 0.12], [0.2, 0.35], [0.15, 0.65], [0.17, 0.84], [0.2, 0.92], [0.13, 0.985], [0, 1]];
    this.jet = new Mesh(new LatheGeometry(outline.map(([x, y]) => new Vector2(x, y)), 24), coffee);
    this.drop = new Mesh(new SphereGeometry(0.24, 18, 12), coffee);
    this.marshmallows = new InstancedMesh(new CapsuleGeometry(0.17, 0.16, 6, 14), new MeshPhysicalMaterial({ roughness: 0.75 }), SWEETS);
    for (let i = 0; i < SWEETS; i++) {
      this.marshmallows.setColorAt(i, TINTS[i % TINTS.length]!);
      this.sweets.push({ position: new Vector3(), velocity: new Vector3(), turn: new Quaternion(), axis: new Vector3(), spin: 0, floats: false });
    }
    this.marshmallows.frustumCulled = this.crown.frustumCulled = false;
    this.group.add(this.crown, this.jet, this.drop, this.marshmallows);
    this.clear();
  }

  clear(): void {
    this.age = Infinity;
    this.group.visible = false;
  }

  /** @param point on the coffee, seen from its middle @param force 0..1 */
  start(point: Vector3, force: number): void {
    this.age = 0;
    this.force = force;
    this.group.visible = true;
    this.centre.set(point.x, 0, point.z).clampLength(0, this.radius - 2.6);
    for (const [i, sweet] of this.sweets.entries()) {
      const turn = (i / SWEETS) * Math.PI * 2 + Math.random() * 0.4;
      const out = 0.8 + Math.random() * 2;
      sweet.position.copy(this.centre);
      sweet.velocity.set(Math.cos(turn) * out, (5 + Math.random() * 4) * (0.6 + 0.4 * force), Math.sin(turn) * out);
      sweet.axis.randomDirection();
      sweet.spin = 4 + Math.random() * 7;
      sweet.floats = false;
    }
  }

  update(dt: number): void {
    if (!this.group.visible) return;
    this.age += dt;
    this.shapeCrown();
    this.shapeJet();
    this.moveSweets(dt);
  }

  private shapeCrown(): void {
    const t = this.age / CROWN_LIFE;
    this.crown.visible = t < 1;
    if (!this.crown.visible) return;
    this.crown.position.copy(this.centre);
    const height = 2.7 * this.force * Math.sin(Math.PI * Math.min(1, t ** 0.62)) + 0.01;
    const foot = 0.7 + 2 * t ** 0.6;
    const position = this.crown.geometry.getAttribute("position") as BufferAttribute;
    for (let row = 0; row <= UP; row++) {
      const up = 1 - row / UP; // the first row is the rim
      for (let i = 0; i <= AROUND; i++) {
        const turn = ((i % AROUND) / AROUND) * Math.PI * 2;
        const spike = (0.5 + 0.5 * Math.cos(turn * SPIKES)) ** 2.5 * (0.75 + 0.25 * Math.sin(turn * 3 + 1));
        const y = height * (up * 0.62 + up ** 3 * 0.55 * spike);
        const r = foot * (1 + 0.45 * up ** 2) + 0.05 * Math.sin(turn * 7 + this.age * 5);
        position.setXYZ(row * (AROUND + 1) + i, Math.cos(turn) * r, y - 0.04, Math.sin(turn) * r);
      }
    }
    position.needsUpdate = true;
    this.crown.geometry.computeVertexNormals();
  }

  private shapeJet(): void {
    const t = (this.age - JET_FROM) / JET_LIFE;
    this.jet.visible = this.drop.visible = t > 0 && t < 1;
    if (!this.jet.visible) return;
    const high = 3.4 * this.force;
    const height = high * Math.sin(Math.PI * t);
    const thick = 1.25 - 0.5 * Math.sin(Math.PI * t);
    this.jet.position.copy(this.centre);
    this.jet.scale.set(thick, Math.max(0.01, height), thick);
    // The top comes loose and flies a bit higher.
    this.drop.position.copy(this.centre).y = height + high * 0.42 * MathUtils.smoothstep(t, 0.3, 0.6) * (1 - MathUtils.smoothstep(t, 0.7, 1));
  }

  private moveSweets(dt: number): void {
    for (const [i, sweet] of this.sweets.entries()) {
      const { position, velocity, turn, axis } = sweet;
      if (sweet.floats) {
        velocity.multiplyScalar(Math.exp(-dt * 1.1));
        position.y = 0.06 + 0.05 * Math.sin(this.age * 3 + i * 1.7);
        sweet.spin *= Math.exp(-dt * 2.5);
      } else {
        velocity.y -= GRAVITY * dt;
        sweet.floats = velocity.y < 0 && position.y < 0.06;
        if (sweet.floats) velocity.setY(0).multiplyScalar(0.5);
      }
      position.addScaledVector(velocity, dt);
      const far = Math.hypot(position.x, position.z);
      const most = this.radius - 0.4;
      if (far > most) {
        position.x *= most / far;
        position.z *= most / far;
      }
      turn.premultiply(this.step.setFromAxisAngle(axis, sweet.spin * dt));
      this.marshmallows.setMatrixAt(i, this.matrix.compose(position, turn, this.one));
    }
    this.marshmallows.instanceMatrix.needsUpdate = true;
  }
}
