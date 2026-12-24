import { Outline } from "../physics/Outline";
import { FIRST_SHAPE } from "./firstShape";

const TAU = Math.PI * 2;
/** Dough this close to the finger comes along, radians. */
const FINGER = 0.34;

export interface ShapeIdea {
  title: string;
  outline: Outline;
}

/** 1 at `middle`, and less the further away. */
const hill = (angle: number, middle: number, width: number) => {
  const away = Math.abs(((angle - middle + Math.PI * 3) % TAU) - Math.PI);
  return Math.exp(-((away / width) ** 2));
};
const square = (angle: number) => 0.985 / (Math.abs(Math.cos(angle)) ** 4 + Math.abs(Math.sin(angle)) ** 4) ** 0.25 - 0.06;

/** Where the player pushes and pulls the edge of the donut with a finger. */
export class ShapeBench {
  static readonly LEAST = 0.84;
  static readonly MOST = 1.15;

  /** Good starting points. Only the round one rolls well. */
  static readonly IDEAS: readonly ShapeIdea[] = [
    { title: "Round", outline: Outline.ROUND },
    { title: "Egg", outline: Outline.from((a) => 1 + 0.06 * Math.cos(a) + 0.05 * Math.cos(2 * a)) },
    { title: "Flower", outline: Outline.from((a) => 1 + 0.075 * Math.cos(6 * a)) },
    { title: "Star", outline: Outline.from((a) => 0.93 + 0.2 * ((1 + Math.cos(5 * a)) / 2) ** 2) },
    { title: "Square", outline: Outline.from((a) => square(a + Math.PI / 4)) },
    { title: "Heart", outline: Outline.from((a) => 0.97 - 0.12 * hill(a, 0, 0.28) + 0.09 * hill(a, 0.75, 0.42) + 0.09 * hill(a, -0.75, 0.42) + 0.15 * hill(a, Math.PI, 0.34)) },
  ];

  private points: number[];

  constructor(wish: Outline) {
    this.points = [...wish.points];
  }

  get outline(): Outline {
    return new Outline(this.points);
  }

  /** Moves the edge at `angle` in or out. `distance` is a share of the radius. */
  push(angle: number, distance: number): void {
    this.points = this.points.map((radius, i) =>
      ShapeBench.within(radius + distance * hill((i / Outline.POINTS) * TAU, angle, FINGER)),
    );
  }

  take({ outline }: ShapeIdea): void {
    this.points = [...outline.points];
  }

  /** How smoothly an outline rolls: 1 = like a wheel, 0 = like the first donut or worse. */
  static smoothness(outline: Outline): number {
    return Math.max(0, 1 - outline.unevenness / FIRST_SHAPE.unevenness);
  }

  /** Saves can be old or edited by hand. Anything strange gives a round donut. */
  static read(points: readonly number[] = []): Outline {
    const isFine = points.length === Outline.POINTS && points.every((radius) => radius >= ShapeBench.LEAST && radius <= ShapeBench.MOST);
    return isFine ? new Outline(points) : Outline.ROUND;
  }

  private static within(radius: number): number {
    return Math.min(ShapeBench.MOST, Math.max(ShapeBench.LEAST, radius));
  }
}
