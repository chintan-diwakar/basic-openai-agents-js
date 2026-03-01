import crypto from 'node:crypto';

import {
  InboundEnvelopeSchema,
  type InboundEnvelope,
  SemanticResponseSchema,
  type SemanticResponse,
} from './envelopes.js';

import { AgentResponseSchema as LegacyAgentResponseSchema } from '../output.js';

/**
 * Convert the existing agent output (AgentResponseSchema) into the new semantic response.
 *
 * For now we only support a text reply. As you add more kinds (property_list, buttons, etc.),
 * map them here.
 */
export function toSemanticResponse(agentOutput: unknown): SemanticResponse {
  // We used to output AgentResponseSchema from Writer/Triage.
  const legacy = LegacyAgentResponseSchema.safeParse(agentOutput);
  if (legacy.success) {
    return SemanticResponseSchema.parse({
      kind: 'text_reply',
      text: legacy.data.text,
    });
  }

  // If it is already semantic, accept it.
  const semantic = SemanticResponseSchema.safeParse(agentOutput);
  if (semantic.success) return semantic.data;

  // Fallback.
  return SemanticResponseSchema.parse({ kind: 'text_reply', text: String(agentOutput ?? '') || 'OK' });
}

export type UniversalRunDeps = {
  runAgent: (input: { inbound: InboundEnvelope; contextText: string }) => Promise<{ finalOutput: unknown; lastAgent?: string }>;
  buildContextText: (inbound: InboundEnvelope) => string;
};

export type UniversalCoreResult = {
  inbound: InboundEnvelope;
  runId: string;
  lastAgent?: string | undefined;
  semantic: SemanticResponse;
};

/**
 * Universal core:
 * - validates inbound envelope
 * - runs agent workflow
 * - converts output to semantic response
 *
 * Channel rendering (whatsapp/voice/etc.) should happen outside this core.
 */
export async function runUniversalCore(
  deps: UniversalRunDeps,
  inboundRaw: unknown,
): Promise<UniversalCoreResult> {
  const inbound = InboundEnvelopeSchema.parse(inboundRaw);
  const runId = crypto.randomUUID();

  const contextText = deps.buildContextText(inbound);
  const agentRes = await deps.runAgent({ inbound, contextText });
  const semantic = toSemanticResponse(agentRes.finalOutput);

  return { inbound, runId, lastAgent: agentRes.lastAgent, semantic };
}
