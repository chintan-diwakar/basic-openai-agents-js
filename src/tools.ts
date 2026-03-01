import { tool } from '@openai/agents';
import { z } from 'zod';
import { putInteraction, type StoreClientConfig } from './storeClient.js';

export function makeTools(cfg: { store: StoreClientConfig }) {
  const get_time = tool({
    name: 'get_time',
    description: 'Get the current time in ISO format.',
    parameters: z.object({}),
    execute: async () => {
      return new Date().toISOString();
    },
  });

  const save_interaction = tool({
    name: 'save_interaction',
    description:
      'Persist a single interaction to the local store service (for audit / debugging). Use for important inputs/outputs.',
    parameters: z.object({
      conversationId: z.string(),
      agentName: z.string(),
      direction: z.enum(['in', 'out']),
      text: z.string(),
    }),
    execute: async (args) => {
      const saved = await putInteraction(cfg.store, {
        conversationId: args.conversationId,
        agentName: args.agentName,
        direction: args.direction,
        text: args.text,
      });
      return { ok: true, savedId: saved.id };
    },
  });

  const fetch_url = tool({
    name: 'fetch_url',
    description: 'Fetch a URL and return plain text (best-effort).',
    parameters: z.object({
      url: z.string().url(),
      maxChars: z.number().int().positive().max(20000).default(5000),
    }),
    execute: async ({ url, maxChars }) => {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`fetch_url failed: ${res.status}`);
      const text = await res.text();
      return text.slice(0, maxChars);
    },
  });

  return { get_time, save_interaction, fetch_url };
}
