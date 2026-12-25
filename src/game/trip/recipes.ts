import type { RoadTrip } from "./RoadTrip";
import { Recipe, type Bowl } from "./Recipe";

export class PoppingCandy extends Recipe {
  constructor() {
    super("candy", "Popping candy", "Everything you knock over pushes you on.", "candy");
  }

  override mixInto({ rules }: Bowl): void {
    rules.addKick("smash", 1.5);
  }
}

export class Daredevil extends Recipe {
  constructor() {
    super("daredevil", "Hot chilli", "Pass or jump over cars closely, and you get faster.", "chilli");
  }

  override mixInto({ rules }: Bowl): void {
    rules.addKick("close", 3);
    rules.addKick("over", 5);
  }
}

export class GoldRush extends Recipe {
  constructor() {
    super("goldrush", "Gold rush", "Every coin makes you a bit faster.", "goldrush");
  }

  override mixInto({ rules }: Bowl): void {
    rules.addKick("coin", 0.32);
  }
}

export class StickyToffee extends Recipe {
  constructor() {
    super("toffee", "Sticky toffee", "Coins jump to you from 2 metres further away.", "magnet");
  }

  override mixInto({ spec }: Bowl): void {
    spec.coinReach += 2;
  }
}

export class GoldenCoins extends Recipe {
  constructor() {
    super("goldcoins", "Rich filling", "Every coin gives 20 points more.", "coins");
  }

  override mixInto({ rules }: Bowl): void {
    rules.coinWorth += 2;
  }
}

export class DoubleShot extends Recipe {
  constructor() {
    super("doubleshot", "Double shot", "Power-ups work 60% longer.", "clock");
  }

  override mixInto({ rules }: Bowl): void {
    rules.powerTime += 0.6;
  }
}

export class EspressoToGo extends Recipe {
  constructor() {
    super("espresso", "Espresso to go", "Every street starts with an espresso.", "espresso", 1);
  }

  override mixInto({ rules }: Bowl): void {
    rules.headStart.push("espresso");
  }
}

export class LunchBox extends Recipe {
  constructor() {
    super("lunchbox", "Glass lunch box", "Every street starts with a shield.", "shield", 1);
  }

  override mixInto({ rules }: Bowl): void {
    rules.headStart.push("shield");
  }
}

/** Two of them make the donut big enough to flatten cars. */
export class ExtraYeast extends Recipe {
  constructor() {
    super("yeast", "Extra yeast", "20% bigger. Take it twice and you flatten cars.", "giant");
  }

  override mixInto({ spec }: Bowl): void {
    spec.ringRadius *= 1.2;
    spec.tubeRadius *= 1.2;
  }
}

export class ButterBath extends Recipe {
  constructor() {
    super("butter", "Butter bath", "Rolls 20% easier.", "glaze");
  }

  override mixInto({ spec }: Bowl): void {
    spec.rollingResistance *= 0.8;
  }
}

export class SugarHigh extends Recipe {
  constructor() {
    super("sugarhigh", "Sugar high", "Pink icing pushes 50% harder.", "icing", 2);
  }

  override mixInto({ rules }: Bowl): void {
    rules.icingPush += 1.75;
  }
}

export class HotCaramel extends Recipe {
  constructor() {
    super("caramel", "Hot caramel", "Caramel pushes 50% harder, also at the start.", "runway", 2);
  }

  override mixInto({ spec, rules }: Bowl): void {
    rules.padPush += 9;
    spec.runway += 2;
  }
}

export class SpringDough extends Recipe {
  constructor() {
    super("spring", "Spring dough", "Jump higher.", "jelly");
  }

  override mixInto({ spec }: Bowl): void {
    spec.hopSpeed = Math.max(4.6, spec.hopSpeed) + 1.1;
  }
}

export class ThickCrust extends Recipe {
  constructor() {
    super("crust", "Thick crust", "One more crash on every street costs nothing.", "crust");
  }

  override mixInto({ spec }: Bowl): void {
    spec.crustSaves++;
    spec.crustKeeps = Math.max(0.8, spec.crustKeeps);
  }
}

export class ComboCream extends Recipe {
  constructor() {
    super("cream", "Combo cream", "You have 1 second more to keep a combo.", "combo");
  }

  override mixInto({ rules }: Bowl): void {
    rules.comboTime++;
  }
}

export class SodaCrate extends Recipe {
  constructor() {
    super("soda", "Soda crate", "One more soda on every street.", "fizz");
  }

  override mixInto({ spec }: Bowl): void {
    spec.fizzCharges++;
    spec.fizzThrust = Math.max(9, spec.fizzThrust);
  }
}

export class SmoothIcing extends Recipe {
  constructor() {
    super("smooth", "Smooth icing", "30% less wind. Good for a fast donut.", "wind", 2);
  }

  override mixInto({ spec }: Bowl): void {
    spec.dragCoefficient *= 0.7;
  }
}

export class ChewyDough extends Recipe {
  constructor() {
    super("chewy", "Chewy dough", "Turns quicker and holds better on ice.", "studs", 2);
  }

  override mixInto({ spec }: Bowl): void {
    spec.steering += 1.5;
    spec.grip *= 1.1;
    spec.hold = Math.min(1, spec.hold + 0.3);
  }
}

export class LongBand extends Recipe {
  constructor() {
    super("longband", "Second band", "The slingshot shoots 10% faster.", "band");
  }

  override mixInto({ spec }: Bowl): void {
    spec.bandStiffness *= 1.21; // energy grows with the square of speed
  }
}

export class MarshmallowFeet extends Recipe {
  constructor() {
    super("feet", "Soft landing", "A long flight makes you faster when you land.", "bounce");
  }

  override mixInto({ rules }: Bowl): void {
    rules.addKick("air", 3);
  }
}

export class SpareDonut extends Recipe {
  constructor() {
    super("spare", "Spare donut", "One more donut in your box.", "box", 9);
  }

  override unpack(trip: RoadTrip): void {
    trip.addDonut();
  }
}

/** Every recipe in the game. */
export const RECIPES: readonly Recipe[] = [
  new PoppingCandy(),
  new Daredevil(),
  new GoldRush(),
  new StickyToffee(),
  new GoldenCoins(),
  new DoubleShot(),
  new EspressoToGo(),
  new LunchBox(),
  new ExtraYeast(),
  new ButterBath(),
  new SugarHigh(),
  new HotCaramel(),
  new SpringDough(),
  new ThickCrust(),
  new ComboCream(),
  new SodaCrate(),
  new SmoothIcing(),
  new ChewyDough(),
  new LongBand(),
  new MarshmallowFeet(),
  new SpareDonut(),
];
