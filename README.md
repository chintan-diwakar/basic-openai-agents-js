# Basic OpenAI Agents JS (3 agents + tools + context builder + store API)

A very small example project using **OpenAI Agents SDK for TypeScript**:

- **3 agents**: Planner, Researcher, Writer
- **Handoff / orchestrator**: Triage agent delegates to the other agents
- **Tools**:
  - `get_time`
  - `fetch_url`
  - `save_interaction` (calls local store API)
- **Basic context builder**: pulls the last N interactions and formats a transcript
- **API**:
  - store: `POST /interactions` + `GET /interactions` (writes `data/interactions.jsonl`)
  - run logs: `POST /run-events` + `GET /run-events` (writes `data/run_events.jsonl`)
  - chat orchestration: `POST /chat` (runs the agent workflow and returns structured JSON)

## Prereqs

- Node.js 20+ (Node 22 recommended)

## Setup

```bash
npm install
cp .env.example .env
# edit .env and set OPENAI_API_KEY
```

## Run the API server

```bash
npm run dev:store
# http://localhost:3001/healthz
```

## Universal chat endpoint

```bash
curl -s http://localhost:3001/universal/chat \
  -H 'content-type: application/json' \
  -d '{
    "messageId":"m1",
    "conversationId":"demo",
    "channel":"whatsapp",
    "content": {"type":"text","text":"Hello"},
    "channelMeta": {"wa_id":"919999999999"}
  }' | jq
```

## Run the demo client

In another terminal:

```bash
npm run dev:demo -- "Summarize https://example.com in 5 bullets"
```

## API

### Chat orchestration

- `POST /chat`
  - body: `{ channel, conversationId, text, channelConstraints? }`
  - returns: `{ response: { text, format?, blocks?, channelPayloads? }, runId }`

### Interaction store

- `POST /interactions`
  - body: `{ conversationId, agentName, direction: 'in'|'out', text }`
- `GET /interactions?conversationId=demo&limit=20`

Appends to: `data/interactions.jsonl`

### Run event logs (agent-to-agent, tool calls)

- `GET /run-events?conversationId=demo&limit=200`
- `GET /run-events?runId=<uuid>&limit=500`

Appends to: `data/run_events.jsonl`

## Notes

- This is intentionally minimal (no auth, no DB, no summarization). It’s meant as a starting point.
