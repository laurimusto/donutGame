import { Matrix4, Quaternion, Vector3 } from "three";

const UP = new Vector3(0, 1, 0);
const ONE = new Vector3(1, 1, 1);
const along = new Vector3();
const outward = new Vector3();
const turn = new Quaternion();
const spot = new Vector3();

/**
 * A small coordinate system: x to the right, y up, z towards the viewer.
 * Lets a builder think "the door is 2 m to the right" on both street sides.
 */
export class LocalFrame {
  private readonly scratch = new Matrix4();

  constructor(readonly matrix: Matrix4) {}

  /** Stands on one side of the street and faces the road. `side` is -1 or 1. */
  static facingRoad(side: number, origin: Vector3): LocalFrame {
    outward.set(-side, 0, 0);
    along.set(0, 0, side);
    return new LocalFrame(new Matrix4().makeBasis(along, UP, outward).setPosition(origin));
  }

  /** Turned by `yaw`, then tilted with the hill. `slope` is height per metre along z. */
  static onHill(origin: Vector3, yaw: number, slope: number): LocalFrame {
    turn.setFromAxisAngle(along.set(1, 0, 0), -Math.atan(slope));
    turn.multiply(new Quaternion().setFromAxisAngle(UP, yaw));
    return new LocalFrame(new Matrix4().compose(origin, turn, ONE));
  }

  /** Stands across the street and faces downhill. */
  static facingDownhill(origin: Vector3): LocalFrame {
    return new LocalFrame(new Matrix4().makeBasis(new Vector3(-1, 0, 0), UP, new Vector3(0, 0, -1)).setPosition(origin));
  }

  /** World position of a local point. */
  point(x: number, y: number, z: number): Vector3 {
    return new Vector3(x, y, z).applyMatrix4(this.matrix);
  }

  /** Matrix for a part at a local position. Valid until the next call. */
  at(x: number, y: number, z: number, rotateX = 0, rotateY = 0, rotateZ = 0): Matrix4 {
    this.scratch.makeRotationY(rotateY);
    if (rotateX) this.scratch.multiply(new Matrix4().makeRotationX(rotateX));
    if (rotateZ) this.scratch.multiply(new Matrix4().makeRotationZ(rotateZ));
    this.scratch.setPosition(spot.set(x, y, z));
    return this.scratch.premultiply(this.matrix);
  }
}
