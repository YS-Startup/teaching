import { claudeProvider, ClaudeRefusalError } from "./claude";
import { demoProvider } from "./demo";
import type { AiProvider } from "./types";

export { claudeProvider, ClaudeRefusalError, demoProvider };
export type { AiProvider } from "./types";

export function isClaudeConfigured(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);
}

let warned = false;

/**
 * The active provider. `AI_PROVIDER=demo` forces the offline provider,
 * `claude` requires credentials, and `auto` (the default) uses Claude when
 * credentials exist and the offline provider otherwise.
 */
export function getAiProvider(): AiProvider {
  const setting = (process.env.AI_PROVIDER ?? "auto").toLowerCase();
  if (setting === "demo") return demoProvider;
  if (isClaudeConfigured()) return claudeProvider;
  if (setting === "claude" && !warned) {
    warned = true;
    console.warn(
      "[ai] AI_PROVIDER=claude but no credentials were found; using the offline demo provider.",
    );
  }
  return demoProvider;
}
