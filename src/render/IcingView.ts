import { AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, Color, Group, Mesh, MeshBasicMaterial, NormalBlending, RepeatWrapping, SRGBColorSpace } from "three";
import type { IcingLane } from "../level/IcingLane";
import type { Level } from "../level/Level";
import type { Materials } from "./Materials";
import { pourSpill } from "./spill";

const ARROW_EVERY = 2.6; // m
const FLOW = 5; // m/s, how fast the arrows run down the street
const FLOW_UNDER_DONUT = 16;
const LIFT = 0.055; // m above the road, so the arrows lie on the icing
const CALM = new Color(1.05, 1.02, 1.05);
const BRIGHT = new Color(2.1, 1.75, 2);

/** Stripes of pink icing that flow down the street and take the donut along. */
export class IcingView {
  readonly group = new Group();
  private readonly arrows = IcingView.paint();
  private readonly flow: MeshBasicMaterial;
  private rush = 0;

  constructor(level: Level, materials: Materials) {
    // Added light would shine through the fog.
    const inFog = level.plan.sight !== undefined;
    const blending = inFog ? NormalBlending : AdditiveBlending;
    this.flow = new MeshBasicMaterial({ map: this.arrows, transparent: true, alphaMap: inFog ? this.arrows : null, depthWrite: false, blending });
    for (const lane of level.lanes) {
      const icing = new Mesh(pourSpill(level, lane), materials.spilledIcing);
      icing.receiveShadow = true;
      const arrows = new Mesh(this.stripe(level, lane), this.flow);
      arrows.renderOrder = 1;
      this.group.add(icing, arrows);
    }
  }

  /** @param isTouched the donut is on one of them right now */
  update(dt: number, isTouched: boolean): void {
    this.rush += (Number(isTouched) - this.rush) * Math.min(1, dt * 7);
    const speed = FLOW + (FLOW_UNDER_DONUT - FLOW) * this.rush;
    this.arrows.offset.y = (this.arrows.offset.y - (dt * speed) / ARROW_EVERY) % 1;
    this.flow.color.lerpColors(CALM, BRIGHT, this.rush);
  }

  /** The strip that carries the arrows. It is a bit narrower than the icing. */
  private stripe(level: Level, lane: IcingLane): BufferGeometry {
    const { from, to, x } = lane.plan;
    const [first, last] = [from + 0.7, to - 0.7];
    const rows = Math.ceil(last - first);
    const position: number[] = [];
    const uv: number[] = [];
    const index: number[] = [];
    for (let r = 0; r <= rows; r++) {
      const s = first + ((last - first) * r) / rows;
      const half = Math.min(lane.halfWidthAt(s, -1), lane.halfWidthAt(s, 1)) * 0.8;
      for (const side of [-1, 1]) {
        position.push(x + side * half, level.hills.heightAt(s) + LIFT, -s);
        uv.push((side + 1) / 2, s / ARROW_EVERY);
      }
      if (r < rows) index.push(r * 2, r * 2 + 1, r * 2 + 3, r * 2, r * 2 + 3, r * 2 + 2);
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(position), 3));
    geometry.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
    geometry.setIndex(index);
    return geometry;
  }

  /** One arrow that points down the street, on black. Black adds nothing to the icing. */
  private static paint(): CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 256;
    const pen = canvas.getContext("2d")!;
    pen.fillStyle = "#000";
    pen.fillRect(0, 0, 128, 256);
    pen.lineCap = "round";
    pen.lineJoin = "round";
    for (const [y, strength] of [[70, 1], [118, 0.55], [166, 0.25]] as const) {
      pen.strokeStyle = `rgba(255, 246, 250, ${strength})`;
      pen.lineWidth = 19;
      pen.beginPath();
      pen.moveTo(22, y + 40);
      pen.lineTo(64, y);
      pen.lineTo(106, y + 40);
      pen.stroke();
    }
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    texture.wrapT = RepeatWrapping;
    texture.anisotropy = 8;
    return texture;
  }
}
