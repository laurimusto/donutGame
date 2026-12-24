import type { BufferGeometry } from "three";
import { MeshWriter } from "../MeshWriter";

const TURNS = 72;
const TAU = Math.PI * 2;

/** Something from the bakery that rolls down the street. It rolls around the x axis. */
export abstract class Pastry {
  readonly geometry: BufferGeometry;
  /** How far it reaches down from its middle, for every way it is turned. A pretzel is not round. */
  private readonly reaches: readonly number[];

  constructor(
    /** Half of its height, metres. */
    readonly radius: number,
    /** Turned towards the camera, radians, so you can see what it is. */
    readonly yaw: number,
  ) {
    const writer = new MeshWriter();
    this.bake(writer);
    this.geometry = writer.build();
    this.reaches = this.measure();
  }

  protected abstract bake(writer: MeshWriter): void;

  /** Height of its middle above the road when it is turned by this angle. */
  heightAt(angle: number): number {
    const turn = ((((angle / TAU) % 1) + 1) % 1) * TURNS;
    const i = Math.floor(turn);
    const [a, b] = [this.reaches[i % TURNS]!, this.reaches[(i + 1) % TURNS]!];
    return a + (b - a) * (turn - i);
  }

  private measure(): number[] {
    const position = this.geometry.getAttribute("position");
    return Array.from({ length: TURNS }, (_, turn) => {
      const angle = (turn / TURNS) * TAU;
      const [up, back] = [Math.cos(angle), Math.sin(angle)];
      let lowest = 0;
      for (let i = 0; i < position.count; i++) lowest = Math.min(lowest, position.getY(i) * up - position.getZ(i) * back);
      return -lowest;
    });
  }
}
