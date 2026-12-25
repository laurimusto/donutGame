import { CanvasTexture, MeshBasicMaterial, SRGBColorSpace, Vector3, type Color } from "three";
import type { Level } from "../../level/Level";
import type { StaticBatch } from "../StaticBatch";

const SIZE = 128; // px

/** Arrows and question marks, painted on the road in the colour of the special road they lead to. */
export class RoadPaint {
  private readonly material: MeshBasicMaterial;

  constructor(
    private readonly level: Level,
    private readonly batch: StaticBatch,
  ) {
    this.material = new MeshBasicMaterial({
      map: RoadPaint.draw(),
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    });
  }

  arrow(x: number, s: number, tint: Color): void {
    this.stamp(x, s, 2, 2.6, 0, tint);
  }

  question(x: number, s: number, tint: Color): void {
    this.stamp(x, s, 2.2, 4.4, 1, tint);
  }

  private stamp(x: number, s: number, width: number, length: number, picture: 0 | 1, tint: Color): void {
    const p = (px: number, ps: number) => new Vector3(px, this.level.hills.heightAt(ps) + 0.012, -ps);
    const [l, r] = [x - width / 2, x + width / 2];
    const [u0, u1] = [picture / 2, (picture + 1) / 2];
    this.batch.at(s, this.material, false).quad([p(l, s), p(r, s), p(r, s + length), p(l, s + length)], tint, [[u0, 0], [u1, 0], [u1, 1], [u0, 1]]);
  }

  private static draw(): CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = SIZE * 2;
    canvas.height = SIZE;
    const pen = canvas.getContext("2d")!;
    pen.strokeStyle = pen.fillStyle = "#ffffff";
    pen.lineWidth = 25;
    pen.lineCap = pen.lineJoin = "round";
    pen.beginPath();
    pen.moveTo(20, 92);
    pen.lineTo(64, 40);
    pen.lineTo(108, 92);
    pen.stroke();
    pen.font = '118px "Bagel Fat One", ui-rounded, sans-serif';
    pen.textAlign = "center";
    pen.textBaseline = "middle";
    pen.fillText("?", SIZE * 1.5, SIZE * 0.54);
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 8;
    return texture;
  }
}
