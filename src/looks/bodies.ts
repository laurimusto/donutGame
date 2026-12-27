import type { DonutSpec } from "../mods/DonutSpec";
import type { Body } from "./Cosmetic";

const nothing = (): void => {};

/**
 * Everything that can sit in the slingshot. A body is good at one thing and bad at
 * another, so none of them is simply the best. Upgrades work for all of them.
 */
export const BODIES: readonly Body[] = [
  { slot: "body", id: "donut", name: "Donut", unlock: { by: "start" }, shape: "donut", good: "Good at everything", bad: "Best at nothing", bake: nothing },
  {
    slot: "body", id: "bagel", name: "Bagel", unlock: { by: "coins", price: 2500 }, shape: "bagel", good: "Heavy: keeps its speed", bad: "Jumps lower",
    bake: (spec: DonutSpec) => {
      spec.density *= 1.3;
      spec.hopSpeed *= 0.9;
    },
  },
  {
    slot: "body", id: "cookie", name: "Cookie", unlock: { by: "coins", price: 4500 }, shape: "cookie", good: "Rolls further", bad: "Steers worse",
    bake: (spec: DonutSpec) => {
      spec.rollingResistance *= 0.72;
      spec.steering *= 0.86;
    },
  },
  {
    slot: "body", id: "cinnamon", name: "Cinnamon Roll", unlock: { by: "medals", count: 9 }, shape: "cinnamon", good: "Sticky: grips and turns", bad: "Rolls slower",
    bake: (spec: DonutSpec) => {
      spec.grip *= 1.2;
      spec.steering *= 1.14;
      spec.rollingResistance *= 1.2;
    },
  },
  {
    slot: "body", id: "bun", name: "Vastlakukkel", unlock: { by: "secret", hint: "Reach a cup with empty pockets" }, shape: "bun", good: "Fluffy: jumps higher", bad: "The wind loves it",
    bake: (spec: DonutSpec) => {
      spec.hopSpeed *= 1.16;
      spec.dragCoefficient *= 1.3;
    },
  },
  {
    slot: "body", id: "cheese", name: "Cheese Wheel", unlock: { by: "secret", hint: "Be rude to the moon" }, shape: "cheese", good: "Very heavy", bad: "Turns like a cheese",
    bake: (spec: DonutSpec) => {
      spec.density *= 1.6;
      spec.steering *= 0.8;
    },
  },
  {
    slot: "body", id: "tyre", name: "Tyre", unlock: { by: "secret", hint: "Knock on the name of the game" }, shape: "tyre", good: "Grips like a tyre", bad: "Not food",
    bake: (spec: DonutSpec) => {
      spec.grip *= 1.35;
      spec.dragCoefficient *= 1.15;
    },
  },
  {
    slot: "body", id: "cosmic", name: "The Infinity Donut", unlock: { by: "secret", hint: "Endless may not be endless" }, shape: "cosmic", good: "Rolls, jumps and turns a bit better", bad: "Nobody will believe you",
    bake: (spec: DonutSpec) => {
      spec.rollingResistance *= 0.88;
      spec.hopSpeed *= 1.08;
      spec.steering *= 1.08;
    },
  },
];
