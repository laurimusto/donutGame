import { BufferAttribute, BufferGeometry, Color, NormalBlending, Points, ShaderMaterial, Vector3 } from "three";
import type { Theme } from "./themes/Theme";

/** Pieces fall inside this box, which travels with the camera. Metres. */
const BOX = new Vector3(26, 13, 34);

interface Fall {
  count: number;
  colours: readonly string[];
  size: number;
  speed: number;
  sway: number;
  /** Leaves turn, so they get thin and wide again. */
  tumbles?: boolean;
  /** Height of a piece, compared with its width. Rain is long and thin. */
  stretch?: number;
  opacity?: number;
}

const FALLS: Record<NonNullable<Theme["weather"]>, Fall> = {
  snow: { count: 900, colours: ["#ffffff", "#f1f7ff"], size: 0.05, speed: 1.5, sway: 0.5 },
  leaves: { count: 70, colours: ["#d9772a", "#e3a632", "#b8432a", "#c9b23f"], size: 0.15, speed: 1.1, sway: 1.5, tumbles: true },
  rain: { count: 1100, colours: ["#dfe9f5", "#c4d3e6"], size: 0.34, speed: 15, sway: 0.05, stretch: 17, opacity: 0.42 },
  // Sparks rise instead of falling, and are brighter than white.
  embers: { count: 260, colours: ["#ff8a2a", "#ffc24a", "#ff5a1a"], size: 0.05, speed: -1.3, sway: 0.9 },
};

const VERTEX = `
  attribute vec3 tint;
  attribute float phase;
  uniform float time, size, speed, sway, scale;
  uniform vec3 viewer, box;
  varying vec3 colour;
  varying float turn;
  void main() {
    vec3 p = position;
    p.y -= time * speed * (0.75 + phase * 0.5);
    p.x += sin(time * (0.6 + phase) + phase * 40.0) * sway;
    p.z += cos(time * (0.5 + phase) + phase * 23.0) * sway;
    // The box moves with the camera, but the pieces stay where they are in the world.
    p = mod(p - viewer + box * 0.5, box) - box * 0.5 + viewer;
    vec4 seen = viewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * seen;
    gl_PointSize = clamp(size * (0.6 + phase * 0.8) * scale / -seen.z, 1.0, 46.0);
    colour = tint;
    turn = time * (2.0 + phase * 3.0) + phase * 6.3;
  }`;

const FRAGMENT = `
  uniform bool tumbles;
  uniform float stretch, opacity;
  varying vec3 colour;
  varying float turn;
  void main() {
    vec2 p = gl_PointCoord * 2.0 - 1.0;
    if (tumbles) {
      p = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * p;
      p.y /= 0.25 + 0.6 * abs(sin(turn * 0.7));
      p.x *= 1.0 + 0.6 * p.x * p.x;
    }
    p.x *= stretch;
    float edge = dot(p, p);
    if (edge > 1.0) discard;
    gl_FragColor = vec4(colour, tumbles ? 1.0 : opacity * (1.0 - edge * edge));
    #include <colorspace_fragment>
  }`;

/** Snow or leaves in the air around the camera. One draw call. */
export class Weather {
  readonly points: Points<BufferGeometry, ShaderMaterial>;

  constructor(kind: NonNullable<Theme["weather"]>) {
    const { count, colours, size, speed, sway, tumbles = false, stretch = 1, opacity = 0.85 } = FALLS[kind];
    const position = new Float32Array(count * 3);
    const tint = new Float32Array(count * 3);
    const phase = new Float32Array(count);
    const colour = new Color();
    for (let i = 0; i < count; i++) {
      position.set([Math.random() * BOX.x, Math.random() * BOX.y, Math.random() * BOX.z], i * 3);
      colour.set(colours[i % colours.length]!).toArray(tint, i * 3);
      phase[i] = Math.random();
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(position, 3));
    geometry.setAttribute("tint", new BufferAttribute(tint, 3));
    geometry.setAttribute("phase", new BufferAttribute(phase, 1));
    const uniforms = {
      time: { value: 0 },
      size: { value: size },
      speed: { value: speed },
      sway: { value: sway },
      scale: { value: 1 },
      viewer: { value: new Vector3() },
      box: { value: BOX },
      tumbles: { value: tumbles },
      stretch: { value: stretch },
      opacity: { value: opacity },
    };
    const material = new ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false, blending: NormalBlending });
    this.points = new Points(geometry, material);
    this.points.frustumCulled = false;
    this.points.renderOrder = 4;
  }

  /** @param pixels height of the picture in pixels, so flakes keep their size */
  update(dt: number, viewer: Vector3, pixels: number): void {
    const { time, viewer: at, scale } = this.points.material.uniforms;
    time!.value = (time!.value + dt) % 10000;
    (at!.value as Vector3).copy(viewer);
    scale!.value = pixels;
  }
}
