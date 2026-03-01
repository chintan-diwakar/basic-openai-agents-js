import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import type { Interaction } from './context.js';

const app = express();
app.use(express.json({ limit: '1mb' }));

const PORT = Number(process.env.PORT ?? 3001);
const DATA_DIR = process.env.DATA_DIR ?? path.join(process.cwd(), 'data');
const LOG_PATH = path.join(DATA_DIR, 'interactions.jsonl');

function ensureDataDir() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(LOG_PATH)) fs.writeFileSync(LOG_PATH, '', 'utf8');
}

function parseAll(): Interaction[] {
  ensureDataDir();
  const raw = fs.readFileSync(LOG_PATH, 'utf8');
  if (!raw.trim()) return [];
  return raw
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line) as Interaction);
}

app.get('/healthz', (_req, res) => res.json({ ok: true }));

app.post('/interactions', (req, res) => {
  ensureDataDir();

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

  fs.appendFileSync(LOG_PATH, `${JSON.stringify(interaction)}\n`, 'utf8');
  return res.json(interaction);
});

app.get('/interactions', (req, res) => {
  const conversationId = String(req.query.conversationId ?? '');
  const limit = Math.min(Number(req.query.limit ?? 50), 200);

  const all = parseAll();
  const filtered = conversationId
    ? all.filter((x) => x.conversationId === conversationId)
    : all;

  res.json(filtered.slice(-limit));
});

app.listen(PORT, () => {
  ensureDataDir();
  // eslint-disable-next-line no-console
  console.log(`store listening on http://localhost:${PORT}`);
});
