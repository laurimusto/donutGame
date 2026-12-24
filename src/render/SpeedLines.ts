import { Color, InstancedMesh, MathUtils, Matrix4, MeshBasicMaterial, PlaneGeometry, Quaternion, Vector3, type Camera } from "three";

const COUNT = 26;
const DEPTH = 16; // m in front of the camera
const FROM = 13; // m/s, no lines below this speed
const FULL = 30; // m/s
const WHITE = new Color("#ffffff");
const FACING = new Vector3(0, 0, 1);

/** Thin white streaks that rush past when the donut is fast. */
export class SpeedLines {
  readonly mesh: InstancedMesh<PlaneGeometry, MeshBasicMaterial>;
  private readonly lines: { x: number; y: number; depth: number }[] = [];
  private readonly matrix = new Matrix4();
  private readonly place = new Vector3();
  private readonly size = new Vector3();
  private readonly turn = new Quaternion();
  private strength = 0;

  constructor() {
    const material = new MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0, depthWrite: false, fog: false });
    // The streak lies along z, seen from above and from the side.
    this.mesh = new InstancedMesh(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), material, COUNT);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 5;
    for (let i = 0; i < COUNT; i++) this.lines.push(this.scatter(Math.random() * DEPTH));
  }

  /**
   * @param rush something pushes the donut, 0..1: more lines, in the colour of what pushes
   */
  update(dt: number, camera: Camera, speed: number, rush = 0, tint: Color = WHITE): void {
    const wanted = Math.max(MathUtils.clamp((speed - FROM) / (FULL - FROM), 0, 1), rush);
    this.mesh.material.color.lerpColors(WHITE, tint, rush);
    this.strength += (wanted - this.strength) * Math.min(1, dt * 3);
    this.mesh.visible = this.strength > 0.02;
    if (!this.mesh.visible) return;
    this.mesh.material.opacity = this.strength * (0.5 + rush * 0.35);
    this.lines.forEach((line, i) => {
      line.depth -= speed * 1.5 * dt;
      if (line.depth < 0) Object.assign(line, this.scatter(DEPTH));
      this.place.set(line.x, line.y, -line.depth).applyQuaternion(camera.quaternion).add(camera.position);
      const roll = Math.atan2(-line.x, line.y);
      this.turn.setFromAxisAngle(FACING, roll).premultiply(camera.quaternion);
      this.size.set(0.012, 1, 0.5 + this.strength * 1.6);
      this.mesh.setMatrixAt(i, this.matrix.compose(this.place, this.turn, this.size));
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  /** Somewhere in a ring around the view, so the road ahead stays clear. */
  private scatter(depth: number) {
    const angle = Math.random() * Math.PI * 2;
    const far = 1.3 + Math.random() * 1.6;
    return { x: Math.cos(angle) * far * 0.8, y: Math.sin(angle) * far, depth };
  }
}
