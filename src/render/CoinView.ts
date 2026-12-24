import { InstancedMesh, LatheGeometry, MathUtils, Matrix4, MeshStandardMaterial, Quaternion, Vector2, Vector3 } from "three";
import type { Coin } from "../level/CoinField";

const DRAW_RANGE = 130; // m
const POP_TIME = 0.26; // s
const UP = new Vector3(0, 1, 0);
const UPRIGHT = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), Math.PI / 2);

/** Gold rings: tiny donuts. They spin, and jump up when taken. */
export class CoinView {
  readonly mesh: InstancedMesh;
  private readonly popped = new Map<Coin, number>();
  private readonly matrix = new Matrix4();
  private readonly turn = new Quaternion();
  private readonly scale = new Vector3();
  private readonly position = new Vector3();
  private time = 0;

  constructor(private readonly coins: readonly Coin[]) {
    const [inner, outer, half, r] = [0.13, 0.33, 0.055, 0.03];
    const outline: [number, number][] = [
      [inner, -half + r], [inner + r, -half], [outer - r, -half], [outer, -half + r],
      [outer, half - r], [outer - r, half], [inner + r, half], [inner, half - r], [inner, -half + r],
    ];
    const geometry = new LatheGeometry(outline.map(([x, y]) => new Vector2(x, y)), 28);
    const gold = new MeshStandardMaterial({ color: "#ffc53a", metalness: 0.55, roughness: 0.26, emissive: "#c77700", emissiveIntensity: 0.42 });
    this.mesh = new InstancedMesh(geometry, gold, coins.length);
    this.mesh.castShadow = true;
    this.mesh.frustumCulled = false;
  }

  pop(coin: Coin): void {
    this.popped.set(coin, this.time);
  }

  reset(): void {
    this.popped.clear();
  }

  /** Taken coins fly to the `donut`, however far away they were. */
  update(dt: number, viewerZ: number, donut: Vector3): void {
    this.time += dt;
    let shown = 0;
    for (const coin of this.coins) {
      const ahead = viewerZ - coin.position.z;
      // A missed coin shrinks before it can block the camera.
      const passed = MathUtils.clamp(1 + (ahead + 1.2) / 1.2, 0, 1);
      if (passed === 0 || ahead > DRAW_RANGE) continue;
      const since = coin.taken ? this.time - (this.popped.get(coin) ?? -1) : 0;
      if (since > POP_TIME) continue;
      const t = since / POP_TIME;
      this.position.copy(coin.position).lerp(donut, t * t);
      this.position.y += Math.sin(t * Math.PI) * 0.9;
      this.turn.setFromAxisAngle(UP, this.time * 2.6 + coin.position.z * 0.35 + t * 9).multiply(UPRIGHT);
      this.scale.setScalar((1 - t * t) * passed);
      this.mesh.setMatrixAt(shown++, this.matrix.compose(this.position, this.turn, this.scale));
    }
    this.mesh.count = shown;
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
