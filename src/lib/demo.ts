/**
 * Demo mode loads the fictional Maple Grove school and shows its sign-in
 * buttons. It is on in development and tests, and off in production unless
 * DEMO_MODE=1 is set, so a published container does not ship accounts with a
 * known password by default.
 */
export function demoModeEnabled(): boolean {
  return process.env.DEMO_MODE === "1" || process.env.NODE_ENV !== "production";
}
