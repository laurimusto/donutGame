import type { PowerUpKind } from "../level/PowerUpField";

/** One colour for each power-up: bubble, light on the road, particles and display. */
export const POWER_UP_TINTS: Readonly<Record<PowerUpKind, string>> = {
  espresso: "#ff7a1a",
  magnet: "#ffc21a",
  shield: "#3cc4ff",
  giant: "#ff4f9e",
  bounce: "#5fe07a",
  double: "#a86bff",
};
