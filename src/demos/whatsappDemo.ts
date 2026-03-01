import 'dotenv/config';

const API_BASE_URL = process.env.STORE_BASE_URL ?? 'http://localhost:3001';

async function main() {
  const conversationId = process.env.CONVERSATION_ID ?? 'demo';
  const wa_id = process.env.WA_ID ?? '919999999999';
  const text = process.argv.slice(2).join(' ') || 'Hello on WhatsApp';

  const inbound = {
    messageId: crypto.randomUUID(),
    conversationId,
    channel: 'whatsapp',
    timestamp: new Date().toISOString(),
    content: { type: 'text', text },
    channelMeta: { wa_id },
  };

  const res = await fetch(`${API_BASE_URL}/universal/chat`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(inbound),
  });

  if (!res.ok) {
    // eslint-disable-next-line no-console
    console.error(await res.text());
    process.exit(1);
  }

  const json = (await res.json()) as any;
  // eslint-disable-next-line no-console
  console.log(JSON.stringify(json.outbound, null, 2));
}

import crypto from 'node:crypto';

main().catch((err) => {
  // eslint-disable-next-line no-console
  console.error(err);
  process.exit(1);
});
