import { Color, Matrix4, Vector3 } from "three";
import type { HousePlan, WallStyle } from "../HouseBuilder";
import { LocalFrame } from "../LocalFrame";
import { STREET_START } from "../StreetView";
import { StallBuilder } from "./StallBuilder";
import { FRONT, SceneryPart, type Site } from "./SceneryPart";

const SHOPS = ["Coffee", "Books", "Flowers", "Cheese", "Toys", "Bicycles", "Tea room", "Hats"];

/** The house behind the slingshot. This is where the donut comes from. */
export class StartHouse extends SceneryPart {
  constructor(private readonly look: { colour: string; accent: string; wall: WallStyle }) {
    super();
  }

  override words(): readonly string[] {
    return ["Bakery"];
  }

  build(site: Site): void {
    const s = STREET_START + 6;
    const frame = LocalFrame.facingDownhill(new Vector3(0, this.height(site, s) + 0.2, -s));
    const { colour, accent, wall } = this.look;
    site.houses.build(
      { width: 13, depth: 9, floors: 2, floorHeight: 3.3, wall, colour: new Color(colour), accent: new Color(accent), gableFront: true, shop: "Bakery", plinth: 0.6, doorSide: 1 },
      frame,
      s,
    );
  }
}

/** Houses in a row on one side, with a garden or market stalls now and then. */
export class TownRow extends SceneryPart {
  constructor(
    private readonly side: 1 | -1,
    private readonly gaps: "garden" | "market" = "garden",
  ) {
    super();
  }

  override words(): readonly string[] {
    return SHOPS;
  }

  build(site: Site): void {
    const { random, houses, level } = site;
    const end = level.plan.length - 2;
    let s = STREET_START + 4;
    let sinceGap = this.side > 0 ? 2 : 0;
    while (s < end) {
      if (sinceGap > 3 && random() > 0.55) {
        const width = 8 + random() * 7;
        if (this.gaps === "market" && random() > 0.4) this.market(site, s, width);
        else this.garden(site, s, width);
        s += width;
        sinceGap = 0;
        continue;
      }
      const width = 6.4 + random() * 4.6;
      houses.build(this.house(site, s, width), this.frameAt(site, s, width), s + width / 2);
      s += width + (random() > 0.7 ? 1.1 : 0.12);
      sinceGap++;
    }
  }

  private frameAt(site: Site, s: number, width: number): LocalFrame {
    const floor = Math.max(this.height(site, s), this.height(site, s + width)) + 0.2;
    return LocalFrame.facingRoad(this.side, new Vector3(this.side * FRONT, floor, -(s + width / 2)));
  }

  private house(site: Site, s: number, width: number): HousePlan {
    const { random, theme } = site;
    const { mix, plaster, siding, accents } = theme.houses;
    const roll = random();
    const wall: WallStyle = roll < mix[0] ? "plaster" : roll < mix[0] + mix[1] ? "siding" : "brick";
    const fall = this.height(site, s) - this.height(site, s + width);
    const shop = random() < 0.3 && Math.abs(fall) < 1.1 ? this.pick(site, SHOPS) : null;
    const paint = wall === "plaster" ? plaster : wall === "siding" ? siding : ["#ffffff"];
    return {
      width,
      depth: 8 + random() * 2.5,
      floors: wall === "siding" ? 2 : random() > 0.6 ? 3 : 2,
      floorHeight: 2.95 + random() * 0.35,
      wall,
      colour: new Color(this.pick(site, paint)),
      accent: new Color(this.pick(site, accents)),
      gableFront: random() > 0.62,
      shop,
      plinth: Math.abs(fall),
      doorSide: Math.sign(fall || 1) * this.side,
    };
  }

  private garden(site: Site, s: number, width: number): void {
    const { batch, materials, theme, trees, random } = site;
    const middle = s + width / 2;
    const wood = batch.at(middle, materials.trim);
    const fence = new Color(theme.fence);
    const x = this.side * (FRONT + 0.1);
    for (let at = s + 0.25; at < s + width - 0.1; at += 0.24) {
      const foot = this.height(site, at) + 0.1;
      wood.box(new Vector3(0.05, 1, 0.13), new Matrix4().setPosition(x, foot + 0.5, -at), fence);
    }
    for (let at = s; at <= s + width; at += width / 4) {
      wood.box(new Vector3(0.14, 1.2, 0.14), new Matrix4().setPosition(x, this.height(site, at) + 0.6, -at), fence);
    }
    for (let at = s + 1; at < s + width - 0.8; at += 1.9) {
      trees.hedge(new Vector3(this.side * (FRONT + 1.1), this.height(site, at) + 0.75, -at), 1.1, middle);
    }
    const count = width > 11 ? 2 : 1;
    for (let i = 0; i < count; i++) {
      const at = s + (width * (i + 0.5)) / count;
      const foot = new Vector3(this.side * (FRONT + 3.4 + random() * 1.5), this.height(site, at) + 0.2, -at);
      trees.tree(foot, 7 + random() * 3, middle);
    }
  }

  /** Stalls in a row, with a tree behind them. */
  private market(site: Site, s: number, width: number): void {
    const { random, trees, level } = site;
    const stalls = new StallBuilder(site.batch, site.materials, site.theme.lampsLit);
    const count = Math.floor(width / 3.6);
    for (let i = 0; i < count; i++) {
      const at = s + (width * (i + 0.5)) / count;
      const foot = level.placeAt(this.side * (FRONT + 1.2), at);
      const colour = new Color(this.pick(site, site.theme.houses.accents));
      stalls.stand(LocalFrame.facingRoad(this.side, foot), colour, at, random);
    }
    trees.tree(new Vector3(this.side * (FRONT + 6), this.height(site, s + width / 2), -(s + width / 2)), 8 + random() * 3, s + width / 2);
  }
}
