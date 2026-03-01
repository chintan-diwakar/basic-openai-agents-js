import 'dotenv/config';
import { run } from '@openai/agents';
import { buildContext } from './context.js';
import { makeAgents } from './agents.js';
import { makeTools } from './tools.js';
import { getRecentInteractions, putInteraction } from './storeClient.js';

const STORE_BASE_URL = process.env.STORE_BASE_URL ?? 'http://localhost:3001';

async function main() {
  const conversationId = process.env.CONVERSATION_ID ?? 'demo';
  const userInput = process.argv.slice(2).join(' ') || 'Write a short welcome message for my README.';

  // Save inbound
  await putInteraction(
    { baseUrl: STORE_BASE_URL },
    { conversationId, agentName: 'User', direction: 'in', text: userInput },
  );

  const recent = await getRecentInteractions({ baseUrl: STORE_BASE_URL }, conversationId, 20);
  const context = buildContext({ conversationId, userInput, recentInteractions: recent });

  const tools = makeTools({ store: { baseUrl: STORE_BASE_URL } });
  const agents = makeAgents([tools.get_time, tools.fetch_url, tools.save_interaction]);

  const result = await run(agents.triage, context);

  // Save outbound
  await putInteraction(
    { baseUrl: STORE_BASE_URL },
    { conversationId, agentName: result.lastAgent?.name ?? 'UnknownAgent', direction: 'out', text: String(result.finalOutput) },
  );

  // eslint-disable-next-line no-console
  console.log(result.finalOutput);
}

main().catch((err) => {
  // eslint-disable-next-line no-console
  console.error(err);
  process.exit(1);
});
