/**
 * Multi-agent LLM configuration and management
 * Supports: Gemini, Groq, Mistral, Claude, Perplexity, Manus
 */

export type LLMProvider = "gemini" | "groq" | "mistral" | "claude" | "perplexity" | "manus";

export interface LLMAgentConfig {
  id: string;
  provider: LLMProvider;
  name: string;
  apiKey?: string;
  endpoint: string;
  model: string;
  costPerToken: number; // Relative cost (lower = cheaper)
  rateLimit: number; // Requests per minute
  maxTokens: number;
  isEnabled: boolean;
  priority: number; // Lower = higher priority
  quotaRemaining?: number;
  quotaResetTime?: number;
  lastError?: string;
  lastErrorTime?: number;
  requestCount: number;
  failureCount: number;
  isHealthy: boolean;
}

/**
 * Default LLM agent configurations
 * These are templates that get populated with actual API keys from environment
 */
export const DEFAULT_LLM_AGENTS: LLMAgentConfig[] = [
  {
    id: "gemini-pro",
    provider: "gemini",
    name: "Google Gemini Pro",
    endpoint: "https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent",
    model: "gemini-pro",
    costPerToken: 0.5,
    rateLimit: 60,
    maxTokens: 2048,
    isEnabled: true,
    priority: 1,
    requestCount: 0,
    failureCount: 0,
    isHealthy: true,
  },
  {
    id: "groq-mixtral",
    provider: "groq",
    name: "Groq Mixtral 8x7B",
    endpoint: "https://api.groq.com/openai/v1/chat/completions",
    model: "mixtral-8x7b-32768",
    costPerToken: 0.27,
    rateLimit: 30,
    maxTokens: 32768,
    isEnabled: true,
    priority: 2,
    requestCount: 0,
    failureCount: 0,
    isHealthy: true,
  },
  {
    id: "mistral-small",
    provider: "mistral",
    name: "Mistral Small",
    endpoint: "https://api.mistral.ai/v1/chat/completions",
    model: "mistral-small-latest",
    costPerToken: 0.14,
    rateLimit: 30,
    maxTokens: 8192,
    isEnabled: true,
    priority: 3,
    requestCount: 0,
    failureCount: 0,
    isHealthy: true,
  },
  {
    id: "claude-haiku",
    provider: "claude",
    name: "Claude 3 Haiku",
    endpoint: "https://api.anthropic.com/v1/messages",
    model: "claude-3-haiku-20240307",
    costPerToken: 0.25,
    rateLimit: 50,
    maxTokens: 4096,
    isEnabled: true,
    priority: 4,
    requestCount: 0,
    failureCount: 0,
    isHealthy: true,
  },
  {
    id: "perplexity-sonar",
    provider: "perplexity",
    name: "Perplexity Sonar",
    endpoint: "https://api.perplexity.ai/chat/completions",
    model: "sonar-small-online",
    costPerToken: 0.2,
    rateLimit: 20,
    maxTokens: 4096,
    isEnabled: true,
    priority: 5,
    requestCount: 0,
    failureCount: 0,
    isHealthy: true,
  },
  {
    id: "manus-llm",
    provider: "manus",
    name: "Manus Built-in LLM",
    endpoint: "internal",
    model: "manus-default",
    costPerToken: 0,
    rateLimit: 100,
    maxTokens: 2000,
    isEnabled: true,
    priority: 6,
    requestCount: 0,
    failureCount: 0,
    isHealthy: true,
  },
];

/**
 * Error types that trigger fallback routing
 */
export const FALLBACK_ERROR_CODES = {
  RATE_LIMIT: [429, "rate_limit_exceeded", "quota_exceeded"],
  QUOTA_EXCEEDED: [429, 403, "quota_exceeded", "insufficient_quota"],
  SERVICE_UNAVAILABLE: [503, 502, "service_unavailable"],
  TIMEOUT: [408, "timeout", "request_timeout"],
  INVALID_KEY: [401, 403, "invalid_api_key", "unauthorized"],
  OVERLOADED: [429, 503, "overloaded", "too_many_requests"],
};

/**
 * Check if an error should trigger fallback routing
 */
export function shouldFallback(error: any): boolean {
  const errorCode = error?.status || error?.code || error?.message || "";
  const errorMessage = error?.message?.toLowerCase() || "";

  // Check for rate limit / quota errors
  if (
    FALLBACK_ERROR_CODES.RATE_LIMIT.some(
      (code) =>
        errorCode === code ||
        errorMessage.includes(code.toString().toLowerCase())
    )
  ) {
    return true;
  }

  // Check for quota exceeded
  if (
    FALLBACK_ERROR_CODES.QUOTA_EXCEEDED.some(
      (code) =>
        errorCode === code ||
        errorMessage.includes(code.toString().toLowerCase())
    )
  ) {
    return true;
  }

  // Check for service unavailable
  if (
    FALLBACK_ERROR_CODES.SERVICE_UNAVAILABLE.some(
      (code) =>
        errorCode === code ||
        errorMessage.includes(code.toString().toLowerCase())
    )
  ) {
    return true;
  }

  // Check for timeout
  if (
    FALLBACK_ERROR_CODES.TIMEOUT.some(
      (code) =>
        errorCode === code ||
        errorMessage.includes(code.toString().toLowerCase())
    )
  ) {
    return true;
  }

  return false;
}

/**
 * Get the next available agent (prioritized by health and priority)
 */
export function getNextAgent(
  agents: LLMAgentConfig[],
  excludeIds: string[] = []
): LLMAgentConfig | null {
  const available = agents.filter(
    (a) => a.isEnabled && a.isHealthy && !excludeIds.includes(a.id)
  );

  if (available.length === 0) {
    return null;
  }

  // Sort by priority (lower = higher priority)
  available.sort((a, b) => a.priority - b.priority);

  return available[0];
}

/**
 * Mark agent as unhealthy and record error
 */
export function markAgentError(
  agent: LLMAgentConfig,
  error: any
): LLMAgentConfig {
  agent.failureCount++;
  agent.lastError = error?.message || "Unknown error";
  agent.lastErrorTime = Date.now();

  // Mark as unhealthy after 3 consecutive failures
  if (agent.failureCount >= 3) {
    agent.isHealthy = false;
  }

  return agent;
}

/**
 * Mark agent as healthy and reset error count
 */
export function markAgentHealthy(agent: LLMAgentConfig): LLMAgentConfig {
  agent.failureCount = 0;
  agent.isHealthy = true;
  agent.lastError = undefined;
  return agent;
}

/**
 * Update agent quota
 */
export function updateAgentQuota(
  agent: LLMAgentConfig,
  remaining: number,
  resetTime?: number
): LLMAgentConfig {
  agent.quotaRemaining = remaining;
  if (resetTime) {
    agent.quotaResetTime = resetTime;
  }
  return agent;
}

/**
 * Get agent health status summary
 */
export function getAgentHealthStatus(agents: LLMAgentConfig[]): {
  healthy: number;
  unhealthy: number;
  totalRequests: number;
  totalFailures: number;
} {
  return {
    healthy: agents.filter((a) => a.isHealthy).length,
    unhealthy: agents.filter((a) => !a.isHealthy).length,
    totalRequests: agents.reduce((sum, a) => sum + a.requestCount, 0),
    totalFailures: agents.reduce((sum, a) => sum + a.failureCount, 0),
  };
}

/**
 * Reset agent statistics (daily reset)
 */
export function resetAgentStatistics(agents: LLMAgentConfig[]): LLMAgentConfig[] {
  return agents.map((agent) => ({
    ...agent,
    requestCount: 0,
    failureCount: 0,
    isHealthy: true,
    lastError: undefined,
  }));
}
