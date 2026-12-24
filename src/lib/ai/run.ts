import { getAiProvider } from "./providers";
import type { AiProvider, ToolRunResult } from "./providers/types";
import type { ToolName } from "./tools";

export interface ToolOutput<T> {
  data: T;
  provider: "demo" | "claude";
  model: string;
  /** True when the configured provider failed and the offline provider stepped in. */
  fallback: boolean;
  aiGenerated: true;
}

export class AiToolError extends Error {}

type Call = (provider: AiProvider) => Promise<ToolRunResult>;

/**
 * Run one call with the configured provider and check the shape of the
 * result. When a configured provider fails, the offline provider answers
 * instead, so the person still gets a draft.
 */
async function attempt<T>(label: string, call: Call, fallback: Call, isValid: (value: unknown) => value is T): Promise<ToolOutput<T>> {
  const configured = getAiProvider();
  try {
    const result = await call(configured);
    if (!isValid(result.data)) {
      throw new AiToolError(`${label}: provider returned an unexpected shape`);
    }
    return {
      data: result.data,
      provider: configured.name,
      model: result.model,
      fallback: false,
      aiGenerated: true,
    };
  } catch (error) {
    if (configured.name === "demo") throw error;
    // A configured provider failed. Fall back so the teacher still gets a draft.
    const result = await fallback(await import("./providers/demo").then((module) => module.demoProvider));
    if (!isValid(result.data)) throw new AiToolError(`${label}: fallback returned an unexpected shape`);
    return {
      data: result.data,
      provider: "demo",
      model: result.model,
      fallback: true,
      aiGenerated: true,
    };
  }
}

/** Run one tool with the configured provider, falling back to the offline provider. */
export function run<T>(
  tool: ToolName,
  payload: Record<string, unknown>,
  isValid: (value: unknown) => value is T,
): Promise<ToolOutput<T>> {
  return attempt(
    tool,
    (provider) => provider.runTool(tool, payload),
    (provider) => provider.runTool(tool, payload),
    isValid,
  );
}
