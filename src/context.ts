export type Interaction = {
  id: string;
  ts: string;
  conversationId: string;
  agentName: string;
  direction: 'in' | 'out';
  text: string;
};

export type ContextBuilderInput = {
  conversationId: string;
  userInput: string;
  recentInteractions?: Interaction[];
};

/**
 * Very small, explicit context builder.
 * In a real app you might summarize older turns, add user profile, etc.
 */
export function buildContext(input: ContextBuilderInput): string {
  const recent = input.recentInteractions ?? [];
  const transcript = recent
    .slice(-12)
    .map((i) => `${i.ts} [${i.agentName}] (${i.direction}): ${i.text}`)
    .join('\n');

  return [
    `conversationId: ${input.conversationId}`,
    transcript ? `recent transcript:\n${transcript}` : 'recent transcript: (none)',
    `user: ${input.userInput}`,
  ].join('\n\n');
}
