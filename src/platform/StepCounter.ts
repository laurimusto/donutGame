/** Where the first minutes can go wrong. In the order in which a new player gets there. */
export type Step = "loaded" | "school" | "run-1" | "run-3";

/** What has been sent already, so that nobody counts twice. */
export interface StepMemory {
  isNew(topic: string): boolean;
  knows(topic: string): boolean;
}

export type SendStep = (step: Step) => void;

const topicOf = (step: Step): string => `count-${step}`;

/**
 * Counts how many new players reach each of the first steps. It sends the name of the
 * step and nothing else: no id, no device, no score. Without an address it does nothing.
 */
export class StepCounter {
  constructor(
    private readonly send: SendStep | null,
    private readonly memory: StepMemory,
  ) {}

  /** A new player sees the game for the first time. Only they are counted from here on. */
  welcome(): void {
    if (this.send && this.memory.isNew(topicOf("loaded"))) this.send("loaded");
  }

  reach(step: Exclude<Step, "loaded">): void {
    // Whoever played before the counting began would spoil the shares.
    if (this.send && this.memory.knows(topicOf("loaded")) && this.memory.isNew(topicOf(step))) this.send(step);
  }
}

/** @param address empty = nothing is counted */
export const stepSender = (address: string, post: (address: string, body: string) => void = (to, body) => void navigator.sendBeacon?.(to, body)): SendStep | null =>
  address ? (step) => post(address, step) : null;
