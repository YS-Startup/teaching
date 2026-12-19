import { afterEach, describe, expect, it } from "vitest";
import { demoModeEnabled } from "@/lib/demo";

const original = { ...process.env };
// NODE_ENV is typed as read-only, and tests need to set it.
const env = process.env as Record<string, string | undefined>;

afterEach(() => {
  process.env = { ...original };
  env.NODE_ENV = original.NODE_ENV;
  env.DEMO_MODE = original.DEMO_MODE;
});

describe("demo mode", () => {
  it("is on outside production", () => {
    env.NODE_ENV = "development";
    delete process.env.DEMO_MODE;
    expect(demoModeEnabled()).toBe(true);
    env.NODE_ENV = "test";
    expect(demoModeEnabled()).toBe(true);
  });

  it("is off in production unless DEMO_MODE=1", () => {
    env.NODE_ENV = "production";
    delete process.env.DEMO_MODE;
    expect(demoModeEnabled()).toBe(false);
    env.DEMO_MODE = "0";
    expect(demoModeEnabled()).toBe(false);
    env.DEMO_MODE = "true";
    expect(demoModeEnabled()).toBe(false);
    env.DEMO_MODE = "1";
    expect(demoModeEnabled()).toBe(true);
  });
});
