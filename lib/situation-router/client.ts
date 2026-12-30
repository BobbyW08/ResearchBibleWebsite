import Anthropic from "@anthropic-ai/sdk";

/**
 * Zero retention of the Situation Router's free text is achieved by model
 * choice, not a request option: the Anthropic Messages API has no
 * retention/training request parameter (verified against the current API
 * reference — none exists). Anthropic's default policy for a standard API
 * organization already (a) never trains on request content without express
 * permission and (b) does not retain conversation content at rest, except
 * for a short list of "Covered Models" (Claude Fable/Mythos families,
 * Claude Opus 5.6) that require 30-day retention unless the org has a
 * contractual Zero Data Retention arrangement. This model is deliberately
 * not one of those. If a formal, contractual ZDR guarantee is ever needed
 * beyond this default policy, that is an organization-level arrangement
 * requiring Bobby to contact Anthropic sales — not something this code
 * can configure.
 */
export const SITUATION_ROUTER_MODEL = "claude-sonnet-5-6";

let warnedMissingKey = false;

export function getAnthropicClient(): Anthropic | null {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    if (!warnedMissingKey) {
      console.warn("[situation-router] ANTHROPIC_API_KEY is unset; falling back to static responses.");
      warnedMissingKey = true;
    }
    return null;
  }
  return new Anthropic({ apiKey });
}
