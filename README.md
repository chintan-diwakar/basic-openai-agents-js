# Basic OpenAI Agents JS (3 agents + tools + context builder + store API)

A very small example project using **OpenAI Agents SDK for TypeScript**:

- **3 agents**: Planner, Researcher, Writer
- **Handoff / orchestrator**: Triage agent delegates to the other agents
- **Tools**:
  - `get_time`
  - `fetch_url`
  - `save_interaction` (calls local store API)
- **Basic context builder**: pulls the last N interactions and formats a transcript
- **Local store API**: `POST /interactions` + `GET /interactions` writing to `data/interactions.jsonl`

## Prereqs

- Node.js 20+ (Node 22 recommended)
- `OPENAI_API_KEY` set in your environment

## Setup

```bash
npm install
```

## Run the store API

```bash
npm run dev:store
# http://localhost:3001/healthz
```

## Run the demo agent loop

In another terminal:

```bash
export OPENAI_API_KEY=sk-...
npm run dev:demo -- "Summarize https://example.com in 5 bullets"
```

The demo will:

1. POST an `in` interaction (user input) to the store
2. Fetch recent interactions for the conversation
3. Build a simple context string
4. Run the `Triage` agent (handoffs to Planner/Researcher/Writer)
5. POST an `out` interaction (final output) to the store

## Store API

- `POST /interactions`
  - body: `{ conversationId, agentName, direction: 'in'|'out', text }`
- `GET /interactions?conversationId=demo&limit=20`

Data is appended to: `data/interactions.jsonl`

## Notes

- This is intentionally minimal (no auth, no DB, no summarization). It’s meant as a starting point.
