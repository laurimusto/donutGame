import type { Icing, Topping, Trail, Unlock } from "./Cosmetic";

const start: Unlock = { by: "start" };
const coins = (price: number): Unlock => ({ by: "coins", price });
const medals = (count: number): Unlock => ({ by: "medals", count });
const crumbs = (count: number): Unlock => ({ by: "crumbs", count });
const cups = (count: number): Unlock => ({ by: "cups", count });
const PARTY = ["#ffffff", "#ffd447", "#46d3b4", "#4a9cf0", "#e23b52", "#ff9736"];

export const ICINGS: readonly Icing[] = [
  { slot: "icing", id: "strawberry", name: "Strawberry", unlock: start, colour: "#f58db4", wet: "#ef4f8c", dough: "#ffffff", sprinkles: PARTY },
  { slot: "icing", id: "vanilla", name: "Vanilla", unlock: coins(150), colour: "#fff1d2", wet: "#ffe6b0", dough: "#ffffff", sprinkles: PARTY },
  { slot: "icing", id: "lemon", name: "Lemon", unlock: coins(300), colour: "#ffe36b", wet: "#ffcf1f", dough: "#fff6e2", sprinkles: ["#ffffff", "#7fce55", "#ff9736"] },
  { slot: "icing", id: "mint", name: "Mint chip", unlock: coins(400), colour: "#9fe5c5", wet: "#5fd0a3", dough: "#ffffff", sprinkles: ["#4a2418", "#5b2f1f", "#3a1a10"] },
  { slot: "icing", id: "chocolate", name: "Chocolate", unlock: medals(3), colour: "#5b2f1f", wet: "#3d1a10", dough: "#ffe9cf", sprinkles: ["#ffffff", "#ffe3b0", "#f58db4", "#ffffff"] },
  { slot: "icing", id: "blueberry", name: "Blueberry", unlock: coins(600), colour: "#7d8df0", wet: "#4457d8", dough: "#ffffff", sprinkles: ["#ffffff", "#c9d6ff", "#ffd447"] },
  { slot: "icing", id: "caramel", name: "Salted caramel", unlock: coins(700), colour: "#d98a3d", wet: "#c26a1a", dough: "#ffe2b8", sprinkles: ["#ffffff", "#fff3dc", "#ffffff"] },
  { slot: "icing", id: "matcha", name: "Matcha", unlock: coins(900), colour: "#a9c86a", wet: "#7fa83c", dough: "#a9795a", sprinkles: ["#ffffff", "#5b2f1f", "#f58db4"] },
  { slot: "icing", id: "velvet", name: "Red velvet", unlock: medals(7), colour: "#fff3e6", wet: "#ffe9d2", dough: "#c23a3f", sprinkles: ["#e23b52", "#a3122b", "#ff8fa0"] },
  { slot: "icing", id: "lavender", name: "Lavender", unlock: coins(1200), colour: "#c3a4ec", wet: "#a076df", dough: "#ffffff", sprinkles: ["#ffffff", "#ffe89a", "#7a5bc4"] },
  { slot: "icing", id: "candycane", name: "Candy cane", unlock: coins(1500), colour: "#ffffff", wet: "#f7fbff", dough: "#ffffff", sprinkles: ["#d8152f", "#d8152f", "#1f8a4c"] },
  { slot: "icing", id: "liquorice", name: "Liquorice", unlock: coins(1800), colour: "#27242c", wet: "#120f16", dough: "#8d8590", sprinkles: ["#ff5fa2", "#ffe34d", "#4de1ff"] },
  { slot: "icing", id: "neon", name: "Neon lime", unlock: coins(3000), colour: "#b6ff3a", wet: "#9bff00", dough: "#4c4a57", sprinkles: ["#ff3df2", "#00f0ff", "#ffffff"], glow: 0.55 },
  { slot: "icing", id: "chrome", name: "Chrome", unlock: coins(4000), colour: "#dfe6ee", wet: "#eef4fa", dough: "#b9bfc9", sprinkles: ["#ffffff", "#9fb4cc"], metal: 1 },
  { slot: "icing", id: "galaxy", name: "Galaxy", unlock: coins(5000), colour: "#2b1c5e", wet: "#1a0f49", dough: "#7a6a86", sprinkles: ["#ffffff", "#ffe89a", "#8ff0ff", "#ff9be8"], shimmer: 1 },
  { slot: "icing", id: "rainbow", name: "Rainbow", unlock: coins(7500), colour: "#ffffff", wet: "#ffffff", dough: "#ffffff", sprinkles: ["#ffffff"], rainbow: { saturation: 0.85, light: 0.6, bands: 1 } },
  { slot: "icing", id: "asphalt", name: "Open road", unlock: cups(10), colour: "#41434c", wet: "#2b2d35", dough: "#d9d2c8", sprinkles: ["#ffffff", "#ffd447", "#ffffff"] },
  { slot: "icing", id: "rosegold", name: "Rose gold", unlock: crumbs(18), colour: "#ffc2b3", wet: "#ffc9bc", dough: "#ffe0cf", sprinkles: ["#ffffff", "#ffe3da"], metal: 0.8, glow: 0.24 },
  { slot: "icing", id: "opal", name: "Opal", unlock: crumbs(30), colour: "#ffffff", wet: "#ffffff", dough: "#fff4ea", sprinkles: ["#ffd76a", "#fff2c0"], metal: 0.4, shimmer: 1, glow: 0.08, rainbow: { saturation: 0.95, light: 0.82, bands: 3 } },
  { slot: "icing", id: "gold", name: "Gold leaf", unlock: medals(15), colour: "#ffc53a", wet: "#ffcf4d", dough: "#ffe6b0", sprinkles: ["#ffffff", "#fff0b8"], metal: 1 },
];

export const TOPPINGS: readonly Topping[] = [
  { slot: "topping", id: "plain", name: "Nothing", unlock: start, shape: "none", count: 0 },
  { slot: "topping", id: "cherries", name: "Cherries", unlock: coins(200), shape: "cherry", count: 6 },
  { slot: "topping", id: "berries", name: "Blueberries", unlock: coins(400), shape: "berry", count: 14 },
  { slot: "topping", id: "marshmallows", name: "Marshmallows", unlock: coins(600), shape: "marshmallow", count: 9 },
  { slot: "topping", id: "strawberries", name: "Strawberries", unlock: medals(5), shape: "strawberry", count: 6 },
  { slot: "topping", id: "cookies", name: "Cookies", unlock: coins(900), shape: "cookie", count: 5 },
  { slot: "topping", id: "canes", name: "Candy canes", unlock: coins(1300), shape: "cane", count: 6 },
  { slot: "topping", id: "stars", name: "Sugar stars", unlock: coins(1800), shape: "star", count: 7 },
  { slot: "topping", id: "candles", name: "Birthday candles", unlock: coins(2800), shape: "candle", count: 8 },
  { slot: "topping", id: "minidonuts", name: "Mini donuts", unlock: coins(4500), shape: "minidonut", count: 6 },
  { slot: "topping", id: "cones", name: "Road cones", unlock: cups(3), shape: "cone", count: 8 },
  { slot: "topping", id: "nuggets", name: "Golden crumbs", unlock: crumbs(9), shape: "nugget", count: 11 },
  { slot: "topping", id: "crown", name: "Crown", unlock: medals(12), shape: "crown", count: 10 },
];

export const TRAILS: readonly Trail[] = [
  { slot: "trail", id: "clean", name: "Nothing", unlock: start, shape: "none", colours: [], density: 0, size: 0, life: 0, rise: 0 },
  { slot: "trail", id: "sugar", name: "Icing sugar", unlock: coins(200), shape: "lump", colours: ["#ffffff", "#fff1f6"], density: 1.6, size: 0.05, life: 0.7, rise: -2 },
  { slot: "trail", id: "flakes", name: "Snowflakes", unlock: coins(500), shape: "flake", colours: ["#ffffff", "#dff1ff"], density: 1.1, size: 0.1, life: 1.2, rise: -0.6 },
  { slot: "trail", id: "hearts", name: "Hearts", unlock: coins(900), shape: "heart", colours: ["#ff4d7e", "#ff8fb3", "#e2265f"], density: 0.8, size: 0.13, life: 1.1, rise: 1.4 },
  { slot: "trail", id: "stars", name: "Stars", unlock: medals(9), shape: "star", colours: ["#ffd447", "#fff0a8"], density: 0.8, size: 0.13, life: 1, rise: 0.8, isBright: true },
  { slot: "trail", id: "bubbles", name: "Soda bubbles", unlock: coins(1400), shape: "bubble", colours: ["#c8f4ff", "#ffffff", "#a8e6ff"], density: 1, size: 0.1, life: 1.4, rise: 2.2 },
  { slot: "trail", id: "confetti", name: "Confetti", unlock: coins(2000), shape: "paper", colours: PARTY, density: 1.8, size: 0.09, life: 1.2, rise: -2.4 },
  { slot: "trail", id: "sparks", name: "Hot sparks", unlock: coins(3200), shape: "lump", colours: ["#ffd23a", "#ff8a1f", "#ff4a12", "#fff2b0"], density: 2.6, size: 0.05, life: 0.65, rise: -3, isBright: true },
  { slot: "trail", id: "golddust", name: "Gold dust", unlock: crumbs(3), shape: "lump", colours: ["#ffd23a", "#fff0a8", "#ffb81f"], density: 2.4, size: 0.045, life: 1.1, rise: -0.8, isBright: true },
  { slot: "trail", id: "fireworks", name: "Fireworks", unlock: cups(6), shape: "star", colours: ["#ff4d7e", "#ffe34d", "#4de1ff", "#ffffff", "#a678ff"], density: 2.8, size: 0.09, life: 0.8, rise: 3.4, isBright: true },
  { slot: "trail", id: "stardust", name: "Rainbow stars", unlock: coins(6000), shape: "star", colours: ["#ff4d4d", "#ff9b3d", "#ffe34d", "#54e07a", "#4db8ff", "#a678ff"], density: 1.8, size: 0.13, life: 1.2, rise: 0.6, isBright: true },
];
