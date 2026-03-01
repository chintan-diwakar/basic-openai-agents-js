import 'dotenv/config';

const API_BASE_URL = process.env.STORE_BASE_URL ?? 'http://localhost:3001';

async function main() {
  const conversationId = process.env.CONVERSATION_ID ?? 'demo';
  const channel = process.env.CHANNEL ?? 'web';
  const text = process.argv.slice(2).join(' ') || 'Write a short welcome message for my README.';

  const res = await fetch(`${API_BASE_URL}/chat`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      channel,
      conversationId,
      text,
    }),
  });

  if (!res.ok) {
    // eslint-disable-next-line no-console
    console.error(await res.text());
    process.exit(1);
  }

  const json = (await res.json()) as any;
  // eslint-disable-next-line no-console
  console.log(json.response?.text ?? json);
}

main().catch((err) => {
  // eslint-disable-next-line no-console
  console.error(err);
  process.exit(1);
});
