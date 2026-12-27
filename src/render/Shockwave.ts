import { Color, DoubleSide, Group, Mesh, PlaneGeometry, ShaderMaterial, Vector3 } from "three";

const LIFE = 2.6; // s
const SIZE = 9; // m
const COUNT = 6;
/** The cracks run this much further down the street than to the side. */
const STRETCH = 2.6;
const FRONT = new Vector3(0, 0, 1);

const VERTEX = /* glsl */ `
  varying vec2 vAt;
  void main() {
    vAt = position.xy * ${(2 / SIZE).toFixed(4)};
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;

const FRAGMENT = /* glsl */ `
  uniform float age, force, cracks, seed;
  uniform vec3 tint;
  varying vec2 vAt;
  float dice(float n) { return fract(sin(n * 91.7 + seed) * 4375.85); }
  void main() {
    float far = length(vAt), turn = atan(vAt.y, vAt.x);
    // Two rings of air that run outwards.
    float wave = 1.0 - pow(1.0 - min(1.0, age / 0.55), 3.0);
    float ring = smoothstep(0.16, 0.0, abs(far - wave * 0.84)) + 0.6 * smoothstep(0.08, 0.0, abs(far - wave * 0.6));
    ring *= 1.0 - cracks;
    ring *= 1.0 - smoothstep(0.2, 0.55, age);
    float flash = smoothstep(0.4, 0.0, far) * (1.0 - smoothstep(0.0, 0.16, age)) * (1.0 - cracks);
    // Cracks: eleven crooked rays, each one with its own length.
    float rays = 11.0, part = (turn / 6.28318 + 0.5) * rays;
    float id = floor(part);
    float middle = 0.5 + (dice(id) - 0.5) * 0.5 + (0.2 * sin(far * 19.0 + dice(id + 3.0) * 6.0) + 0.17 * (abs(fract(far * 9.0 + dice(id + 5.0)) - 0.5) * 4.0 - 1.0)) * smoothstep(0.04, 0.2, far);
    float reach = (0.28 + 0.42 * dice(id + 7.0)) * (0.55 + 0.45 * force) * min(1.0, age / 0.12);
    float side = abs(fract(part) - middle) / rays * 6.28318 * far;
    float crack = smoothstep(0.009, 0.002, side - 0.009 * (1.0 - far / max(reach, 0.01))) * step(far, reach);
    float web = smoothstep(0.009, 0.003, abs(far - reach * 0.5 - 0.03 * sin(turn * 9.0 + seed))) * step(0.35, dice(id + 13.0)) * step(0.06, reach);
    float dent = smoothstep(0.12, 0.02, far) * 0.4;
    float dark = max(max(crack, web * 0.8), dent) * cracks * (1.0 - smoothstep(1.5, ${LIFE.toFixed(1)}, age));
    float light = min(1.0, (ring * 0.95 + flash) * (0.5 + 0.5 * force));
    float alpha = max(light, dark * 0.82);
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(mix(vec3(0.03, 0.02, 0.02), tint, light / max(alpha, 0.001)), alpha);
    #include <colorspace_fragment>
  }`;

/** Something heavy has come down: a ring of air runs over the road, and the road cracks. */
export class Shockwave {
  readonly group = new Group();
  private readonly waves = Array.from({ length: COUNT }, () => {
    const material = new ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      uniforms: { age: { value: LIFE }, force: { value: 1 }, cracks: { value: 1 }, seed: { value: 0 }, tint: { value: new Color("#fff4e4") } },
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
    });
    const mesh = new Mesh(new PlaneGeometry(SIZE, SIZE), material);
    mesh.visible = false;
    mesh.renderOrder = 3;
    this.group.add(mesh);
    return { mesh, drift: new Vector3(), uniforms: material.uniforms as Record<"age" | "force" | "cracks" | "seed", { value: number }> };
  });
  private next = 0;

  /** @param velocity of the donut, as seen on the screen @param force 0..1 @param isRoad only a road gets cracks */
  strike(point: Vector3, normal: Vector3, velocity: Vector3, force: number, isRoad: boolean): void {
    this.show(point, normal, force, isRoad ? 0.65 + 0.35 * force : 0.45, false);
    // The air runs along with the donut. Otherwise it is gone before anybody sees it.
    this.waves[(this.next - 1) % COUNT]!.drift.copy(velocity).addScaledVector(normal, -velocity.dot(normal)).multiplyScalar(isRoad ? 0.9 : 0);
    if (isRoad) this.show(point, normal, force, 0.6 + 0.4 * force, true);
  }

  private show(point: Vector3, normal: Vector3, force: number, scale: number, isCrack: boolean): void {
    const { mesh, uniforms, drift } = this.waves[this.next++ % COUNT]!;
    drift.set(0, 0, 0);
    mesh.position.copy(point).addScaledVector(normal, 0.05);
    mesh.quaternion.setFromUnitVectors(FRONT, normal);
    mesh.scale.set(scale, isCrack ? scale * STRETCH : scale, 1);
    uniforms.age.value = 0;
    uniforms.force.value = force;
    uniforms.cracks.value = isCrack ? 1 : 0;
    uniforms.seed.value = Math.random() * 50;
    mesh.visible = true;
  }

  update(dt: number): void {
    for (const { mesh, uniforms, drift } of this.waves) {
      uniforms.age.value += dt;
      mesh.position.addScaledVector(drift, dt);
      if (uniforms.age.value >= LIFE) mesh.visible = false;
    }
  }
}
