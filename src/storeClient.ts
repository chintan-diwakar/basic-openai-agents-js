import type { Interaction } from './context.js';

export type StoreClientConfig = {
  baseUrl: string; // e.g. http://localhost:3001
};

export async function putInteraction(
  cfg: StoreClientConfig,
  interaction: Omit<Interaction, 'id' | 'ts'> & { id?: string; ts?: string },
): Promise<Interaction> {
  const res = await fetch(`${cfg.baseUrl}/interactions`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(interaction),
  });
  if (!res.ok) throw new Error(`store POST /interactions failed: ${res.status} ${await res.text()}`);
  return (await res.json()) as Interaction;
}

export async function getRecentInteractions(
  cfg: StoreClientConfig,
  conversationId: string,
  limit = 20,
): Promise<Interaction[]> {
  const url = new URL(`${cfg.baseUrl}/interactions`);
  url.searchParams.set('conversationId', conversationId);
  url.searchParams.set('limit', String(limit));

  const res = await fetch(url, { method: 'GET' });
  if (!res.ok) throw new Error(`store GET /interactions failed: ${res.status} ${await res.text()}`);
  return (await res.json()) as Interaction[];
}
