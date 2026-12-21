import { getAiProvider } from "./providers";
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

/**
 * Run one tool with the configured provider and check the shape of the result.
 * When a configured provider fails, the offline provider answers instead, so
 * the person still gets a draft.
 */
export async function run<T>(
  tool: ToolName,
  payload: Record<string, unknown>,
  isValid: (value: unknown) => value is T,
): Promise<ToolOutput<T>> {
  const configured = getAiProvider();
  try {
    const result = await configured.runTool(tool, payload);
    if (!isValid(result.data)) {
      throw new AiToolError(`${tool}: provider returned an unexpected shape`);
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
    const { demoProvider } = await import("./providers/demo");
    const result = await demoProvider.runTool(tool, payload);
    if (!isValid(result.data)) throw new AiToolError(`${tool}: fallback returned an unexpected shape`);
    return {
      data: result.data,
      provider: "demo",
      model: result.model,
      fallback: true,
      aiGenerated: true,
    };
  }
}
