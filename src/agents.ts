import { Agent } from '@openai/agents';
import type { Tool } from '@openai/agents';

export type Agents = {
  triage: Agent;
  planner: Agent;
  researcher: Agent;
  writer: Agent;
};

export function makeAgents(tools: Tool[]): Agents {
  const planner = new Agent({
    name: 'Planner',
    instructions:
      'You take a user request and produce a short step-by-step plan. Keep it brief and actionable.',
    tools,
  });

  const researcher = new Agent({
    name: 'Researcher',
    instructions:
      'You gather missing details and supporting info. If needed, call fetch_url to pull source text. Provide bullet notes only.',
    tools,
  });

  const writer = new Agent({
    name: 'Writer',
    instructions:
      'You write the final answer / deliverable. Use the plan and research notes. Be clear and concise.',
    tools,
  });

  // Handoff/orchestrator agent (this is the one you run).
  const triage = Agent.create({
    name: 'Triage',
    instructions:
      [
        'You are a coordinator.',
        '1) Ask Planner for a plan when the task is non-trivial.',
        '2) Ask Researcher for supporting notes if any facts/URLs are involved.',
        '3) Ask Writer to produce the final response for the user.',
        'You may directly call tools like save_interaction for important events.',
      ].join('\n'),
    handoffs: [planner, researcher, writer],
    tools,
  });

  return { triage, planner, researcher, writer };
}
