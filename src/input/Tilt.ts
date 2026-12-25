import { MathUtils } from "three";

/** Tilted this far from how the phone was held at the start, it steers fully. Degrees. */
const FULL = 21;
/** Hands are never quite still. Degrees. */
const DEAD = 1.4;
/** Share of the new value in every reading. */
const SMOOTH = 0.35;

/** Apple wants to be asked before a page may feel how the phone moves. */
type AskingEvent = typeof DeviceOrientationEvent & { requestPermission?: () => Promise<"granted" | "denied"> };

/** Steering by tilting the phone. */
export class Tilt {
  private level: number | null = null;
  private seen: number | null = null;
  private isOn = false;

  constructor(private readonly target: Window) {}

  /** Can this device be tilted at all? */
  static get isPossible(): boolean {
    return typeof DeviceOrientationEvent !== "undefined" && matchMedia("(pointer: coarse)").matches;
  }

  get isActive(): boolean {
    return this.isOn && this.seen !== null;
  }

  /** -1 = left, 1 = right. */
  get steer(): number {
    if (this.seen === null || this.level === null) return 0;
    const lean = this.seen - this.level;
    const beyond = Math.sign(lean) * Math.max(0, Math.abs(lean) - DEAD);
    return MathUtils.clamp(beyond / (FULL - DEAD), -1, 1);
  }

  /** Call it from a tap, or an iPhone does not even ask. Returns false when the player or the browser says no. */
  async turnOn(): Promise<boolean> {
    const ask = (DeviceOrientationEvent as AskingEvent).requestPermission;
    try {
      if (ask && (await ask.call(DeviceOrientationEvent)) !== "granted") return false;
    } catch {
      return false;
    }
    if (!this.isOn) this.target.addEventListener("deviceorientation", this.feel);
    this.isOn = true;
    return true;
  }

  turnOff(): void {
    this.target.removeEventListener("deviceorientation", this.feel);
    this.isOn = false;
    this.seen = this.level = null;
  }

  /** However the phone is held right now, that is straight ahead. */
  calibrate(): void {
    this.level = this.seen;
  }

  private readonly feel = (event: DeviceOrientationEvent): void => {
    if (event.gamma === null || event.beta === null) return;
    const now = Tilt.leanOf(event.beta, event.gamma);
    this.seen = this.seen === null ? now : this.seen + (now - this.seen) * SMOOTH;
    this.level ??= this.seen;
  };

  /**
   * How far the right edge of the phone hangs down, degrees. `gamma` alone jumps when
   * the phone stands upright, so this takes the pull of gravity along the screen.
   */
  static leanOf(beta: number, gamma: number): number {
    const [b, g] = [MathUtils.degToRad(beta), MathUtils.degToRad(gamma)];
    return MathUtils.radToDeg(Math.asin(MathUtils.clamp(Math.cos(b) * Math.sin(g), -1, 1)));
  }
}
