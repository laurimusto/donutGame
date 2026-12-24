import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { Bagel, Croissant, PaleDonut, Pretzel } from "../../src/render/ghosts/pastries";

describe.each([new Bagel(), new Pretzel(), new Croissant(), new PaleDonut()].map((pastry) => [pastry.constructor.name, pastry] as const))("%s", (_name, pastry) => {
  const position = pastry.geometry.getAttribute("position");

  it("stands on the road, whichever way it is turned", () => {
    const spot = new Vector3();
    const right = new Vector3(1, 0, 0);
    for (let angle = -8; angle < 8; angle += 0.37) {
      let lowest = Infinity;
      for (let i = 0; i < position.count; i++) lowest = Math.min(lowest, spot.fromBufferAttribute(position, i).applyAxisAngle(right, angle).y);
      expect(Math.abs(lowest + pastry.heightAt(angle)), `turned by ${angle.toFixed(1)}`).toBeLessThan(0.02);
    }
  });

  it("is as big as the player's donut, and cheap to draw", () => {
    pastry.geometry.computeBoundingBox();
    const size = pastry.geometry.boundingBox!.getSize(new Vector3());
    expect(Math.max(size.x, size.y, size.z)).toBeGreaterThan(1);
    expect(Math.max(size.x, size.y, size.z)).toBeLessThan(1.5);
    expect(pastry.geometry.index!.count / 3).toBeLessThan(5000);
  });

  it("shows its outside", () => {
    // The first triangle of every shape has to look the same way as its corners say.
    const { index } = pastry.geometry;
    const normal = pastry.geometry.getAttribute("normal");
    const [a, b, c, face, out] = [new Vector3(), new Vector3(), new Vector3(), new Vector3(), new Vector3()];
    let wrong = 0;
    for (let i = 0; i < index!.count; i += 3) {
      a.fromBufferAttribute(position, index!.getX(i));
      b.fromBufferAttribute(position, index!.getX(i + 1)).sub(a);
      c.fromBufferAttribute(position, index!.getX(i + 2)).sub(a);
      face.crossVectors(b, c);
      if (face.length() > 1e-7 && face.dot(out.fromBufferAttribute(normal, index!.getX(i))) < 0) wrong++;
    }
    expect(wrong / (index!.count / 3)).toBeLessThan(0.02);
  });
});
