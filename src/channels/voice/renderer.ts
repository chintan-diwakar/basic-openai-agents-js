import type { SemanticResponse } from '../../core/envelopes.js';

export type VoiceRenderContext = {
  voiceId?: string | undefined;
};

/**
 * Very basic voice rendering:
 * - Use speakText derived from the semantic response.
 * - For richer voice experiences, introduce SSML and turn-taking rules.
 */
export function renderVoice(semantic: SemanticResponse, ctx: VoiceRenderContext) {
  if (semantic.kind !== 'text_reply') throw new Error(`Unsupported semantic kind: ${(semantic as any).kind}`);

  return {
    speakText: semantic.text,
    voiceId: ctx.voiceId,
    bargeIn: true,
  };
}
