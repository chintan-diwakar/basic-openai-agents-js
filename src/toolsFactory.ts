import type { Tool } from '@openai/agents';
import { makeTools } from './tools.js';
import type { StoreClientConfig } from './storeClient.js';

export type ToolDeps = {
  store: StoreClientConfig;
};

export type ToolSet = ReturnType<typeof makeTools>;

export type AgentRole = 'triage' | 'planner' | 'researcher' | 'writer';

/**
 * Factory pattern: create tools once with dependencies, then assign subsets per agent.
 */
export function createToolSet(deps: ToolDeps): ToolSet {
  return makeTools({ store: deps.store });
}

export function toolsForRole(toolSet: ToolSet, role: AgentRole): Tool[] {
  const common: Tool[] = [toolSet.get_time, toolSet.save_interaction];

  switch (role) {
    case 'triage':
      return common;
    case 'planner':
      return common;
    case 'researcher':
      return [...common, toolSet.fetch_url];
    case 'writer':
      return common;
    default: {
      const _exhaustive: never = role;
      return _exhaustive;
    }
  }
}
