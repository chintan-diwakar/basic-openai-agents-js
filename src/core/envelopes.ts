import { z } from 'zod';

// --- Inbound

export const InboundContentSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('text'), text: z.string().min(1) }),
  z.object({ type: z.literal('audio'), audioUrl: z.string().url().optional() }),
  z.object({ type: z.literal('dtmf'), digits: z.string().min(1) }),
  z.object({ type: z.literal('image'), imageUrl: z.string().url().optional(), caption: z.string().optional() }),
]);

export const InboundEnvelopeSchema = z.object({
  messageId: z.string().min(1),
  conversationId: z.string().min(1),
  channel: z.string().min(1), // 'whatsapp' | 'voice' | ...
  userId: z.string().optional(),
  timestamp: z.string().optional(),
  content: InboundContentSchema,
  channelMeta: z.record(z.string(), z.unknown()).optional(),
});

export type InboundEnvelope = z.infer<typeof InboundEnvelopeSchema>;

// --- Universal semantic response (what agents should produce)

export const SemanticResponseSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('text_reply'),
    text: z.string().min(1),
    // optional short log-safe rationale
    decisionSummary: z.string().optional(),
    tags: z.array(z.string()).optional(),
  }),
]);

export type SemanticResponse = z.infer<typeof SemanticResponseSchema>;

// --- Outbound

export const WhatsAppTextMessageSchema = z.object({
  messaging_product: z.literal('whatsapp'),
  to: z.string().min(1),
  type: z.literal('text'),
  text: z.object({
    preview_url: z.boolean().optional(),
    body: z.string().min(1),
  }),
});

export const VoicePayloadSchema = z.object({
  speakText: z.string().min(1),
  ssml: z.string().min(1).optional(),
  voiceId: z.string().optional(),
  bargeIn: z.boolean().optional(),
});

export const OutboundPayloadSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('whatsapp'),
    messages: z.array(WhatsAppTextMessageSchema).min(1),
  }),
  z.object({
    kind: z.literal('voice'),
    ...VoicePayloadSchema.shape,
  }),
]);

export type OutboundPayload = z.infer<typeof OutboundPayloadSchema>;

export const OutboundEnvelopeSchema = z.object({
  conversationId: z.string().min(1),
  channel: z.string().min(1),
  meta: z.object({
    runId: z.string().min(1),
    replyToMessageId: z.string().optional(),
    lastAgent: z.string().optional(),
    semanticKind: z.string().min(1),
    tags: z.array(z.string()).optional(),
  }),
  payload: OutboundPayloadSchema,
});

export type OutboundEnvelope = z.infer<typeof OutboundEnvelopeSchema>;
