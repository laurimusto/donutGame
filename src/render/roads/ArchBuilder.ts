import { BufferAttribute, Color, CurvePath, LineCurve3, Matrix4, TorusGeometry, TubeGeometry, Vector3, type BufferGeometry, type Curve, EllipseCurve } from "three";
import type { Level } from "../../level/Level";
import { LuckyGate } from "../../level/LuckyGate";
import type { Materials } from "../Materials";
import type { StaticBatch } from "../StaticBatch";
import { MOOD_TINTS } from "./moods";
import type { RoadPaint } from "./RoadPaint";

const POST = 2.35; // m, up to where the arch begins to bend
const RADIUS = LuckyGate.SPACING / 2 - 0.14;
const WHITE = new Color("#fffaf2");
const GOLD = new Color("#ffc53a");
const PLAIN = new Color("#ffffff");

/** Three sugar canes, bent into doors, and a golden ring in each for the disc with the question mark. */
export class ArchBuilder {
  /** Middle of the disc above the road, m. */
  static readonly DISC_HEIGHT = 3.5;
  static readonly DISC_RADIUS = 0.8;
  private readonly cane = ArchBuilder.bend();
  private readonly ring = new TorusGeometry(ArchBuilder.DISC_RADIUS + 0.05, 0.075, 10, 40);

  constructor(
    private readonly level: Level,
    private readonly materials: Materials,
    private readonly batch: StaticBatch,
    private readonly paint: RoadPaint,
  ) {}

  build({ plan: { at }, lanes }: LuckyGate): void {
    const road = this.level.hills.heightAt(at);
    const glossy = this.batch.at(at, this.materials.carPaint);
    for (const { x } of lanes) {
      glossy.add(this.cane, new Matrix4().setPosition(x, road, -at), PLAIN);
      glossy.add(this.ring, new Matrix4().setPosition(x, road + ArchBuilder.DISC_HEIGHT, -at), GOLD);
      this.paint.question(x, at - 14, MOOD_TINTS.luck);
      for (const before of [18, 22]) this.paint.arrow(x, at - before, MOOD_TINTS.luck);
    }
  }

  /** One arch, with stripes that wind around it. */
  private static bend(): BufferGeometry {
    const path = new CurvePath<Vector3>();
    const half = new EllipseCurve(0, POST, RADIUS, RADIUS, Math.PI, 0, true).getPoints(24).map(({ x, y }) => new Vector3(x, y, 0));
    const corners = [new Vector3(-RADIUS, -0.2, 0), ...half, new Vector3(RADIUS, -0.2, 0)];
    corners.slice(1).forEach((corner, i) => path.add(new LineCurve3(corners[i]!, corner)));
    const [along, around] = [120, 9];
    const geometry = new TubeGeometry(path as unknown as Curve<Vector3>, along, 0.13, around);
    const colour = new Float32Array(geometry.getAttribute("position").count * 3);
    for (let i = 0, k = 0; i <= along; i++) {
      for (let j = 0; j <= around; j++, k++) (((i / along) * 15 + j / around) % 1 < 0.5 ? MOOD_TINTS.luck : WHITE).toArray(colour, k * 3);
    }
    geometry.setAttribute("color", new BufferAttribute(colour, 3));
    return geometry;
  }
}
