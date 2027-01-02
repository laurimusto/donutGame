import { describe, expect, it } from "vitest";
import { Lessons } from "../../src/game/Lessons";
import { type Step, StepCounter, stepSender } from "../../src/platform/StepCounter";

describe("the step counter", () => {
  it("sends every step once, also after the game was closed", () => {
    const sent: Step[] = [];
    const lessons = new Lessons();
    const counter = new StepCounter((step) => sent.push(step), lessons);
    counter.welcome();
    counter.reach("school");
    counter.reach("school");
    const later = new StepCounter((step) => sent.push(step), new Lessons(lessons.toJSON()));
    later.welcome();
    later.reach("school");
    later.reach("run-1");
    expect(sent).toEqual(["loaded", "school", "run-1"]);
  });

  it("leaves out players from before the counting began", () => {
    const sent: Step[] = [];
    new StepCounter((step) => sent.push(step), new Lessons(["school"])).reach("run-3");
    expect(sent).toEqual([]);
  });

  it("sends the name of the step and nothing else, and nothing at all without an address", () => {
    const posts: string[][] = [];
    stepSender("https://example.test/count/", (...post) => posts.push(post))!("run-1");
    expect(posts).toEqual([["https://example.test/count/", "run-1"]]);
    const lessons = new Lessons();
    new StepCounter(stepSender(""), lessons).welcome();
    expect(lessons.toJSON()).toEqual([]);
  });
});
