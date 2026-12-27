import { ChallengeBook } from "../game/challenges";
import { SchoolOuting } from "../game/outings/SchoolOuting";
import { StreetAtlas } from "../game/StreetAtlas";
import { Rivals } from "../game/Rivals";
import { TripRoute } from "../game/trip/TripRoute";
import { DailyStreet } from "../level/streets/DailyStreet";
import type { LevelPlan } from "../level/LevelPlan";
import { SECRET_STREET, STREETS } from "../level/streets";
import { EndlessStreet } from "../level/streets/EndlessStreet";
import { donutSchool } from "../level/streets/donutSchool";
import { traitsOf } from "../level/traits";
import { thousands } from "../numbers";
import type { GameActions, GameView } from "./GameUi";
import { ICONS, TRAIT_ICONS } from "./icons";
import { RoadTrip } from "../game/trip/RoadTrip";
import { crumbRow, donutRow, medalRow, Sheet } from "./Panel";

const ALL = [EndlessStreet.ID, SchoolOuting.ID, DailyStreet.ID, TripRoute.ID, ...STREETS.map(({ id }) => id)];

/** The list of streets: what is good and bad about each one, and what there is to win. The school, today's street and the road trip stand on top. */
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
      <ul class="traits" aria-label="Good and bad here"></ul>
      <ul class="challenges" aria-label="Challenges"></ul>
    </li>`;
  }

  /** Opens at the street where the player is. */
  override open(): void {
    super.open();
    const here = this.root.querySelector<HTMLElement>(".here");
    const list = this.find(".body");
    list.scrollTop = here ? here.offsetTop - list.offsetTop - 34 : 0;
  }

  refresh(view: GameView): void {
    view.refreshDay();
    const { profile, daily } = view;
    const all = STREETS.length * 3;
    this.write(".total", `${profile.atlas.medals} of ${all} medals\n${profile.challenges.count} of ${all} challenges`);
    this.showEndless(view);
    this.showTrip(view);
    this.showSchool(view);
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
      this.write(`${card} p`, isOpen ? this.describe(view, plan, best) : this.lockText(plan.id));
      const crumbs = isDaily ? "" : crumbRow(profile.crumbs.on(plan.id));
      this.find(`${card} .medal-slot`).innerHTML = isOpen ? medalRow(new Rivals(plan).beatenBy(best)) + crumbs : "";
      this.find<HTMLButtonElement>(`${card} .go`).disabled = !isOpen;
      this.find(`${card} .list`).hidden = !isOpen;
      const isSecret = plan.id === SECRET_STREET && !isOpen;
      if (isSecret) this.write(`${card} h3`, "? ? ?");
      this.find(`${card} .traits`).innerHTML = isSecret ? "" : StreetsPanel.traits(plan);
      this.find(`${card} .challenges`).innerHTML = isSecret ? "" : StreetsPanel.challenges(view, plan);
    }
  }

  private static traits(plan: LevelPlan): string {
    return traitsOf(plan)
      .map(({ id, text, isGood }) => `<li class="${isGood ? "good" : "bad"}">${TRAIT_ICONS[id]}<span>${text}</span></li>`)
      .join("");
  }

  private static challenges({ profile }: GameView, { id }: LevelPlan): string {
    return ChallengeBook.of(id)
      .map((challenge) => `<li class="${profile.challenges.isMet(id, challenge) ? "met" : ""}"><i></i>${challenge.text}</li>`)
      .join("");
  }

  private showSchool({ profile, plan }: GameView): void {
    const card = `#street-${SchoolOuting.ID}`;
    this.find(card).classList.toggle("here", plan.id === SchoolOuting.ID);
    this.find(`${card} .view`).className = "view spring";
    this.write(`${card} h3`, donutSchool.name);
    this.write(`${card} p`, profile.lessons.knows(SchoolOuting.ID) ? "Passed. Nobody checks if you come back" : donutSchool.about);
    this.find(`${card} .list`).hidden = true;
  }

  private showEndless({ profile, plan }: GameView): void {
    const card = `#street-${EndlessStreet.ID}`;
    const best = profile.scores.top(EndlessStreet.ID)[0];
    this.find(card).classList.toggle("here", plan.id === EndlessStreet.ID);
    this.find(`${card} .view`).className = "view endless";
    this.write(`${card} h3`, "Endless Run");
    this.write(`${card} p`, `New worlds every time. Roll until you drop${best ? `\nBest ${thousands(best.score)}, ${thousands(profile.scores.furthest(EndlessStreet.ID))} m` : ""}`);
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

  private describe({ profile, daily }: GameView, { id, about, length }: LevelPlan, best: number): string {
    const time = profile.times.of(id)?.seconds;
    if (best) return `${about}\nBest ${thousands(best)}${time ? `, ${time.toFixed(1)} s to the coffee` : ""}`;
    if (id === DailyStreet.ID && profile.isDailyBonusOpen(daily.day)) return `${about}. First run today: +60 coins`;
    return `${about}. ${thousands(length)} m`;
  }

  private lockText(id: string): string {
    if (id === SECRET_STREET) return `Something hums in the dark. ${StreetAtlas.KEY} golden crumbs might light the way`;
    const before = STREETS[STREETS.findIndex((plan) => plan.id === id) - 1]!;
    return `Win bronze on ${before.name} to open it: ${thousands(before.medals[0])} points`;
  }
}
