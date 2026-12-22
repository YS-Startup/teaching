import { FEATURES, type FeatureToolName } from "../features";

/**
 * The offline provider's answers for the feature tools. Each feature composes
 * its own answer from the facts it is given, so the demo and the tests show
 * the same thing a model would be asked to write. Deterministic, with no
 * network. The wording is plain because it comes from templates; a real model
 * writes better prose over the same facts.
 */
function demoTools(): Record<FeatureToolName, (payload: Record<string, unknown>) => unknown> {
  const tools = {} as Record<FeatureToolName, (payload: Record<string, unknown>) => unknown>;
  for (const name of Object.keys(FEATURES) as FeatureToolName[]) {
    const demo = FEATURES[name].demo as (input: unknown) => unknown;
    tools[name] = (payload) => demo(payload);
  }
  return tools;
}

export const DEMO_FEATURE_TOOLS = demoTools();
