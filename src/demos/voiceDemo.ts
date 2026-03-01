import 'dotenv/config';

import crypto from 'node:crypto';

const API_BASE_URL = process.env.STORE_BASE_URL ?? 'http://localhost:3001';

async function main() {
  const conversationId = process.env.CONVERSATION_ID ?? 'demo-voice';
  const text = process.argv.slice(2).join(' ') || 'Hello on a voice call';

  const inbound = {
    messageId: crypto.randomUUID(),
    conversationId,
    channel: 'voice',
    timestamp: new Date().toISOString(),
    content: { type: 'text', text },
    channelMeta: { voiceId: process.env.VOICE_ID ?? 'default' },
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

main().catch((err) => {
  // eslint-disable-next-line no-console
  console.error(err);
  process.exit(1);
});
