import type { FortuneKind } from "../../level/fortunes";

type Pen = CanvasRenderingContext2D;
type Draw = (pen: Pen) => void;

/** Pictures are drawn on a square of 100 × 100. */
const SIZE = 100;

const disc = (pen: Pen, x: number, y: number, radius: number, colour: string): void => {
  pen.fillStyle = colour;
  pen.beginPath();
  pen.arc(x, y, radius, 0, Math.PI * 2);
  pen.fill();
};

/** A golden ring, like the coins on the road. */
const coin = (pen: Pen, x: number, y: number, radius: number): void => {
  pen.lineWidth = radius * 0.62;
  pen.strokeStyle = "#b36a00";
  pen.beginPath();
  pen.arc(x, y + 2, radius, 0, Math.PI * 2);
  pen.stroke();
  pen.strokeStyle = "#ffcf3f";
  pen.beginPath();
  pen.arc(x, y, radius, 0, Math.PI * 2);
  pen.stroke();
};

const PICTURES: Readonly<Record<FortuneKind | "unknown", readonly [ground: string, draw: Draw]>> = {
  unknown: [
    "#6f34e0",
    (pen) => {
      pen.font = '78px "Bagel Fat One", ui-rounded, sans-serif';
      pen.textAlign = "center";
      pen.textBaseline = "middle";
      pen.fillStyle = "#ffffff";
      pen.fillText("?", 50, 55);
    },
  ],
  jackpot: [
    "#1f9d63",
    (pen) => {
      for (const [x, y] of [[33, 38], [67, 38], [50, 66]] as const) coin(pen, x, y, 14);
    },
  ],
  boost: [
    "#c4520a",
    (pen) => {
      pen.lineCap = pen.lineJoin = "round";
      for (const [width, colour] of [[17, "#7a2f00"], [10, "#ffe27a"]] as const) {
        pen.lineWidth = width;
        pen.strokeStyle = colour;
        for (const y of [34, 56]) {
          pen.beginPath();
          pen.moveTo(27, y + 20);
          pen.lineTo(50, y - 4);
          pen.lineTo(73, y + 20);
          pen.stroke();
        }
      }
    },
  ],
  gift: [
    "#2b7fd6",
    (pen) => {
      pen.fillStyle = "#ff5f9a";
      pen.fillRect(26, 46, 48, 32);
      pen.fillStyle = "#ff86b4";
      pen.fillRect(21, 35, 58, 14);
      pen.fillStyle = "#ffffff";
      pen.fillRect(45, 35, 10, 43);
      pen.lineWidth = 6;
      pen.strokeStyle = "#ffffff";
      for (const side of [-1, 1]) {
        pen.beginPath();
        pen.ellipse(50 + side * 10, 26, 10, 7, side * 0.5, 0, Math.PI * 2);
        pen.stroke();
      }
    },
  ],
  syrup: [
    "#f0c987",
    (pen) => {
      pen.fillStyle = "#7a3508";
      pen.beginPath();
      pen.moveTo(50, 16);
      pen.bezierCurveTo(56, 34, 74, 46, 74, 62);
      pen.arc(50, 62, 24, 0, Math.PI);
      pen.bezierCurveTo(26, 46, 44, 34, 50, 16);
      pen.fill();
      disc(pen, 41, 62, 6, "#d58a4a");
    },
  ],
  nothing: [
    "#b9a48c",
    (pen) => {
      for (const [x, y, radius] of [[38, 58, 9], [58, 64, 7], [52, 44, 6], [68, 50, 4], [31, 42, 4], [46, 72, 4]] as const) {
        disc(pen, x, y + 1.5, radius, "#6d4a2a");
        disc(pen, x, y, radius, "#a8743f");
      }
    },
  ],
};

/** Paints one picture into a square of `size` pixels at the origin of `pen`. */
export const paintFortune = (pen: Pen, kind: FortuneKind | "unknown", size: number): void => {
  const [ground, draw] = PICTURES[kind];
  pen.scale(size / SIZE, size / SIZE);
  pen.fillStyle = ground;
  pen.fillRect(0, 0, SIZE, SIZE);
  pen.strokeStyle = "rgba(255, 255, 255, 0.85)";
  pen.lineWidth = 4;
  pen.beginPath();
  pen.arc(50, 50, 44, 0, Math.PI * 2);
  pen.stroke();
  draw(pen);
};
