import 'dotenv/config';

import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

import { Runner } from '@openai/agents';

import type { Interaction } from './context.js';
import { buildContext } from './context.js';
import { getRecentInteractions, putInteraction } from './storeClient.js';
import { makeAgents } from './agents.js';
import { createToolSet, toolsForRole } from './toolsFactory.js';
import type { RunEvent } from './runEvents.js';
import { AgentResponseSchema } from './output.js';

const app = express();
app.use(express.json({ limit: '1mb' }));

const PORT = Number(process.env.PORT ?? 3001);
const DATA_DIR = process.env.DATA_DIR ?? path.join(process.cwd(), 'data');
const INTERACTIONS_PATH = path.join(DATA_DIR, 'interactions.jsonl');
const RUN_EVENTS_PATH = path.join(DATA_DIR, 'run_events.jsonl');

function ensureDataDir() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(INTERACTIONS_PATH)) fs.writeFileSync(INTERACTIONS_PATH, '', 'utf8');
  if (!fs.existsSync(RUN_EVENTS_PATH)) fs.writeFileSync(RUN_EVENTS_PATH, '', 'utf8');
}

function parseJsonl<T>(p: string): T[] {
  ensureDataDir();
  const raw = fs.readFileSync(p, 'utf8');
  if (!raw.trim()) return [];
  return raw
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line) as T);
}

function appendJsonl(p: string, obj: unknown) {
  ensureDataDir();
  fs.appendFileSync(p, `${JSON.stringify(obj)}\n`, 'utf8');
}

app.get('/healthz', (_req, res) => res.json({ ok: true }));

// --- interaction store (simple jsonl "db")
app.post('/interactions', (req, res) => {
  const body = req.body as Partial<Interaction>;
  if (!body.conversationId || !body.agentName || !body.direction || !body.text) {
    return res.status(400).json({
      ok: false,
      error: 'conversationId, agentName, direction, text are required',
    });
  }

  const interaction: Interaction = {
    id: body.id ?? crypto.randomUUID(),
    ts: body.ts ?? new Date().toISOString(),
    conversationId: body.conversationId,
    agentName: body.agentName,
    direction: body.direction as 'in' | 'out',
    text: body.text,
  };

  appendJsonl(INTERACTIONS_PATH, interaction);
  return res.json(interaction);
});

app.get('/interactions', (req, res) => {
  const conversationId = String(req.query.conversationId ?? '');
  const limit = Math.min(Number(req.query.limit ?? 50), 200);

  const all = parseJsonl<Interaction>(INTERACTIONS_PATH);
  const filtered = conversationId ? all.filter((x) => x.conversationId === conversationId) : all;
  res.json(filtered.slice(-limit));
});

// --- run event logging (agent-to-agent / tool lifecycle)
app.post('/run-events', (req, res) => {
  const body = req.body as Partial<RunEvent>;
  if (!body.runId || !body.conversationId || !body.type) {
    return res.status(400).json({ ok: false, error: 'runId, conversationId, type are required' });
  }

  const evt: RunEvent = {
    id: body.id ?? crypto.randomUUID(),
    ts: body.ts ?? new Date().toISOString(),
    runId: body.runId,
    conversationId: body.conversationId,
    type: body.type,
    agent: body.agent,
    fromAgent: body.fromAgent,
    toAgent: body.toAgent,
    toolName: body.toolName,
    payload: body.payload,
  };

  appendJsonl(RUN_EVENTS_PATH, evt);
  return res.json(evt);
});

app.get('/run-events', (req, res) => {
  const conversationId = String(req.query.conversationId ?? '');
  const runId = String(req.query.runId ?? '');
  const limit = Math.min(Number(req.query.limit ?? 200), 500);

  const all = parseJsonl<RunEvent>(RUN_EVENTS_PATH);
  const filtered = all.filter((e) => {
    if (conversationId && e.conversationId !== conversationId) return false;
    if (runId && e.runId !== runId) return false;
    return true;
  });

  res.json(filtered.slice(-limit));
});

// --- chat/orchestration endpoint

type InboundEnvelope = {
  channel: string; // whatsapp | voice | web | ...
  conversationId: string;
  userId?: string;
  text: string;
  channelConstraints?: unknown; // e.g. whatsapp template requirements
};

app.post('/chat', async (req, res) => {
  const inbound = req.body as Partial<InboundEnvelope>;
  if (!inbound.conversationId || !inbound.channel || !inbound.text) {
    return res.status(400).json({
      ok: false,
      error: 'conversationId, channel, text are required',
    });
  }

  const runId = crypto.randomUUID();
  const storeBaseUrl = `http://localhost:${PORT}`;
  const conversationId = inbound.conversationId; // narrowed by validation above

  // Persist inbound
  await putInteraction(
    { baseUrl: storeBaseUrl },
    {
      conversationId,
      agentName: `User:${inbound.channel}`,
      direction: 'in',
      text: inbound.text,
    },
  );

  const recent = await getRecentInteractions({ baseUrl: storeBaseUrl }, conversationId, 30);

  const context = buildContext({
    conversationId: inbound.conversationId,
    userInput:
      [
        `channel: ${inbound.channel}`,
        inbound.channelConstraints ? `channelConstraints: ${JSON.stringify(inbound.channelConstraints)}` : undefined,
        `message: ${inbound.text}`,
      ]
        .filter(Boolean)
        .join('\n'),
    recentInteractions: recent,
  });

  const toolSet = createToolSet({ store: { baseUrl: storeBaseUrl } });

  const models = {
    triage: process.env.MODEL_TRIAGE ?? 'gpt-4.1-mini',
    planner: process.env.MODEL_PLANNER ?? 'gpt-4.1-mini',
    researcher: process.env.MODEL_RESEARCHER ?? 'gpt-4.1-mini',
    writer: process.env.MODEL_WRITER ?? 'gpt-4.1',
  };

  const agents = makeAgents({
    models,
    tools: {
      triage: toolsForRole(toolSet, 'triage'),
      planner: toolsForRole(toolSet, 'planner'),
      researcher: toolsForRole(toolSet, 'researcher'),
      writer: toolsForRole(toolSet, 'writer'),
    },
  });

  // Runner hooks → store agent-to-agent lifecycle logs.
  const runner = new Runner();
  runner.on('agent_start', (_ctx, agent) => {
    appendJsonl(RUN_EVENTS_PATH, {
      id: crypto.randomUUID(),
      ts: new Date().toISOString(),
      runId,
      conversationId,
      type: 'agent_start',
      agent: agent.name,
    } satisfies RunEvent);
  });

  runner.on('agent_handoff', (_ctx, fromAgent, toAgent) => {
    appendJsonl(RUN_EVENTS_PATH, {
      id: crypto.randomUUID(),
      ts: new Date().toISOString(),
      runId,
      conversationId,
      type: 'agent_handoff',
      fromAgent: fromAgent.name,
      toAgent: toAgent.name,
    } satisfies RunEvent);
  });

  runner.on('agent_tool_start', (_ctx, agent, tool, details) => {
    appendJsonl(RUN_EVENTS_PATH, {
      id: crypto.randomUUID(),
      ts: new Date().toISOString(),
      runId,
      conversationId,
      type: 'agent_tool_start',
      agent: agent.name,
      toolName: tool.name,
      payload: { toolCall: details.toolCall },
    } satisfies RunEvent);
  });

  runner.on('agent_tool_end', (_ctx, agent, tool, result, details) => {
    appendJsonl(RUN_EVENTS_PATH, {
      id: crypto.randomUUID(),
      ts: new Date().toISOString(),
      runId,
      conversationId,
      type: 'agent_tool_end',
      agent: agent.name,
      toolName: tool.name,
      payload: { toolCall: details.toolCall, result },
    } satisfies RunEvent);
  });

  runner.on('agent_end', (_ctx, agent, output) => {
    appendJsonl(RUN_EVENTS_PATH, {
      id: crypto.randomUUID(),
      ts: new Date().toISOString(),
      runId,
      conversationId,
      type: 'agent_end',
      agent: agent.name,
      payload: { output },
    } satisfies RunEvent);
  });

  const result = await runner.run(agents.triage, context);

  // Validate/normalize final output.
  const final = AgentResponseSchema.parse(result.finalOutput);

  await putInteraction(
    { baseUrl: storeBaseUrl },
    {
      conversationId: inbound.conversationId,
      agentName: result.lastAgent?.name ?? 'UnknownAgent',
      direction: 'out',
      text: final.text,
    },
  );

  return res.json({
    ok: true,
    runId,
    channel: inbound.channel,
    conversationId,
    response: final,
  });
});

app.listen(PORT, () => {
  ensureDataDir();
  // eslint-disable-next-line no-console
  console.log(`api listening on http://localhost:${PORT}`);
});
