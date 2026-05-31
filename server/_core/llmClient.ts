/**
 * Unified LLM client with multi-agent support and intelligent fallback routing
 */

import {
  LLMAgentConfig,
  shouldFallback,
  getNextAgent,
  markAgentError,
  markAgentHealthy,
  DEFAULT_LLM_AGENTS,
} from "./llmAgents";

export interface LLMRequest {
  prompt: string;
  systemPrompt?: string;
  maxTokens?: number;
  temperature?: number;
  topP?: number;
}

export interface LLMResponse {
  content: string;
  agentId: string;
  agentName: string;
  tokensUsed?: number;
  costEstimate?: number;
}

export class LLMClient {
  private agents: LLMAgentConfig[];
  private requestHistory: Map<string, any> = new Map();

  constructor(agents?: LLMAgentConfig[]) {
    this.agents = agents || DEFAULT_LLM_AGENTS;
  }

  /**
   * Execute a request with intelligent fallback routing
   * If the primary agent fails with a fallback error, automatically tries the next agent
   */
  async executeWithFallback(request: LLMRequest): Promise<LLMResponse> {
    const failedAgents: string[] = [];
    let lastError: any = null;

    // Try agents in priority order
    while (failedAgents.length < this.agents.length) {
      const agent = getNextAgent(this.agents, failedAgents);

      if (!agent) {
        throw new Error(
          `No available LLM agents. Last error: ${lastError?.message || "Unknown"}`
        );
      }

      try {
        console.log(`[LLM] Attempting with ${agent.name} (${agent.provider})`);

        const response = await this.callAgent(agent, request);

        // Mark agent as healthy on success
        markAgentHealthy(agent);
        agent.requestCount++;

        return {
          content: response.content,
          agentId: agent.id,
          agentName: agent.name,
          tokensUsed: response.tokensUsed,
          costEstimate: response.costEstimate,
        };
      } catch (error: any) {
        lastError = error;
        console.error(
          `[LLM] Error with ${agent.name}: ${error?.message || "Unknown error"}`
        );

        // Check if this error should trigger fallback
        if (shouldFallback(error)) {
          console.log(
            `[LLM] Fallback triggered for ${agent.name}. Trying next agent...`
          );
          markAgentError(agent, error);
          failedAgents.push(agent.id);

          // Store the failed request for retry
          this.requestHistory.set(`${agent.id}-${Date.now()}`, {
            request,
            error,
            timestamp: Date.now(),
          });

          // Continue to next agent
          continue;
        } else {
          // Non-fallback error, throw immediately
          throw error;
        }
      }
    }

    // All agents exhausted
    throw new Error(
      `All LLM agents failed. Last error: ${lastError?.message || "Unknown"}`
    );
  }

  /**
   * Call a specific agent
   */
  private async callAgent(
    agent: LLMAgentConfig,
    request: LLMRequest
  ): Promise<{ content: string; tokensUsed?: number; costEstimate?: number }> {
    // Handle Manus built-in LLM
    if (agent.provider === "manus") {
      return this.callManusLLM(request);
    }

    // Handle Gemini
    if (agent.provider === "gemini") {
      return this.callGemini(agent, request);
    }

    // Handle Groq
    if (agent.provider === "groq") {
      return this.callGroq(agent, request);
    }

    // Handle Mistral
    if (agent.provider === "mistral") {
      return this.callMistral(agent, request);
    }

    // Handle Claude
    if (agent.provider === "claude") {
      return this.callClaude(agent, request);
    }

    // Handle Perplexity
    if (agent.provider === "perplexity") {
      return this.callPerplexity(agent, request);
    }

    throw new Error(`Unknown provider: ${agent.provider}`);
  }

  /**
   * Call Manus built-in LLM
   */
  private async callManusLLM(request: LLMRequest): Promise<{
    content: string;
    tokensUsed?: number;
  }> {
    // Use Manus SDK for built-in LLM
    // This would integrate with the existing server LLM capabilities
    try {
      // Placeholder for Manus LLM integration
      const response = await fetch("internal://llm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: request.prompt,
          systemPrompt: request.systemPrompt,
          maxTokens: request.maxTokens || 1000,
          temperature: request.temperature || 0.7,
        }),
      });

      if (!response.ok) {
        throw new Error(`Manus LLM error: ${response.statusText}`);
      }

      const data = await response.json();
      return {
        content: data.content || data.text || "",
        tokensUsed: data.tokensUsed,
      };
    } catch (error) {
      throw error;
    }
  }

  /**
   * Call Google Gemini API
   */
  private async callGemini(
    agent: LLMAgentConfig,
    request: LLMRequest
  ): Promise<{ content: string; tokensUsed?: number; costEstimate?: number }> {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY not configured");
    }

    try {
      const response = await fetch(
        `${agent.endpoint}?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: request.systemPrompt
                      ? `${request.systemPrompt}\n\n${request.prompt}`
                      : request.prompt,
                  },
                ],
              },
            ],
            generationConfig: {
              maxOutputTokens: request.maxTokens || 1000,
              temperature: request.temperature || 0.7,
              topP: request.topP || 0.95,
            },
          }),
        }
      );

      if (!response.ok) {
        const error = await response.json();
        const err: any = new Error(error.error?.message || "Gemini API error");
        err.status = response.status;
        err.code = error.error?.code;
        throw err;
      }

      const data = await response.json();
      const content =
        data.candidates?.[0]?.content?.parts?.[0]?.text || "";
      const tokensUsed =
        data.usageMetadata?.totalTokenCount || 0;

      return {
        content,
        tokensUsed,
        costEstimate: tokensUsed * agent.costPerToken,
      };
    } catch (error) {
      throw error;
    }
  }

  /**
   * Call Groq API
   */
  private async callGroq(
    agent: LLMAgentConfig,
    request: LLMRequest
  ): Promise<{ content: string; tokensUsed?: number; costEstimate?: number }> {
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      throw new Error("GROQ_API_KEY not configured");
    }

    try {
      const response = await fetch(`${agent.endpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: agent.model,
          messages: [
            {
              role: "system",
              content: request.systemPrompt || "You are a helpful assistant.",
            },
            {
              role: "user",
              content: request.prompt,
            },
          ],
          max_tokens: request.maxTokens || 1000,
          temperature: request.temperature || 0.7,
          top_p: request.topP || 0.95,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        const err: any = new Error(error.error?.message || "Groq API error");
        err.status = response.status;
        err.code = error.error?.code;
        throw err;
      }

      const data = await response.json();
      const content = data.choices?.[0]?.message?.content || "";
      const tokensUsed = data.usage?.total_tokens || 0;

      return {
        content,
        tokensUsed,
        costEstimate: tokensUsed * agent.costPerToken,
      };
    } catch (error) {
      throw error;
    }
  }

  /**
   * Call Mistral API
   */
  private async callMistral(
    agent: LLMAgentConfig,
    request: LLMRequest
  ): Promise<{ content: string; tokensUsed?: number; costEstimate?: number }> {
    const apiKey = process.env.MISTRAL_API_KEY;
    if (!apiKey) {
      throw new Error("MISTRAL_API_KEY not configured");
    }

    try {
      const response = await fetch(`${agent.endpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: agent.model,
          messages: [
            {
              role: "system",
              content: request.systemPrompt || "You are a helpful assistant.",
            },
            {
              role: "user",
              content: request.prompt,
            },
          ],
          max_tokens: request.maxTokens || 1000,
          temperature: request.temperature || 0.7,
          top_p: request.topP || 0.95,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        const err: any = new Error(error.error?.message || "Mistral API error");
        err.status = response.status;
        err.code = error.error?.code;
        throw err;
      }

      const data = await response.json();
      const content = data.choices?.[0]?.message?.content || "";
      const tokensUsed = data.usage?.total_tokens || 0;

      return {
        content,
        tokensUsed,
        costEstimate: tokensUsed * agent.costPerToken,
      };
    } catch (error) {
      throw error;
    }
  }

  /**
   * Call Claude API
   */
  private async callClaude(
    agent: LLMAgentConfig,
    request: LLMRequest
  ): Promise<{ content: string; tokensUsed?: number; costEstimate?: number }> {
    const apiKey = process.env.CLAUDE_API_KEY;
    if (!apiKey) {
      throw new Error("CLAUDE_API_KEY not configured");
    }

    try {
      const response = await fetch(`${agent.endpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model: agent.model,
          max_tokens: request.maxTokens || 1000,
          system: request.systemPrompt || "You are a helpful assistant.",
          messages: [
            {
              role: "user",
              content: request.prompt,
            },
          ],
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        const err: any = new Error(error.error?.message || "Claude API error");
        err.status = response.status;
        err.code = error.error?.type;
        throw err;
      }

      const data = await response.json();
      const content = data.content?.[0]?.text || "";
      const tokensUsed = data.usage?.output_tokens || 0;

      return {
        content,
        tokensUsed,
        costEstimate: tokensUsed * agent.costPerToken,
      };
    } catch (error) {
      throw error;
    }
  }

  /**
   * Call Perplexity API
   */
  private async callPerplexity(
    agent: LLMAgentConfig,
    request: LLMRequest
  ): Promise<{ content: string; tokensUsed?: number; costEstimate?: number }> {
    const apiKey = process.env.PERPLEXITY_API_KEY;
    if (!apiKey) {
      throw new Error("PERPLEXITY_API_KEY not configured");
    }

    try {
      const response = await fetch(`${agent.endpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: agent.model,
          messages: [
            {
              role: "system",
              content: request.systemPrompt || "You are a helpful assistant.",
            },
            {
              role: "user",
              content: request.prompt,
            },
          ],
          max_tokens: request.maxTokens || 1000,
          temperature: request.temperature || 0.7,
          top_p: request.topP || 0.95,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        const err: any = new Error(
          error.error?.message || "Perplexity API error"
        );
        err.status = response.status;
        err.code = error.error?.code;
        throw err;
      }

      const data = await response.json();
      const content = data.choices?.[0]?.message?.content || "";
      const tokensUsed = data.usage?.total_tokens || 0;

      return {
        content,
        tokensUsed,
        costEstimate: tokensUsed * agent.costPerToken,
      };
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get agent status
   */
  getAgentStatus(): LLMAgentConfig[] {
    return this.agents;
  }

  /**
   * Set agent enabled/disabled
   */
  setAgentEnabled(agentId: string, enabled: boolean): void {
    const agent = this.agents.find((a) => a.id === agentId);
    if (agent) {
      agent.isEnabled = enabled;
    }
  }
}

// Export singleton instance
export const llmClient = new LLMClient();
