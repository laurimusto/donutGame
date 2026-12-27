import { Color } from "three";
import type { ThemeId } from "../../level/LevelPlan";
import { CandyForest } from "../scenery/CandyForest";
import { CanyonWalls } from "../scenery/Canyon";
import { Fields, Windmill } from "../scenery/Countryside";
import { FerrisWheel } from "../scenery/FerrisWheel";
import { Bunting, DistanceSigns, Lamps, LightString, SignPoles } from "../scenery/overhead";
import { FlourSacks } from "../scenery/FlourSacks";
import { LavaRivers, LavaRocks, Volcano } from "../scenery/LavaLand";
import { MoonScape } from "../scenery/MoonScape";
import { Railing, Sea, SeaMarks } from "../scenery/SeaSide";
import { StartHouse, TownRow } from "../scenery/Town";
import { NeonCity } from "../scenery/NeonCity";
import { SkyRoad } from "../scenery/SkyRoad";
import { ToyRoom } from "../scenery/ToyRoom";
import type { LandPoint, Theme } from "./Theme";

/** Gardens that rise a little behind the houses. */
const GENTLE: readonly LandPoint[] = [
  { x: 0, lift: 0.09, shade: 0.8 },
  { x: 4.6, lift: 0.5, shade: 1 },
  { x: 20.6, lift: 1.5, shade: 1 },
  { x: 65.6, lift: 4, shade: 0.95 },
];

/** Grass that falls down to the sea. */
const CLIFF: readonly LandPoint[] = [
  { x: 0, lift: 0.08, shade: 0.75 },
  { x: 1.6, lift: -0.5, shade: 0.95 },
  { x: 6.6, lift: -3, shade: 1 },
  { x: 24.6, lift: -13, shade: 0.95 },
  { x: 80.6, lift: -52, shade: 0.85 },
  { x: 160.6, lift: -110, shade: 0.8 },
];

const ROLLING: readonly LandPoint[] = [
  { x: 0, lift: 0.08, shade: 0.75 },
  { x: 3.6, lift: 0.2, shade: 1 },
  { x: 20.6, lift: 0.95, shade: 1.04 },
  { x: 50.6, lift: 3.4, shade: 0.94 },
  { x: 110.6, lift: 4.5, shade: 1.02 },
];

/** Walls of stone in steps, like layers of a cake. */
const CANYON: readonly LandPoint[] = [
  { x: 0, lift: 0.08, shade: 0.72 },
  { x: 3, lift: 0.5, shade: 1 },
  { x: 5.8, lift: 2.6, shade: 0.74 },
  { x: 7, lift: 6.4, shade: 1.12 },
  { x: 10.1, lift: 7.4, shade: 0.7 },
  { x: 11.4, lift: 13, shade: 1.08 },
  { x: 15.6, lift: 14.2, shade: 0.68 },
  { x: 17.2, lift: 20.5, shade: 1.1 },
  { x: 30.6, lift: 22, shade: 0.9 },
  { x: 120.6, lift: 25, shade: 0.95 },
];

/** A bank of rock that ends in the lava. */
const LAVA_BANK: readonly LandPoint[] = [
  { x: 0, lift: 0.08, shade: 0.6 },
  { x: 0.6, lift: -0.05, shade: 0.9 },
  { x: 1.4, lift: -0.8, shade: 0.7 },
  { x: 2.2, lift: -2, shade: 0.5 },
];

const MOON_LAND: readonly LandPoint[] = [
  { x: 0, lift: 0.08, shade: 0.78 },
  { x: 4.6, lift: 0.3, shade: 1 },
  { x: 16.6, lift: 1.3, shade: 0.94 },
  { x: 38.6, lift: 1, shade: 1.02 },
  { x: 70.6, lift: 4.6, shade: 0.92 },
  { x: 140.6, lift: 7, shade: 0.98 },
];

const spring: Theme = {
  textures: { surfaces: ["cobbles"], pictures: ["sky"] },
  light: {
    sky: "sky",
    skyGlow: [1.5, 1.28, 1.08],
    sun: [0.34, 0.76, 0.55],
    sunColour: "#fff0d6",
    sunPower: 3.4,
    above: "#e6eeff",
    below: "#bfa98e",
    fill: 0.95,
    haze: "#c9e0ee",
    hazeFrom: 60,
    exposure: 1.02,
    reflections: 0.95,
    donutLamp: 0,
    mirror: ["#5f5c59", "#a08a72", "#8d9488"],
  },
  ground: {
    walk: "pavement",
    walkTint: "#ffffff",
    curbTint: "#c9c4bb",
    land: "grass",
    landTint: new Color("#ffffff"),
    isLandTinted: false,
    landLeft: GENTLE,
    landRight: GENTLE,
    hasMarkings: true,
    tracks: 0,
    finish: "grass",
  },
  houses: {
    plaster: ["#f4d08a", "#f0bfa9", "#d5e0c6", "#c1d6e4", "#f8edd4", "#e9a685", "#f2dda9", "#d9cfe4"],
    siding: ["#e2b944", "#a84a39", "#7ba28c", "#94b2c4", "#f5ecd6", "#d98a55"],
    mix: [0.56, 0.28, 0.16],
    accents: ["#2f5d50", "#234f78", "#8c2f39", "#46415f", "#a9572a", "#3d6b74"],
    roof: "roof",
    roofTint: "#f3efe6",
    lit: 0,
  },
  plants: { tree: "leafy", isTinted: false, leaves: [new Color(0.59, 0.71, 0.51), new Color(0.62, 0.7, 0.46)], hedge: new Color(0.59, 0.71, 0.51) },
  fence: "#f2ece0",
  lampsLit: false,
  weather: null,
  parts: () => [
    new StartHouse({ colour: "#f3dfc0", accent: "#c43d6b", wall: "plaster" }),
    new TownRow(-1),
    new TownRow(1),
    new Lamps(),
    new Bunting(["#ef6a9b", "#fff6e6", "#59bfa4", "#f4c13d"]),
    new DistanceSigns(),
    new FlourSacks(),
  ],
};

const winter: Theme = {
  textures: { surfaces: ["snow"], pictures: ["sky-winter"] },
  light: {
    sky: "sky-winter",
    skyGlow: [1.22, 1.24, 1.3],
    sun: [0.5, 0.52, 0.42],
    sunColour: "#ffeed8",
    sunPower: 2.7,
    above: "#dfe9fb",
    below: "#cfd8e6",
    fill: 0.85,
    haze: "#dce7f1",
    hazeFrom: 30,
    exposure: 0.9,
    reflections: 0.8,
    donutLamp: 0,
    mirror: ["#cfd9e6", "#a99c92", "#9da6b4"],
  },
  ground: {
    walk: "snow",
    walkTint: "#f6f9ff",
    curbTint: "#e3ebf5",
    land: "snow",
    landTint: new Color("#f7faff"),
    isLandTinted: false,
    landLeft: GENTLE,
    landRight: GENTLE,
    hasMarkings: false,
    tracks: 0.34,
    finish: "snow",
  },
  houses: {
    plaster: ["#e9b06f", "#d98f7a", "#c9d3c0", "#a9c3d6", "#efe0c4", "#c9705c", "#e6c587"],
    siding: ["#a8382f", "#8d2f2a", "#5d8776", "#c98f3a", "#7d9bb0"],
    mix: [0.42, 0.4, 0.18],
    accents: ["#1f5c43", "#a32632", "#244a70", "#7b2c3c", "#c08a2c"],
    roof: "snow",
    roofTint: "#f7faff",
    lit: 0.3,
  },
  plants: { tree: "spruce", isTinted: true, leaves: [new Color("#33584a"), new Color("#eef4fb")], hedge: new Color("#dfe9f2") },
  fence: "#e9eef4",
  lampsLit: false,
  weather: "snow",
  parts: () => [
    new StartHouse({ colour: "#a8382f", accent: "#1f5c43", wall: "siding" }),
    new TownRow(-1, "market"),
    new TownRow(1, "market"),
    new Lamps(),
    new LightString(["#ffd98a", "#ff5a4f", "#ffd98a", "#5fd08a", "#ffd98a", "#5aa7ff"], 1.5),
    new DistanceSigns("#a32632"),
    new FlourSacks("#f4f6fa"),
  ],
};

const harbour: Theme = {
  textures: { surfaces: ["planks", "cobbles"], bumps: ["water"], pictures: ["sky-sunset"] },
  light: {
    sky: "sky-sunset",
    skyGlow: [1.25, 1.1, 1.05],
    sun: [0.72, 0.46, -0.24],
    sunColour: "#ffbe82",
    sunPower: 3.3,
    above: "#c9b6d8",
    below: "#a07c6e",
    fill: 1,
    haze: "#f0b896",
    hazeFrom: 70,
    exposure: 1.02,
    reflections: 0.95,
    donutLamp: 0,
    mirror: ["#5c5358", "#d98d5f", "#7a6f80"],
  },
  ground: {
    walk: "pavement",
    walkTint: "#f1e6dc",
    curbTint: "#b9aca2",
    land: "grass",
    landTint: new Color("#a2a65f"),
    isLandTinted: true,
    landLeft: GENTLE,
    landRight: CLIFF,
    hasMarkings: true,
    tracks: 0,
    finish: "water",
  },
  houses: {
    plaster: ["#f3e6d2", "#e8c7a4", "#dcd8cf"],
    siding: ["#b23a2e", "#f1ebdf", "#2f5f86", "#d39a35", "#3f7a6d", "#8d2f2a"],
    mix: [0.18, 0.76, 0.06],
    accents: ["#234f78", "#f3efe6", "#1f4b45", "#8c2f39"],
    roof: "roof",
    roofTint: "#e8dcd2",
    lit: 0.22,
  },
  plants: { tree: "leafy", isTinted: false, leaves: [new Color(0.62, 0.62, 0.42), new Color(0.7, 0.62, 0.36)], hedge: new Color(0.6, 0.62, 0.42) },
  fence: "#f2ece0",
  lampsLit: false,
  weather: null,
  parts: () => [
    new StartHouse({ colour: "#2f5f86", accent: "#f3efe6", wall: "siding" }),
    new TownRow(-1),
    new Sea("#1d4a5e"),
    new Railing(1),
    new SeaMarks(),
    new Lamps(),
    new SignPoles([1]),
    new Bunting(["#d8432f", "#f6f1e6", "#2c6d8f", "#f2b632"]),
    new DistanceSigns("#234f78"),
    new FlourSacks("#cdb99a"),
  ],
};

const autumn: Theme = {
  textures: { surfaces: ["gravel"], pictures: ["sky-autumn"] },
  light: {
    sky: "sky-autumn",
    skyGlow: [1.4, 1.22, 1],
    sun: [-0.62, 0.52, 0.4],
    sunColour: "#ffd9a0",
    sunPower: 3.5,
    above: "#dfe4f0",
    below: "#b98f5a",
    fill: 0.9,
    haze: "#ead9b8",
    hazeFrom: 60,
    exposure: 1,
    reflections: 0.85,
    donutLamp: 0,
    mirror: ["#8d7656", "#a98a4e", "#b57f3e"],
  },
  ground: {
    walk: "grass",
    walkTint: "#ffffff",
    curbTint: "#b59a72",
    land: "grass",
    landTint: new Color("#c7a64f"),
    isLandTinted: true,
    landLeft: ROLLING,
    landRight: ROLLING,
    hasMarkings: false,
    tracks: 0.16,
    finish: "grass",
  },
  houses: {
    plaster: ["#f3e6d2"],
    siding: ["#a3372b", "#c98f3a", "#f1ebdf"],
    mix: [0.1, 0.9, 0],
    accents: ["#f2ece0", "#3a4a3a"],
    roof: "roof",
    roofTint: "#d9c9b4",
    lit: 0,
  },
  plants: {
    tree: "leafy",
    isTinted: true,
    leaves: [new Color("#d9772a"), new Color("#e3a632"), new Color("#b8432a"), new Color("#a8a03c"), new Color("#e08a2b")],
    hedge: new Color("#a8a03c"),
  },
  fence: "#9c7b58",
  lampsLit: false,
  weather: "leaves",
  parts: () => [
    new StartHouse({ colour: "#c98f3a", accent: "#7b2c3c", wall: "siding" }),
    new Fields(),
    new Windmill(0.3, -34),
    new Windmill(0.82, 38),
    new SignPoles([-1, 1]),
    new DistanceSigns("#7b5a2e"),
    new FlourSacks("#d8c39a"),
  ],
};

const night: Theme = {
  textures: { pictures: ["sky-night"] },
  light: {
    sky: "sky-night",
    skyGlow: [2.4, 2.4, 2.8],
    sun: [0.42, 0.62, -0.32],
    sunColour: "#aebcff",
    sunPower: 0.75,
    above: "#5a5f9c",
    below: "#6b4532",
    fill: 1.15,
    haze: "#1c1c36",
    hazeFrom: 40,
    exposure: 1.12,
    reflections: 0.6,
    donutLamp: 26,
    mirror: ["#2a2430", "#a5673a", "#8a4f6b"],
  },
  ground: {
    walk: "pavement",
    walkTint: "#cfc8d8",
    curbTint: "#9c96a6",
    land: "grass",
    landTint: new Color("#5d6b4c"),
    isLandTinted: true,
    landLeft: GENTLE,
    landRight: GENTLE,
    hasMarkings: true,
    tracks: 0,
    finish: "grass",
  },
  houses: {
    plaster: ["#b9a7c4", "#c79a8e", "#93a7bd", "#cbb58f", "#a98fb0"],
    siding: ["#7a4a55", "#54708a", "#8b7a4c", "#6b5a86"],
    mix: [0.56, 0.28, 0.16],
    accents: ["#c43d6b", "#2f7d8c", "#c98f3a", "#6a4fb0"],
    roof: "roof",
    roofTint: "#8f86a0",
    lit: 0.62,
  },
  plants: { tree: "leafy", isTinted: false, leaves: [new Color(0.4, 0.5, 0.5)], hedge: new Color(0.38, 0.48, 0.48) },
  fence: "#cfc6da",
  lampsLit: true,
  weather: null,
  parts: () => [
    new StartHouse({ colour: "#c79a8e", accent: "#c43d6b", wall: "plaster" }),
    new TownRow(-1, "market"),
    new TownRow(1, "market"),
    new FerrisWheel(0.16, 34),
    new FerrisWheel(0.52, -34),
    new FerrisWheel(0.95, 36),
    new Lamps(),
    new LightString(["#ff5fa8", "#ffd35a", "#5fe0ff", "#ffd35a", "#8dff7a", "#ffd35a"], 2.6, 31),
    new DistanceSigns("#6a2f8f"),
    new FlourSacks("#bdb2c9"),
  ],
};

const candy: Theme = {
  textures: { surfaces: ["chocolate", "snow"], pictures: ["sky-candy"] },
  light: {
    sky: "sky-candy",
    skyGlow: [1.3, 1.16, 1.26],
    sun: [-0.42, 0.66, 0.5],
    sunColour: "#ffeadd",
    sunPower: 3.1,
    above: "#ffe6f4",
    below: "#eaa9c8",
    fill: 1.05,
    haze: "#f7d0e2",
    hazeFrom: 55,
    exposure: 0.98,
    reflections: 0.95,
    donutLamp: 0,
    mirror: ["#6b4030", "#f3b6cf", "#b7e3d4"],
  },
  ground: {
    walk: "snow",
    walkTint: "#ffe3ef",
    curbTint: "#ff9cc4",
    land: "snow",
    landTint: new Color("#ffc4dc"),
    isLandTinted: false,
    landLeft: ROLLING,
    landRight: ROLLING,
    hasMarkings: false,
    tracks: 0.08,
    finish: "snow",
  },
  houses: {
    plaster: ["#b8743a", "#a9652f", "#c08a4c", "#9c5a2c"],
    siding: ["#b8743a"],
    mix: [1, 0, 0],
    accents: ["#ff5f9a", "#36b597", "#8a5fd6", "#e8902a"],
    roof: "snow",
    roofTint: "#fff6fa",
    lit: 0.35,
  },
  plants: {
    tree: "leafy",
    isTinted: true,
    leaves: [new Color("#ff9cc8"), new Color("#c6a2ff"), new Color("#93e6c6"), new Color("#ffc2de")],
    hedge: new Color("#93e6c6"),
  },
  fence: "#fff4f8",
  lampsLit: false,
  weather: null,
  parts: () => [
    new StartHouse({ colour: "#b8743a", accent: "#ff5f9a", wall: "plaster" }),
    new CandyForest(),
    new SignPoles([-1, 1]),
    new Bunting(["#ff5f9a", "#ffffff", "#36c6b0", "#ffd23e", "#8d62e0"]),
    new DistanceSigns("#c43d8f"),
    new FlourSacks("#fff3f8"),
  ],
};

const desert: Theme = {
  textures: { surfaces: ["sand"], pictures: ["sky-desert"] },
  light: {
    sky: "sky-desert",
    skyGlow: [1.4, 1.24, 1.05],
    sun: [0.5, 0.62, 0.48],
    sunColour: "#ffedcb",
    sunPower: 3.7,
    above: "#dfe9ff",
    below: "#d98f5a",
    fill: 0.9,
    haze: "#eecfa6",
    hazeFrom: 80,
    exposure: 0.98,
    reflections: 0.85,
    donutLamp: 0,
    mirror: ["#c98a55", "#b5613a", "#c2703f"],
  },
  ground: {
    walk: "sand",
    walkTint: "#fff0dc",
    curbTint: "#b0764f",
    land: "sand",
    landTint: new Color("#f4c9b2"),
    isLandTinted: false,
    landLeft: CANYON,
    landRight: CANYON,
    hasMarkings: false,
    tracks: 0.14,
    finish: "sand",
  },
  houses: {
    plaster: ["#e8c49a"],
    siding: ["#c98f5a", "#a9653a"],
    mix: [0.4, 0.6, 0],
    accents: ["#2f7d8c", "#8c3b22"],
    roof: "roof",
    roofTint: "#d9b08a",
    lit: 0,
  },
  plants: { tree: "leafy", isTinted: true, leaves: [new Color("#8a9a4c")], hedge: new Color("#8a9a4c") },
  fence: "#8a5f3f",
  lampsLit: false,
  weather: null,
  parts: () => [
    new StartHouse({ colour: "#d9a066", accent: "#2f7d8c", wall: "siding" }),
    new CanyonWalls(),
    new SignPoles([-1, 1]),
    new DistanceSigns("#8c3b22"),
    new FlourSacks("#d8b98e"),
  ],
};

const rain: Theme = {
  textures: { pictures: ["sky-rain"] },
  light: {
    sky: "sky-rain",
    skyGlow: [2.3, 2.4, 2.6],
    sun: [0.35, 0.8, 0.4],
    sunColour: "#d5deec",
    sunPower: 1.1,
    above: "#c2cfe2",
    below: "#6f7480",
    fill: 1.55,
    haze: "#8491a1",
    hazeFrom: 22,
    exposure: 1.02,
    reflections: 1.1,
    donutLamp: 9,
    mirror: ["#3a4048", "#a07a4f", "#6f7f92"],
  },
  ground: {
    walk: "pavement",
    walkTint: "#9aa3b0",
    curbTint: "#8d949f",
    land: "grass",
    landTint: new Color("#5f7a55"),
    isLandTinted: true,
    landLeft: GENTLE,
    landRight: GENTLE,
    hasMarkings: true,
    tracks: 0,
    finish: "grass",
  },
  houses: {
    plaster: ["#b9a98c", "#a58f86", "#9fae9c", "#94a5b4", "#c0b79f"],
    siding: ["#8a7a4a", "#7a4038", "#5f7d70", "#6f8798"],
    mix: [0.46, 0.26, 0.28],
    accents: ["#234f78", "#8c2f39", "#2f5d50", "#a9772a"],
    roof: "roof",
    roofTint: "#9a9a9e",
    lit: 0.6,
  },
  plants: { tree: "leafy", isTinted: false, leaves: [new Color(0.42, 0.52, 0.42)], hedge: new Color(0.4, 0.5, 0.4) },
  fence: "#b8bcc4",
  lampsLit: true,
  weather: "rain",
  parts: () => [
    new StartHouse({ colour: "#a58f86", accent: "#c43d6b", wall: "plaster" }),
    new TownRow(-1),
    new TownRow(1),
    new Lamps(),
    new DistanceSigns("#234f78"),
    new FlourSacks("#a9a293"),
  ],
};

const lava: Theme = {
  textures: { surfaces: ["basalt"], pictures: ["sky-lava"] },
  light: {
    sky: "sky-lava",
    skyGlow: [2.6, 1.9, 1.7],
    sun: [0.3, 0.6, -0.3],
    sunColour: "#ffdcc8",
    sunPower: 1.7,
    above: "#8488a0",
    below: "#d2602a",
    fill: 1.15,
    haze: "#38100a",
    hazeFrom: 40,
    exposure: 1.08,
    reflections: 0.85,
    donutLamp: 16,
    mirror: ["#4a3230", "#ff7a2a", "#c4481a"],
  },
  ground: {
    walk: "basalt",
    walkTint: "#c9b8b4",
    curbTint: "#8a7a76",
    land: "basalt",
    landTint: new Color("#b3a29e"),
    isLandTinted: false,
    landLeft: LAVA_BANK,
    landRight: LAVA_BANK,
    hasMarkings: false,
    tracks: 0.1,
    finish: "basalt",
  },
  houses: {
    plaster: ["#6a4a40"],
    siding: ["#5a3a34"],
    mix: [0, 0, 1],
    accents: ["#ff7a1a"],
    roof: "roof",
    roofTint: "#6a5a58",
    lit: 0.8,
  },
  plants: { tree: "leafy", isTinted: true, leaves: [new Color("#5a4030")], hedge: new Color("#5a4030") },
  fence: "#6b4a3c",
  lampsLit: true,
  weather: "embers",
  parts: () => [
    new StartHouse({ colour: "#6a4a40", accent: "#ff7a1a", wall: "brick" }),
    new LavaRivers(),
    new LavaRocks(),
    new Volcano(0.3, 135),
    new Volcano(0.66, -140),
    new Volcano(1.05, 120),
    new SignPoles([-1, 1]),
    new DistanceSigns("#7a1f10"),
    new FlourSacks("#a08c82"),
  ],
};

const moon: Theme = {
  textures: { surfaces: ["moondust"], pictures: ["sky-space"] },
  light: {
    sky: "sky-space",
    skyGlow: [3, 3, 3.4],
    sun: [0.6, 0.52, 0.42],
    sunColour: "#ffffff",
    sunPower: 4.1,
    above: "#4a5470",
    below: "#8f8f9c",
    fill: 0.75,
    haze: "#0a0a12",
    hazeFrom: 130,
    exposure: 1,
    reflections: 0.55,
    donutLamp: 14,
    mirror: ["#9a9aa2", "#55586a", "#55586a"],
  },
  ground: {
    walk: "moondust",
    walkTint: "#eeeef4",
    curbTint: "#b9b9c4",
    land: "moondust",
    landTint: new Color("#dcdce6"),
    isLandTinted: false,
    landLeft: MOON_LAND,
    landRight: MOON_LAND,
    hasMarkings: true,
    tracks: 0.12,
    finish: "moondust",
  },
  houses: {
    plaster: ["#eeeef4"],
    siding: ["#d8d8e2"],
    mix: [1, 0, 0],
    accents: ["#c43d6b", "#3a4a9c"],
    roof: "roof",
    roofTint: "#c9c9d6",
    lit: 0.7,
  },
  plants: { tree: "leafy", isTinted: true, leaves: [new Color("#8a8a96")], hedge: new Color("#8a8a96") },
  fence: "#d8d8e2",
  lampsLit: true,
  weather: null,
  parts: () => [
    new StartHouse({ colour: "#eeeef4", accent: "#c43d6b", wall: "plaster" }),
    new MoonScape(),
    new SignPoles([-1, 1]),
    new DistanceSigns("#3a4a9c"),
    new FlourSacks("#c9c9d2"),
  ],
};

/** Turns the red sand of the canyon into the sand of a beach. */
const WHITE_SAND = new Color(1.22, 1.9, 2.7);

/** Sand, sun, and the sea on the right. */
const beach: Theme = {
  ...harbour,
  textures: { surfaces: ["sand"], bumps: ["water"], pictures: ["sky"] },
  light: { ...desert.light, sky: "sky", skyGlow: [1.5, 1.32, 1.15], haze: "#d3e8f0", sun: [0.55, 0.7, 0.3], mirror: ["#c9a070", "#5fa9c4", "#d8c49a"] },
  ground: { ...harbour.ground, walk: "sand", roadTint: WHITE_SAND, walkTint: WHITE_SAND, curbTint: "#e6d3ac", land: "sand", landTint: WHITE_SAND, isLandTinted: false, hasMarkings: false, tracks: 0.16 },
  houses: { ...harbour.houses, siding: ["#59bfa4", "#f1ebdf", "#ffb3c7", "#ffd257", "#7cc4e8"], accents: ["#ffffff", "#e14a85", "#2c6d8f"], lit: 0 },
  plants: { ...harbour.plants, leaves: [new Color(0.5, 0.68, 0.38), new Color(0.6, 0.7, 0.36)] },
  parts: () => [
    new StartHouse({ colour: "#59bfa4", accent: "#ffffff", wall: "siding" }),
    new TownRow(-1, "market"),
    new Sea("#1f7f9a"),
    new Railing(1),
    new SeaMarks(),
    new SignPoles([1]),
    new Bunting(["#ffd257", "#ffffff", "#e14a85", "#59bfa4"]),
    new DistanceSigns("#e14a85"),
    new FlourSacks("#ecd9b0"),
  ],
};

/** A lake in the winter night, with lights over the ice. */
const ice: Theme = {
  ...winter,
  textures: { surfaces: ["ice", "snow"], pictures: ["sky-night"] },
  light: { ...night.light, skyGlow: [2.2, 3.1, 3.2], sunColour: "#bfe6ff", sunPower: 1.5, above: "#6f9ab8", below: "#4f7a92", fill: 1.35, haze: "#17304a", hazeFrom: 60, donutLamp: 18, reflections: 1, mirror: ["#7fb4cc", "#dfeefb", "#9cc8e0"] },
  ground: { ...winter.ground, curbTint: "#bfe0ee", landLeft: ROLLING, landRight: ROLLING, tracks: 0.05 },
  lampsLit: true,
  parts: () => [
    new StartHouse({ colour: "#2f5f86", accent: "#eaf6fd", wall: "siding" }),
    new Lamps(),
    new LightString(["#8ff0ff", "#ffffff", "#b99cff", "#8dffcf"], 2.2),
    new SignPoles([-1, 1]),
    new DistanceSigns("#234f78"),
    new FlourSacks("#e6f1f8"),
  ],
};

/** You hear the sheep, but you do not see them. */
const fog: Theme = {
  ...autumn,
  textures: { surfaces: ["cobbles"], pictures: ["sky-rain"] },
  light: { ...rain.light, sunPower: 0.9, above: "#c9d3cf", below: "#7b8478", fill: 1.8, haze: "#a9b5b0", donutLamp: 14, mirror: ["#7d8580", "#9aa59c", "#9aa59c"] },
  ground: { ...autumn.ground, landTint: new Color("#7d8a5c"), curbTint: "#8d9488", walkTint: "#c3cbb4" },
  plants: { ...autumn.plants, leaves: [new Color("#7a7f4c"), new Color("#8a6f3c"), new Color("#6b7a52")], hedge: new Color("#6b7a52") },
  lampsLit: true,
  weather: null,
  parts: () => [
    new StartHouse({ colour: "#7d8a7a", accent: "#c98f3a", wall: "siding" }),
    new Fields(),
    new Windmill(0.4, -30),
    new Lamps(),
    new SignPoles([-1, 1]),
    new DistanceSigns("#3a4a3a"),
    new FlourSacks("#c3c6b4"),
  ],
};

/** The secret street: candy under a sky full of stars. */
const dream: Theme = {
  ...candy,
  textures: { surfaces: ["chocolate", "snow"], pictures: ["sky-space"] },
  light: { ...night.light, sky: "sky-space", skyGlow: [3, 2.6, 3.6], sunColour: "#ffd0f2", sunPower: 1.9, above: "#8d6fd0", below: "#c45a9a", fill: 1.35, haze: "#2a1240", hazeFrom: 70, donutLamp: 22, mirror: ["#4a2a5a", "#ff8fd0", "#8ff0ff"] },
  ground: { ...candy.ground, walkTint: "#d9b3ff", curbTint: "#8ff0ff", landTint: new Color("#b088f0") },
  lampsLit: true,
  parts: () => [
    new StartHouse({ colour: "#8d62e0", accent: "#8ff0ff", wall: "plaster" }),
    new CandyForest(),
    new LightString(["#ff5fa8", "#8ff0ff", "#ffd35a", "#b98cff"], 2.6, 31),
    new SignPoles([-1, 1]),
    new DistanceSigns("#6a2f8f"),
    new FlourSacks("#d9c3f0"),
  ],
};

/** The floor of a child's room. It is late, and nobody has tidied up. */
const toys: Theme = {
  ...spring,
  textures: { surfaces: ["planks"], pictures: ["sky-sunset"] },
  light: { ...spring.light, sky: "sky-sunset", skyGlow: [1.5, 1.25, 1], sunColour: "#ffe2b0", above: "#ffe9cc", below: "#c98f5a", haze: "#ffdcb0", hazeFrom: 70, mirror: ["#b98656", "#e8483f", "#3f8fe0"] },
  ground: { ...spring.ground, walk: "planks", walkTint: "#e8c79a", curbTint: "#ffc531", land: "wood", landTint: new Color("#e9c08a"), isLandTinted: false, landLeft: ROLLING, landRight: ROLLING, tracks: 0.03, finish: "wood" },
  parts: () => [
    new StartHouse({ colour: "#ffc531", accent: "#e8483f", wall: "plaster" }),
    new ToyRoom(),
    new Bunting(["#e8483f", "#3f8fe0", "#ffc531", "#4fb768"]),
    new SignPoles([-1, 1]),
    new DistanceSigns("#3f8fe0"),
    new FlourSacks("#f6e3c0"),
  ],
};

const LEVEL: readonly LandPoint[] = [
  { x: 0, lift: 0.05, shade: 1 },
  { x: 60, lift: 0.05, shade: 0.9 },
  { x: 140, lift: -4, shade: 0.7 },
];

/** The inside of an arcade machine that nobody has switched off since 1984. */
const neon: Theme = {
  ...night,
  textures: { pictures: ["sky-space"] },
  light: { ...night.light, sky: "sky-space", skyGlow: [3.4, 1.6, 4], sunColour: "#ff9be8", sunPower: 1.5, above: "#6a3fd0", below: "#d03fa8", fill: 1.3, haze: "#1c0a38", hazeFrom: 65, donutLamp: 24, reflections: 1, mirror: ["#2a1450", "#ff3fc8", "#36e6ff"] },
  ground: { ...night.ground, roadTint: new Color("#6f62a8"), walkTint: "#4a3a80", curbTint: "#2c1e58", land: "asphalt", landTint: new Color("#33245e"), isLandTinted: false, landLeft: LEVEL, landRight: LEVEL, hasMarkings: true, tracks: 0.05, finish: "asphalt" },
  parts: () => [new StartHouse({ colour: "#3a2470", accent: "#36e6ff", wall: "plaster" }), new NeonCity(), new SignPoles([-1, 1]), new DistanceSigns("#7a1f9a"), new FlourSacks("#b9a4f0")],
};

/** Land that drops away under the clouds. */
const DROP: readonly LandPoint[] = [
  { x: 0, lift: 0.05, shade: 1 },
  { x: 1.4, lift: -0.6, shade: 1.02 },
  { x: 8, lift: -5, shade: 1 },
  { x: 30, lift: -14, shade: 1.02 },
  { x: 120, lift: -26, shade: 1 },
];

/** A waffle road, high above everything. */
const sky: Theme = {
  ...spring,
  textures: { surfaces: ["snow"], pictures: ["sky"] },
  light: { ...spring.light, haze: "#dfe9fb", hazeFrom: 90, above: "#eaf1ff", below: "#ffe6f4", mirror: ["#e2a95c", "#dfe9fb", "#ffd9ec"] },
  ground: { ...spring.ground, walk: "snow", walkTint: "#fff6fb", curbTint: "#ffe3f0", land: "snow", landTint: new Color("#f7f3ff"), isLandTinted: false, landLeft: DROP, landRight: DROP, hasMarkings: false, tracks: 0.05, finish: "snow" },
  parts: () => [new StartHouse({ colour: "#ffffff", accent: "#ff8fc0", wall: "plaster" }), new SkyRoad(), new SignPoles([-1, 1]), new DistanceSigns("#ff8fc0"), new FlourSacks("#ffffff")],
};

export const THEMES: Record<ThemeId, Theme> = { spring, winter, candy, harbour, desert, autumn, rain, night, lava, moon, beach, ice, fog, dream, toys, neon, sky };
