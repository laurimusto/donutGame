import { BufferAttribute, CatmullRomCurve3, Color, Matrix4, TubeGeometry, Vector3, type BufferGeometry } from "three";
import { LocalFrame } from "../LocalFrame";
import { FRONT, SceneryPart, type Site } from "./SceneryPart";
import { gumdrop, lollipop } from "./sweets";

const PAIRS: readonly (readonly [string, string])[] = [
  ["#ff4f8f", "#fff4f8"],
  ["#36c6b0", "#f6fff9"],
  ["#ff9a2e", "#fff3d6"],
  ["#8d62e0", "#ffd1ec"],
  ["#ffd23e", "#ff5fa2"],
];
const DROPS = ["#ff5f9a", "#58cfa8", "#ffb02e", "#8f6ae6", "#5cb8ff", "#ff7a4a"];
const HOUSE_EVERY = 84; // m
const PLAIN = new Color("#ffffff");

/** Lollipops for trees, gumdrops for bushes, and gingerbread houses. */
export class CandyForest extends SceneryPart {
  private readonly lollipops = PAIRS.map((pair) => lollipop(1, 1.7, pair));
  private readonly farLollipops = PAIRS.map((pair) => lollipop(1, 1.7, pair, false));
  private readonly drop = gumdrop();
  private readonly smallDrop = gumdrop(true);
  private readonly cane = CandyForest.cane();

  build(site: Site): void {
    for (const side of [-1, 1] as const) {
      this.edge(site, side);
      this.plant(site, side);
      for (let s = side > 0 ? 44 : 86; s < site.level.plan.length - 24; s += HOUSE_EVERY) this.house(site, side, s);
    }
  }

  /** Small gumdrops in a row beside the pavement, instead of a fence. */
  private edge(site: Site, side: number): void {
    const { level, batch, materials } = site;
    for (let i = 0, s = -30; s < level.plan.length; s += 1.7, i++) {
      const foot = level.placeAt(side * (FRONT - 0.1), s);
      const place = new Matrix4().makeScale(0.62, 0.46, 0.62).setPosition(foot);
      batch.at(s, materials.carPaint).add(this.smallDrop, place, new Color(DROPS[i % DROPS.length]!));
    }
  }

  private plant(site: Site, side: number): void {
    const { level, batch, materials, trees, random } = site;
    for (let s = -24; s < level.plan.length + 26; s += 4 + random() * 5) {
      const far = random() ** 1.4 * 26;
      const foot = new Vector3(side * (FRONT + 2 + far), this.height(site, s) + 0.1 + far * 0.045, -s);
      const glossy = batch.at(s, materials.carPaint);
      const kind = random();
      if (kind < 0.42) {
        const size = 1.5 + random() * 1.5;
        const turn = new Matrix4().makeRotationY(side * -0.35 + (random() - 0.5) * 0.7);
        glossy.add(this.pick(site, far < 4 ? this.lollipops : this.farLollipops), turn.scale(new Vector3(size, size, size)).setPosition(foot), PLAIN);
      } else if (kind < 0.62) {
        const size = 0.9 + random() * 1.7;
        const turn = new Matrix4().makeScale(size, size * 0.9, size).setPosition(foot);
        glossy.add(this.drop, turn, new Color(this.pick(site, DROPS)));
      } else if (kind < 0.74) {
        const size = 1.6 + random() * 1.4;
        const turn = new Matrix4().makeRotationY(random() * 6).scale(new Vector3(size, size, size)).setPosition(foot);
        glossy.add(this.cane, turn, PLAIN);
      } else {
        trees.tree(foot, 6 + random() * 4, s);
      }
    }
  }

  private house(site: Site, side: number, s: number): void {
    const { theme, random, houses } = site;
    const width = 7.5;
    const foot = new Vector3(side * (FRONT + 2.2), this.height(site, s + width / 2) + 0.4, -(s + width / 2));
    houses.build(
      {
        width,
        depth: 8,
        floors: 2,
        floorHeight: 2.9,
        wall: "plaster",
        colour: new Color(this.pick(site, theme.houses.plaster)),
        accent: new Color(this.pick(site, theme.houses.accents)),
        gableFront: random() > 0.25,
        shop: null,
        plinth: 2.6,
        doorSide: side,
      },
      LocalFrame.facingRoad(side, foot),
      s,
    );
  }

  /** One metre high, with red stripes. */
  private static cane(): BufferGeometry {
    const path = new CatmullRomCurve3([[0, -0.1], [0, 0.4], [0, 1], [0.05, 1.28], [0.2, 1.4], [0.36, 1.3], [0.41, 1.12]].map(([x, y]) => new Vector3(x, y, 0)), false, "centripetal");
    const [along, around] = [72, 8];
    const geometry = new TubeGeometry(path, along, 0.085, around);
    const colour = new Float32Array(geometry.getAttribute("position").count * 3);
    const [red, white] = [new Color("#e0254f"), new Color("#fffaf5")];
    for (let i = 0, k = 0; i <= along; i++) {
      for (let j = 0; j <= around; j++, k++) (((i / along) * 9 + j / around) % 1 < 0.45 ? red : white).toArray(colour, k * 3);
    }
    geometry.setAttribute("color", new BufferAttribute(colour, 3));
    return geometry;
  }
}
