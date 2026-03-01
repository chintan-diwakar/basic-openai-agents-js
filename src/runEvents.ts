export type RunEvent = {
  id: string;
  ts: string;
  runId: string;
  conversationId: string;
  type:
    | 'agent_start'
    | 'agent_end'
    | 'agent_handoff'
    | 'agent_tool_start'
    | 'agent_tool_end';

  // Note: with `exactOptionalPropertyTypes`, optional fields must include `undefined`
  // if we might assign them explicitly.
  agent?: string | undefined;
  fromAgent?: string | undefined;
  toAgent?: string | undefined;
  toolName?: string | undefined;

  /**
   * Sanitized payload. This is NOT chain-of-thought, but does include:
   * - agent outputs
   * - tool call metadata and results
   */
  payload?: unknown | undefined;
};
