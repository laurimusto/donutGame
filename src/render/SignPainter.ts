import { CanvasTexture, Color, Matrix4, MeshStandardMaterial, SRGBColorSpace, Vector3 } from "three";
import type { MeshWriter } from "./MeshWriter";

const ROW = 96; // px
const WIDTH = 512; // px
const WHITE = new Color("#ffffff");

const SIGN_FONT = '"Bagel Fat One", ui-rounded, sans-serif';

/** Paints all signs onto one picture, so they cost one draw call. */
export class SignPainter {
  readonly material: MeshStandardMaterial;
  private readonly rows = new Map<string, { row: number; width: number }>();

  constructor(private readonly texts: readonly string[]) {
    const canvas = document.createElement("canvas");
    canvas.width = WIDTH;
    canvas.height = ROW * texts.length;
    const pen = canvas.getContext("2d")!;
    pen.font = `${ROW * 0.7}px ${SIGN_FONT}`;
    pen.textAlign = "center";
    pen.textBaseline = "middle";
    pen.fillStyle = "#fff8ea";
    texts.forEach((text, row) => {
      pen.fillText(text, WIDTH / 2, (row + 0.54) * ROW, WIDTH - 24);
      this.rows.set(text, { row, width: Math.min(WIDTH - 8, pen.measureText(text).width + 24) });
    });
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 8;
    this.material = new MeshStandardMaterial({ map: texture, transparent: true, vertexColors: true, roughness: 0.6 });
  }

  /** Writes `text` centred at `place`, `height` metres high. */
  hang(writer: MeshWriter, text: string, place: Matrix4, height: number): void {
    const { row, width } = this.rows.get(text)!;
    const halfW = ((width / ROW) * height) / 2;
    const [u0, u1] = [0.5 - width / WIDTH / 2, 0.5 + width / WIDTH / 2];
    const [v0, v1] = [1 - (row + 1) / this.texts.length, 1 - row / this.texts.length];
    const p = (x: number, y: number) => new Vector3(x, y, 0).applyMatrix4(place);
    writer.quad([p(-halfW, -height / 2), p(halfW, -height / 2), p(halfW, height / 2), p(-halfW, height / 2)], WHITE, [
      [u0, v0], [u1, v0], [u1, v1], [u0, v1],
    ]);
  }
}
