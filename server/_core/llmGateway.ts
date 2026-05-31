/**
 * LLM Gateway/Proxy
 * 
 * This gateway handles all LLM provider integrations server-side.
 * The mobile app simply calls this gateway without needing to know about individual API keys.
 * The gateway manages:
 * - API key storage and rotation
 * - Provider selection and fallback logic
 * - Rate limiting and quota management
 * - Request/response transformation
 * - Error handling and recovery
 */

import { LLMRequest, LLMResponse } from "./llmClient";

export interface GatewayConfig {
  providers: {
    [key: string]: {
      apiKey: string;
      enabled: boolean;
      priority: number;
    };
  };
}

class LLMGateway {
  private config: GatewayConfig;
  private requestLog: Map<string, any> = new Map();
  private quotaTracker: Map<string, { remaining: number; resetTime: number }> = new Map();

  constructor() {
    this.config = this.loadConfigFromEnvironment();
  }

  /**
   * Load provider configuration from environment variables
   */
  private loadConfigFromEnvironment(): GatewayConfig {
    const providers: GatewayConfig["providers"] = {};

    // Load from environment variables
    const providerConfigs = [
      { name: "gemini", envKey: "GEMINI_API_KEY", priority: 1 },
      { name: "groq", envKey: "GROQ_API_KEY", priority: 2 },
      { name: "mistral", envKey: "MISTRAL_API_KEY", priority: 3 },
      { name: "claude", envKey: "CLAUDE_API_KEY", priority: 4 },
      { name: "perplexity", envKey: "PERPLEXITY_API_KEY", priority: 5 },
    ];

    providerConfigs.forEach(({ name, envKey, priority }) => {
      const apiKey = process.env[envKey];
      if (apiKey) {
        providers[name] = {
          apiKey,
          enabled: true,
          priority,
        };
      }
    });

    return { providers };
  }

  /**
   * Execute a request through the gateway
   * Automatically handles provider selection, fallback, and error recovery
   */
  async executeRequest(request: LLMRequest): Promise<LLMResponse> {
    const enabledProviders = Object.entries(this.config.providers)
      .filter(([_, config]) => config.enabled)
      .sort(([_, a], [__, b]) => a.priority - b.priority)
      .map(([name]) => name);

    if (enabledProviders.length === 0) {
      throw new Error("No LLM providers configured");
    }

    let lastError: any = null;

    // Try each provider in priority order
    for (const provider of enabledProviders) {
      try {
        console.log(`[LLM Gateway] Attempting with provider: ${provider}`);
        const response = await this.callProvider(provider, request);
        return response;
      } catch (error: any) {
        lastError = error;
        console.error(
          `[LLM Gateway] Error with ${provider}: ${error?.message || "Unknown error"}`
        );

        // Check if this is a fallback error (rate limit, quota, etc.)
        if (this.isFallbackError(error)) {
          console.log(`[LLM Gateway] Fallback triggered for ${provider}. Trying next...`);
          continue;
        } else {
          // Non-fallback error, throw immediately
          throw error;
        }
      }
    }

    // All providers exhausted
    throw new Error(
      `All LLM providers failed. Last error: ${lastError?.message || "Unknown"}`
    );
  }

  /**
   * Call a specific provider through the gateway
   */
  private async callProvider(
    provider: string,
    request: LLMRequest
  ): Promise<LLMResponse> {
    const config = this.config.providers[provider];
    if (!config) {
      throw new Error(`Provider not configured: ${provider}`);
    }

    // Call the appropriate provider API
    switch (provider) {
      case "gemini":
        return this.callGeminiAPI(config.apiKey, request);
      case "groq":
        return this.callGroqAPI(config.apiKey, request);
      case "mistral":
        return this.callMistralAPI(config.apiKey, request);
      case "claude":
        return this.callClaudeAPI(config.apiKey, request);
      case "perplexity":
        return this.callPerplexityAPI(config.apiKey, request);
      default:
        throw new Error(`Unknown provider: ${provider}`);
    }
  }

  /**
   * Call Gemini API
   */
  private async callGeminiAPI(apiKey: string, request: LLMRequest): Promise<LLMResponse> {
    const endpoint = "https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent";

    try {
      const response = await fetch(`${endpoint}?key=${apiKey}`, {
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
      });

      if (!response.ok) {
        const error = await response.json();
        const err: any = new Error(error.error?.message || "Gemini API error");
        err.status = response.status;
        err.code = error.error?.code;
        throw err;
      }

      const data = await response.json();
      const content = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
      const tokensUsed = data.usageMetadata?.totalTokenCount || 0;

      return {
        content,
        agentId: "gemini-pro",
        agentName: "Google Gemini",
        tokensUsed,
      };
    } catch (error) {
      throw error;
    }
  }

  /**
   * Call Groq API
   */
  private async callGroqAPI(apiKey: string, request: LLMRequest): Promise<LLMResponse> {
    const endpoint = "https://api.groq.com/openai/v1/chat/completions";

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: "mixtral-8x7b-32768",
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
        agentId: "groq-mixtral",
        agentName: "Groq Mixtral",
        tokensUsed,
      };
    } catch (error) {
      throw error;
    }
  }

  /**
   * Call Mistral API
   */
  private async callMistralAPI(apiKey: string, request: LLMRequest): Promise<LLMResponse> {
    const endpoint = "https://api.mistral.ai/v1/chat/completions";

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: "mistral-small-latest",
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
        agentId: "mistral-small",
        agentName: "Mistral Small",
        tokensUsed,
      };
    } catch (error) {
      throw error;
    }
  }

  /**
   * Call Claude API
   */
  private async callClaudeAPI(apiKey: string, request: LLMRequest): Promise<LLMResponse> {
    const endpoint = "https://api.anthropic.com/v1/messages";

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model: "claude-3-haiku-20240307",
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
        agentId: "claude-haiku",
        agentName: "Claude 3 Haiku",
        tokensUsed,
      };
    } catch (error) {
      throw error;
    }
  }

  /**
   * Call Perplexity API
   */
  private async callPerplexityAPI(apiKey: string, request: LLMRequest): Promise<LLMResponse> {
    const endpoint = "https://api.perplexity.ai/chat/completions";

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: "sonar-small-online",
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
        const err: any = new Error(error.error?.message || "Perplexity API error");
        err.status = response.status;
        err.code = error.error?.code;
        throw err;
      }

      const data = await response.json();
      const content = data.choices?.[0]?.message?.content || "";
      const tokensUsed = data.usage?.total_tokens || 0;

      return {
        content,
        agentId: "perplexity-sonar",
        agentName: "Perplexity Sonar",
        tokensUsed,
      };
    } catch (error) {
      throw error;
    }
  }

  /**
   * Check if an error should trigger fallback
   */
  private isFallbackError(error: any): boolean {
    const status = error?.status;
    const code = error?.code;
    const message = error?.message?.toLowerCase() || "";

    // Rate limit / quota errors
    if (status === 429 || code === "rate_limit_exceeded" || message.includes("rate limit")) {
      return true;
    }

    // Quota exceeded
    if (
      status === 403 ||
      code === "quota_exceeded" ||
      message.includes("quota") ||
      message.includes("insufficient")
    ) {
      return true;
    }

    // Service unavailable
    if (status === 503 || status === 502 || message.includes("unavailable")) {
      return true;
    }

    // Timeout
    if (status === 408 || message.includes("timeout")) {
      return true;
    }

    return false;
  }

  /**
   * Get gateway configuration status
   */
  getStatus(): {
    providers: string[];
    configured: number;
    total: number;
  } {
    const configured = Object.entries(this.config.providers)
      .filter(([_, config]) => config.enabled)
      .map(([name]) => name);

    return {
      providers: configured,
      configured: configured.length,
      total: Object.keys(this.config.providers).length,
    };
  }

  /**
   * Enable/disable a provider
   */
  setProviderEnabled(provider: string, enabled: boolean): void {
    if (this.config.providers[provider]) {
      this.config.providers[provider].enabled = enabled;
    }
  }
}

export const llmGateway = new LLMGateway();
