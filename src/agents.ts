import { Agent } from '@openai/agents';
import { AgentResponseSchema, type AgentResponse } from './output.js';
import type { Tool } from '@openai/agents';

export type Agents = {
  triage: Agent<any, any>;
  planner: Agent<any, any>;
  researcher: Agent<any, any>;
  writer: Agent<any, any>;
};

export type AgentModels = {
  triage: string;
  planner: string;
  researcher: string;
  writer: string;
};

export type AgentToolMap = {
  triage: Tool[];
  planner: Tool[];
  researcher: Tool[];
  writer: Tool[];
};

export function makeAgents(cfg: { models: AgentModels; tools: AgentToolMap }): Agents {
  const planner = new Agent({
    name: 'Planner',
    model: cfg.models.planner,
    instructions:
      'You take a user request and produce a short step-by-step plan. Keep it brief and actionable.',
    tools: cfg.tools.planner,
  });

  const researcher = new Agent({
    name: 'Researcher',
    model: cfg.models.researcher,
    instructions:
      'You gather missing details and supporting info. If needed, call fetch_url to pull source text. Provide bullet notes only.',
    tools: cfg.tools.researcher,
  });

  const writer = new Agent({
    name: 'Writer',
    model: cfg.models.writer,
    outputType: AgentResponseSchema,
    instructions: [
      'You write the final user-facing response.',
      'Return output that STRICTLY matches the required JSON schema.',
      'Requirements:',
      '- Always include: text',
      '- Optionally include: format, blocks, channelPayloads',
      '- If the user channel requires a strict template payload, put it under channelPayloads.whatsapp (or voice/web).',
      '- Keep text concise and helpful.',
    ].join('\n'),
    tools: cfg.tools.writer,
  });

  // Handoff/orchestrator agent (this is the entry agent you run).
  const triage = Agent.create({
    name: 'Triage',
    model: cfg.models.triage,
    outputType: AgentResponseSchema,
    instructions: [
      'You are a coordinator.',
      'Decide which agent(s) should be involved.',
      'Typical flow:',
      '1) Ask Planner for a plan when the task is non-trivial.',
      '2) Ask Researcher for supporting notes if any facts/URLs are involved.',
      '3) Ask Writer to produce the final response as structured JSON matching the schema.',
      'Do NOT output free-form text; final output must match the JSON schema.',
    ].join('\n'),
    // Cast to keep the demo simple; output types differ between helper agents and the Writer.
    handoffs: [planner as any, researcher as any, writer as any],
    tools: cfg.tools.triage,
  });

  return { triage, planner, researcher, writer };
}

export type { AgentResponse };
