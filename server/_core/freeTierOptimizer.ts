/**
 * Free-tier optimization strategies for maximizing free API usage
 * Includes agent rotation, response truncation, conversation management, and cost awareness
 */

export interface AgentConfig {
  id: string;
  name: string;
  provider: "openai" | "anthropic" | "cohere" | "local";
  costPerToken: number; // Relative cost (lower is cheaper)
  rateLimit: number; // Requests per minute
  maxTokens: number;
  lastUsed?: number;
  requestCount: number; // For rotation
}

export interface FreeTierSettings {
  maxResponseTokens: number; // Truncate responses to this length
  enableBriefMode: boolean; // Force shorter responses
  agentRotationEnabled: boolean;
  conversationResetThreshold: number; // Number of exchanges before reset
  costAwareRouting: boolean;
}

/**
 * Pool of agents for rotation (simulating multiple free-tier providers)
 */
export const AGENT_POOL: AgentConfig[] = [
  {
    id: "agent-1",
    name: "Primary Agent",
    provider: "openai",
    costPerToken: 1.0,
    rateLimit: 60,
    maxTokens: 2000,
    requestCount: 0,
  },
  {
    id: "agent-2",
    name: "Secondary Agent",
    provider: "anthropic",
    costPerToken: 0.9,
    rateLimit: 50,
    maxTokens: 1800,
    requestCount: 0,
  },
  {
    id: "agent-3",
    name: "Tertiary Agent",
    provider: "cohere",
    costPerToken: 0.8,
    rateLimit: 40,
    maxTokens: 1500,
    requestCount: 0,
  },
];

/**
 * Get the next agent in rotation (least recently used)
 */
export function getNextAgent(): AgentConfig {
  // Sort by request count (least used first) and then by last used time
  const sorted = [...AGENT_POOL].sort((a, b) => {
    if (a.requestCount !== b.requestCount) {
      return a.requestCount - b.requestCount;
    }
    return (a.lastUsed || 0) - (b.lastUsed || 0);
  });

  const agent = sorted[0];
  agent.requestCount++;
  agent.lastUsed = Date.now();
  return agent;
}

/**
 * Get the cheapest available agent (cost-aware routing)
 */
export function getCheapestAgent(): AgentConfig {
  const sorted = [...AGENT_POOL].sort((a, b) => a.costPerToken - b.costPerToken);
  const agent = sorted[0];
  agent.requestCount++;
  agent.lastUsed = Date.now();
  return agent;
}

/**
 * Truncate response to fit within free-tier limits
 */
export function truncateResponse(
  content: string,
  maxTokens: number = 500,
  enableBriefMode: boolean = false
): string {
  // Rough estimate: 1 token ≈ 4 characters
  const maxChars = maxTokens * 4;

  if (content.length <= maxChars) {
    return content;
  }

  let truncated = content.substring(0, maxChars);

  // Try to cut at a sentence boundary
  const lastPeriod = truncated.lastIndexOf(".");
  if (lastPeriod > maxChars * 0.7) {
    truncated = truncated.substring(0, lastPeriod + 1);
  }

  // Add ellipsis if truncated
  if (content.length > truncated.length) {
    truncated += " [truncated]";
  }

  return truncated;
}

/**
 * Apply brief mode to response (make it more concise)
 */
export function applyBriefMode(content: string): string {
  // Remove extra whitespace
  let brief = content.replace(/\n\n+/g, "\n");

  // Remove common verbose phrases
  const verbosePhrases = [
    "In conclusion,",
    "To summarize,",
    "It is important to note that",
    "It should be noted that",
    "Furthermore,",
    "Additionally,",
  ];

  verbosePhrases.forEach((phrase) => {
    brief = brief.replace(new RegExp(phrase, "gi"), "");
  });

  // Remove extra spaces
  brief = brief.replace(/\s+/g, " ").trim();

  return brief;
}

/**
 * Detect if conversation is getting too long (snowballing)
 */
export function shouldResetConversation(
  exchangeCount: number,
  threshold: number = 10
): boolean {
  return exchangeCount >= threshold;
}

/**
 * Create a system prompt optimized for free-tier usage
 */
export function createOptimizedSystemPrompt(
  basePrompt: string,
  enableBriefMode: boolean = false
): string {
  const briefInstruction = enableBriefMode
    ? "\n\nIMPORTANT: Keep your response BRIEF and CONCISE. Use bullet points where possible. Avoid verbose explanations."
    : "";

  const tokenInstruction =
    "\n\nProvide a focused, direct response without unnecessary elaboration.";

  return basePrompt + tokenInstruction + briefInstruction;
}

/**
 * Calculate estimated cost of a response
 */
export function estimateCost(
  tokenCount: number,
  agent: AgentConfig
): number {
  return tokenCount * agent.costPerToken;
}

/**
 * Get optimization settings based on user tier
 */
export function getFreeTierSettings(userTier: "free" | "pro" = "free"): FreeTierSettings {
  if (userTier === "pro") {
    return {
      maxResponseTokens: 2000,
      enableBriefMode: false,
      agentRotationEnabled: false,
      conversationResetThreshold: 50,
      costAwareRouting: false,
    };
  }

  // Free tier defaults
  return {
    maxResponseTokens: 500, // Limit free tier responses
    enableBriefMode: true, // Force brief mode
    agentRotationEnabled: true, // Rotate agents
    conversationResetThreshold: 5, // Reset after 5 exchanges
    costAwareRouting: true, // Use cheapest agent
  };
}

/**
 * Reset agent statistics for daily quota
 */
export function resetAgentStatistics(): void {
  AGENT_POOL.forEach((agent) => {
    agent.requestCount = 0;
    agent.lastUsed = undefined;
  });
}
