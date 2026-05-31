/**
 * API Key Manager for LLM providers
 * Handles secure storage and retrieval of API keys
 */

export interface APIKeyConfig {
  provider: string;
  apiKey: string;
  isActive: boolean;
  addedAt: number;
  lastUsed?: number;
}

class APIKeyManager {
  private keys: Map<string, APIKeyConfig> = new Map();

  constructor() {
    this.loadFromEnvironment();
  }

  /**
   * Load API keys from environment variables
   */
  private loadFromEnvironment(): void {
    const providers = [
      "GEMINI_API_KEY",
      "GROQ_API_KEY",
      "MISTRAL_API_KEY",
      "CLAUDE_API_KEY",
      "PERPLEXITY_API_KEY",
    ];

    providers.forEach((provider) => {
      const apiKey = process.env[provider];
      if (apiKey) {
        const providerName = provider.replace("_API_KEY", "").toLowerCase();
        this.keys.set(providerName, {
          provider: providerName,
          apiKey,
          isActive: true,
          addedAt: Date.now(),
        });
      }
    });
  }

  /**
   * Get API key for a provider
   */
  getAPIKey(provider: string): string | null {
    const config = this.keys.get(provider.toLowerCase());
    if (config && config.isActive) {
      config.lastUsed = Date.now();
      return config.apiKey;
    }
    return null;
  }

  /**
   * Set API key for a provider
   */
  setAPIKey(provider: string, apiKey: string): void {
    this.keys.set(provider.toLowerCase(), {
      provider: provider.toLowerCase(),
      apiKey,
      isActive: true,
      addedAt: Date.now(),
    });
  }

  /**
   * Disable API key for a provider
   */
  disableAPIKey(provider: string): void {
    const config = this.keys.get(provider.toLowerCase());
    if (config) {
      config.isActive = false;
    }
  }

  /**
   * Enable API key for a provider
   */
  enableAPIKey(provider: string): void {
    const config = this.keys.get(provider.toLowerCase());
    if (config) {
      config.isActive = true;
    }
  }

  /**
   * Check if API key is configured for a provider
   */
  hasAPIKey(provider: string): boolean {
    const config = this.keys.get(provider.toLowerCase());
    return config !== undefined && config.isActive;
  }

  /**
   * Get all configured providers
   */
  getConfiguredProviders(): string[] {
    return Array.from(this.keys.values())
      .filter((config) => config.isActive)
      .map((config) => config.provider);
  }

  /**
   * Get API key status for all providers
   */
  getStatus(): Record<string, { isActive: boolean; lastUsed?: number }> {
    const status: Record<string, { isActive: boolean; lastUsed?: number }> = {};
    this.keys.forEach((config, provider) => {
      status[provider] = {
        isActive: config.isActive,
        lastUsed: config.lastUsed,
      };
    });
    return status;
  }
}

export const apiKeyManager = new APIKeyManager();
