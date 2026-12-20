import { afterEach, describe, expect, it } from "vitest";
import { demoModeEnabled } from "@/lib/demo";

// NODE_ENV is typed as read-only, and these tests need to set it. They change
// single keys and put them back; they never replace process.env, because a
// replaced object would no longer be the one the code reads.
const env = process.env as Record<string, string | undefined>;
const original = { NODE_ENV: env.NODE_ENV, DEMO_MODE: env.DEMO_MODE };

function restore(key: keyof typeof original): void {
  if (original[key] === undefined) delete env[key];
  else env[key] = original[key];
}

afterEach(() => {
  restore("NODE_ENV");
  restore("DEMO_MODE");
});

describe("demo mode", () => {
  it("is on outside production", () => {
    env.NODE_ENV = "development";
    delete env.DEMO_MODE;
    expect(demoModeEnabled()).toBe(true);
    env.NODE_ENV = "test";
    expect(demoModeEnabled()).toBe(true);
  });

  it("is off in production unless DEMO_MODE=1", () => {
    env.NODE_ENV = "production";
    delete env.DEMO_MODE;
    expect(demoModeEnabled()).toBe(false);
    env.DEMO_MODE = "0";
    expect(demoModeEnabled()).toBe(false);
    env.DEMO_MODE = "true";
    expect(demoModeEnabled()).toBe(false);
    env.DEMO_MODE = "1";
    expect(demoModeEnabled()).toBe(true);
  });
});
