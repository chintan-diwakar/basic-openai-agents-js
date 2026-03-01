import {
  OutboundEnvelopeSchema,
  type OutboundEnvelope,
  OutboundPayloadSchema,
} from './envelopes.js';
import type { UniversalCoreResult } from './universal.js';
import { renderWhatsApp } from '../channels/whatsapp/renderer.js';
import { renderVoice } from '../channels/voice/renderer.js';

export type RouteContext = {
  whatsapp?: { to: string };
  voice?: { voiceId?: string };
};

export function routeAndRender(core: UniversalCoreResult, ctx: RouteContext): OutboundEnvelope {
  const channel = core.inbound.channel;

  let payload: unknown;
  if (channel === 'whatsapp') {
    const to = ctx.whatsapp?.to ?? (core.inbound.channelMeta?.wa_id as string | undefined);
    if (!to) throw new Error('Missing WhatsApp recipient: ctx.whatsapp.to or inbound.channelMeta.wa_id');
    payload = { kind: 'whatsapp', messages: renderWhatsApp(core.semantic, { to }) };
  } else if (channel === 'voice') {
    payload = { kind: 'voice', ...renderVoice(core.semantic, { voiceId: ctx.voice?.voiceId }) };
  } else {
    // Fallback: treat as voice-like (speakText) but keep channel name.
    payload = { kind: 'voice', speakText: core.semantic.kind === 'text_reply' ? core.semantic.text : 'OK' };
  }

  const envelope: OutboundEnvelope = {
    conversationId: core.inbound.conversationId,
    channel,
    meta: {
      runId: core.runId,
      replyToMessageId: core.inbound.messageId,
      lastAgent: core.lastAgent,
      semanticKind: core.semantic.kind,
      tags: core.semantic.tags,
    },
    payload: OutboundPayloadSchema.parse(payload),
  };

  return OutboundEnvelopeSchema.parse(envelope);
}
