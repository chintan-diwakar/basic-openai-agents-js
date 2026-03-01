import { z } from 'zod';

/**
 * Channel-agnostic response envelope.
 *
 * The transport layer (WhatsApp / voice / web) should use this structure
 * to render/send appropriately.
 */
export const AgentResponseSchema = z.object({
  /** Canonical fallback text. Always present. */
  text: z.string().min(1),

  /** Optional rendering hint. */
  format: z.enum(['plain', 'markdown']).optional(),

  /** Optional richer blocks (for channels that support it). */
  blocks: z
    .array(
      z.union([
        z.object({ type: z.literal('text'), text: z.string().min(1) }),
        z.object({ type: z.literal('json'), value: z.unknown() }),
        z.object({ type: z.literal('ssml'), ssml: z.string().min(1) }),
      ]),
    )
    .optional(),

  /**
   * Optional channel-specific payloads. Use when a strict structure is required
   * (e.g., WhatsApp template messages).
   */
  channelPayloads: z
    .object({
      whatsapp: z.unknown().optional(),
      voice: z.unknown().optional(),
      web: z.unknown().optional(),
    })
    .optional(),
});

export type AgentResponse = z.infer<typeof AgentResponseSchema>;
