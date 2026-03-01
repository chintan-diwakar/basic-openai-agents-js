import { z } from 'zod';
import type { SemanticResponse } from '../../core/envelopes.js';
import { WhatsAppTextMessageSchema } from '../../core/envelopes.js';

export type WhatsAppRenderContext = {
  to: string;
};

export function renderWhatsApp(
  semantic: SemanticResponse,
  ctx: WhatsAppRenderContext,
): z.infer<typeof WhatsAppTextMessageSchema>[] {
  // Currently only one semantic kind is implemented.
  if (semantic.kind !== 'text_reply') throw new Error(`Unsupported semantic kind: ${(semantic as any).kind}`);

  return [
    WhatsAppTextMessageSchema.parse({
      messaging_product: 'whatsapp',
      to: ctx.to,
      type: 'text',
      text: { preview_url: false, body: semantic.text },
    }),
  ];
}
