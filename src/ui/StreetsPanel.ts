import { Rivals } from "../game/Rivals";
import { TripRoute } from "../game/trip/TripRoute";
import { DailyStreet } from "../level/streets/DailyStreet";
import { STREETS } from "../level/streets";
import { thousands } from "../numbers";
import type { GameActions, GameView } from "./GameUi";
import { ICONS } from "./icons";
import { RoadTrip } from "../game/trip/RoadTrip";
import { crumbRow, donutRow, medalRow, Sheet } from "./Panel";

const ALL = [DailyStreet.ID, TripRoute.ID, ...STREETS.map(({ id }) => id)];

/** The list of streets, with today's street and the road trip on top. */
export class StreetsPanel extends Sheet {
  constructor(parent: HTMLElement, actions: GameActions) {
    super(
      parent,
      "streets",
      { depth: 58, drips: 26, seed: 63 },
      `<header><h2>Streets</h2><span class="total"></span></header>
       <ul class="body scroll">${ALL.map((id) => StreetsPanel.card(id)).join("")}</ul>
       <footer><button class="btn" data-leave>Back</button></footer>`,
    );
    this.onTap("[data-leave]", actions.roll);
    for (const id of ALL) {
      this.onTap(`#street-${id} .go`, () => actions.travel(id));
      this.onTap(`#street-${id} .list`, () => actions.openBoard(id));
    }
  }

  private static card(id: string): string {
    return `<li id="street-${id}">
      <button class="go"><i class="view"></i><span><h3></h3><p></p><span class="medal-slot"></span></span></button>
      <button class="round list" aria-label="Highscores">${ICONS.list}</button>
    </li>`;
  }

  refresh(view: GameView): void {
    view.refreshDay();
    const { profile, daily } = view;
    const all = STREETS.length * 3;
    this.write(".total", `${profile.atlas.medals} of ${all} medals\n${profile.crumbs.total} of ${all} crumbs`);
    this.showTrip(view);
    for (const plan of [daily.plan, ...STREETS]) {
      const card = `#street-${plan.id}`;
      const isDaily = plan.id === DailyStreet.ID;
      const isOpen = profile.atlas.isOpen(plan.id);
      const best = profile.scores.best(plan.id);
      const item = this.find(card);
      item.classList.toggle("locked", !isOpen);
      item.classList.toggle("here", plan.id === view.plan.id);
      this.find(`${card} .view`).className = `view ${plan.theme}`;
      this.write(`${card} h3`, isDaily ? "Daily Street" : plan.name);
      this.write(`${card} p`, isOpen ? this.describe(view, best, plan.length, plan.about, isDaily) : this.lockText(plan.id));
      const crumbs = isDaily ? "" : crumbRow(profile.crumbs.on(plan.id));
      this.find(`${card} .medal-slot`).innerHTML = isOpen ? medalRow(new Rivals(plan).beatenBy(best)) + crumbs : "";
      this.find<HTMLButtonElement>(`${card} .go`).disabled = !isOpen;
      this.find(`${card} .list`).hidden = !isOpen;
    }
  }

  private showTrip({ profile, plan }: GameView): void {
    const card = `#street-${TripRoute.ID}`;
    const isOpen = profile.atlas.isOpen(TripRoute.ID);
    const best = profile.scores.top(TripRoute.ID)[0];
    const { trip } = profile;
    const item = this.find(card);
    item.classList.toggle("locked", !isOpen);
    item.classList.toggle("here", plan.id === TripRoute.ID);
    this.find(`${card} .view`).className = "view trip";
    this.write(`${card} h3`, "Road Trip");
    const about = trip
      ? `You are at stop ${trip.stop.number}, with ${thousands(trip.score)} points`
      : `New streets every time, and a recipe after every cup${best ? `. Best ${thousands(best.score)}` : ""}`;
    this.write(`${card} p`, isOpen ? about : "Win any medal to open it");
    this.find(`${card} .medal-slot`).innerHTML = isOpen && trip ? donutRow(trip.donuts, RoadTrip.DONUTS) : "";
    this.find<HTMLButtonElement>(`${card} .go`).disabled = !isOpen;
    this.find(`${card} .list`).hidden = !isOpen;
  }

  private describe({ profile, daily }: GameView, best: number, length: number, about: string, isDaily: boolean): string {
    if (best) return `${about}. Best ${thousands(best)}`;
    if (isDaily && profile.isDailyBonusOpen(daily.day)) return `${about}. First run today: +60 coins`;
    return `${about}. ${thousands(length)} m`;
  }

  private lockText(id: string): string {
    const before = STREETS[STREETS.findIndex((plan) => plan.id === id) - 1]!;
    return `Win bronze on ${before.name} to open it: ${thousands(before.medals[0])} points`;
  }
}
