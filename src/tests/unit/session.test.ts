import { describe, expect, it } from "vitest";
import { effectiveLimitMinutes, elapsedSeconds, formatDuration, minutesLeft, sessionState } from "@/lib/ai/session";

const start = 1_700_000_000_000;
const minutes = (n: number) => start + n * 60_000;

describe("effective limit", () => {
  it("adds the minutes a teacher has granted to the space's limit", () => {
    expect(effectiveLimitMinutes(20, 10)).toBe(30);
    expect(effectiveLimitMinutes(20, 0)).toBe(20);
    expect(effectiveLimitMinutes(15, 5)).toBe(20);
  });

  it("never goes below zero", () => {
    expect(effectiveLimitMinutes(0, 5)).toBe(5);
    expect(effectiveLimitMinutes(-5, -5)).toBe(0);
  });
});

describe("session time limit", () => {
  it("is ok for most of the session", () => {
    expect(sessionState({ startedAt: start, now: minutes(5), limitMinutes: 20 })).toBe("ok");
    expect(sessionState({ startedAt: start, now: minutes(15.9), limitMinutes: 20 })).toBe("ok");
  });

  it("nudges from 80% of the limit", () => {
    expect(sessionState({ startedAt: start, now: minutes(16), limitMinutes: 20 })).toBe("nudge");
    expect(sessionState({ startedAt: start, now: minutes(19.9), limitMinutes: 20 })).toBe("nudge");
  });

  it("stops at the limit", () => {
    expect(sessionState({ startedAt: start, now: minutes(20), limitMinutes: 20 })).toBe("limit");
    expect(sessionState({ startedAt: start, now: minutes(60), limitMinutes: 20 })).toBe("limit");
  });

  it("has no limit when the limit is zero", () => {
    expect(sessionState({ startedAt: start, now: minutes(600), limitMinutes: 0 })).toBe("ok");
  });

  it("reports the minutes left, rounded up, never below one", () => {
    expect(minutesLeft({ startedAt: start, now: minutes(5), limitMinutes: 20 })).toBe(15);
    expect(minutesLeft({ startedAt: start, now: minutes(17), limitMinutes: 20 })).toBe(3);
    expect(minutesLeft({ startedAt: start, now: minutes(19.5), limitMinutes: 20 })).toBe(1);
    expect(minutesLeft({ startedAt: start, now: minutes(30), limitMinutes: 20 })).toBe(1);
  });

  it("never reports negative elapsed time", () => {
    expect(elapsedSeconds(start, minutes(2))).toBe(120);
    expect(elapsedSeconds(start, start - 5_000)).toBe(0);
  });

  it("formats durations for display", () => {
    expect(formatDuration(45)).toBe("45s");
    expect(formatDuration(600)).toBe("10 min");
    expect(formatDuration(3_900)).toBe("1 h 5 min");
  });
});
