import { CanvasTexture, Sprite, SpriteMaterial, SRGBColorSpace, type Vector3 } from "three";

const WIDTH = 384; // px
const HEIGHT = 96; // px
const COCOA = "#3a1a22";
/** From this distance on, the tag stays as big on the screen as it is, m. */
const CLOSE = 9;
const FAR = 60; // m
const HIGH = 0.42; // m, close to the camera

/** A name that floats above somebody. */
export class NameTag {
  readonly sprite: Sprite;
  private readonly canvas = document.createElement("canvas");
  private readonly texture: CanvasTexture;
  private text = "";

  constructor() {
    this.canvas.width = WIDTH;
    this.canvas.height = HEIGHT;
    this.texture = new CanvasTexture(this.canvas);
    this.texture.colorSpace = SRGBColorSpace;
    this.sprite = new Sprite(new SpriteMaterial({ map: this.texture, transparent: true, depthWrite: false }));
    this.sprite.center.set(0.5, 0);
  }

  /** @param colour of the ring in front of the name */
  write(text: string, colour: string): void {
    if (text === this.text) return;
    this.text = text;
    const pen = this.canvas.getContext("2d")!;
    pen.clearRect(0, 0, WIDTH, HEIGHT);
    pen.font = `${HEIGHT * 0.54}px "Bagel Fat One", ui-rounded, sans-serif`;
    pen.textBaseline = "middle";
    pen.lineJoin = "round";
    const ring = HEIGHT * 0.2;
    const wide = pen.measureText(text).width;
    const left = (WIDTH - wide - ring * 2.6) / 2;
    pen.strokeStyle = COCOA;
    pen.lineWidth = HEIGHT * 0.17;
    pen.strokeText(text, left + ring * 2.6, HEIGHT * 0.52);
    pen.fillStyle = "#ffffff";
    pen.fillText(text, left + ring * 2.6, HEIGHT * 0.52);
    pen.lineWidth = HEIGHT * 0.25;
    this.ring(pen, left + ring, ring * 0.72);
    pen.strokeStyle = colour;
    pen.lineWidth = HEIGHT * 0.135;
    this.ring(pen, left + ring, ring * 0.72);
    this.texture.needsUpdate = true;
  }

  /** Hangs it above a point. Further away it gets bigger, so you can still read it. */
  hang(above: Vector3, viewer: Vector3, opacity: number): void {
    const distance = above.distanceTo(viewer);
    const height = HIGH * Math.min(FAR, Math.max(CLOSE, distance)) / CLOSE;
    this.sprite.scale.set((height * WIDTH) / HEIGHT, height, 1);
    this.sprite.position.copy(above);
    this.sprite.material.opacity = opacity;
    this.sprite.visible = opacity > 0.02;
  }

  private ring(pen: CanvasRenderingContext2D, x: number, radius: number): void {
    pen.beginPath();
    pen.arc(x, HEIGHT * 0.5, radius, 0, Math.PI * 2);
    pen.stroke();
  }
}
