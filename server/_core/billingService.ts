import { getDb } from "@/server/db";
import {
  userSubscriptions,
  userQuotas,
  usageLogs,
  userAPIKeys,
  type InsertUserSubscription,
  type InsertUserQuota,
  type InsertUsageLog,
} from "@/drizzle/schema";
import { eq, and } from "drizzle-orm";

/**
 * Tier configuration - defines limits for each subscription tier
 */
const TIER_CONFIG = {
  basic: {
    monthlyTokenLimit: 50_000,
    monthlyRequestLimit: 100,
    costCapCents: 299, // $2.99
    rateLimit: 1, // requests per minute
  },
  pro: {
    monthlyTokenLimit: 250_000,
    monthlyRequestLimit: 500,
    costCapCents: 499, // $4.99
    rateLimit: 5, // requests per minute
  },
  developer: {
    monthlyTokenLimit: Infinity,
    monthlyRequestLimit: Infinity,
    costCapCents: Infinity,
    rateLimit: Infinity,
  },
};

/**
 * Provider pricing - estimated cost per 1000 tokens (in cents)
 */
const PROVIDER_PRICING = {
  gemini: { inputCents: 0.075, outputCents: 0.3 },
  groq: { inputCents: 0.05, outputCents: 0.15 },
  mistral: { inputCents: 0.14, outputCents: 0.42 },
  perplexity: { inputCents: 0.2, outputCents: 0.6 },
  claude: { inputCents: 3, outputCents: 15 },
  manus: { inputCents: 0, outputCents: 0 }, // Free
};

/**
 * Create a subscription for a user
 */
export async function createSubscription(
  userId: number,
  tier: "basic" | "pro" | "developer",
  stripeCustomerId?: string,
  stripeSubscriptionId?: string
): Promise<typeof userSubscriptions.$inferSelect> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const subscription = await db.insert(userSubscriptions).values({
    userId,
    tier,
    status: "active",
    stripeCustomerId,
    stripeSubscriptionId,
  });

  // Create initial quota
  const config = TIER_CONFIG[tier as keyof typeof TIER_CONFIG];
  const resetDate = new Date();
  resetDate.setMonth(resetDate.getMonth() + 1);
  resetDate.setDate(1);

  await db!.insert(userQuotas).values({
    userId,
    tier,
    monthlyTokenLimit: config.monthlyTokenLimit,
    monthlyRequestLimit: config.monthlyRequestLimit,
    costCap: config.costCapCents,
    resetDate,
  });

  const result = await db!
    .select()
    .from(userSubscriptions)
    .where(eq(userSubscriptions.userId, userId))
    .limit(1);

  return result[0];
}

/**
 * Get user's current subscription
 */
export async function getSubscription(userId: number) {
  const db = await getDb();
  if (!db) return null;
  
  const result = await db
    .select()
    .from(userSubscriptions)
    .where(eq(userSubscriptions.userId, userId))
    .limit(1);

  return result[0] || null;
}

/**
 * Get user's current quota
 */
export async function getQuota(userId: number) {
  const db = await getDb();
  if (!db) return null;
  
  const result = await db
    .select()
    .from(userQuotas)
    .where(eq(userQuotas.userId, userId))
    .limit(1);

  return result[0] || null;
}

/**
 * Check if user can make a request (before executing)
 */
export async function checkCostLimit(
  userId: number,
  estimatedTokens: number = 1000
): Promise<{ allowed: boolean; reason?: string }> {
  const quota = await getQuota(userId);
  if (!quota) {
    return { allowed: false, reason: "No quota found" };
  }

  // Check request limit
  if (quota.currentRequests >= quota.monthlyRequestLimit) {
    return {
      allowed: false,
      reason: `Monthly request limit (${quota.monthlyRequestLimit}) reached`,
    };
  }

  // Check token limit
  if (quota.currentTokens + estimatedTokens > quota.monthlyTokenLimit) {
    return {
      allowed: false,
      reason: `Monthly token limit (${quota.monthlyTokenLimit}) would be exceeded`,
    };
  }

  // Check cost cap
  const estimatedCost = Math.ceil(estimatedTokens * 0.0005); // Rough estimate: $0.0005 per token
  if (quota.currentCost + estimatedCost > quota.costCap) {
    return {
      allowed: false,
      reason: `Monthly cost limit ($${(quota.costCap / 100).toFixed(2)}) would be exceeded`,
    };
  }

  return { allowed: true };
}

/**
 * Calculate cost for a request
 */
export function calculateCost(
  provider: string,
  inputTokens: number,
  outputTokens: number
): number {
  const pricing = PROVIDER_PRICING[provider as keyof typeof PROVIDER_PRICING];
  if (!pricing) {
    return 0; // Unknown provider, assume free
  }

  const inputCost = (inputTokens / 1000) * pricing.inputCents;
  const outputCost = (outputTokens / 1000) * pricing.outputCents;
  return Math.ceil(inputCost + outputCost);
}

/**
 * Log a request and update quota
 */
export async function logRequest(
  userId: number,
  requestId: string,
  provider: string,
  taskType: string,
  inputTokens: number,
  outputTokens: number,
  status: "success" | "blocked" | "failed",
  reason?: string
): Promise<typeof usageLogs.$inferSelect> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const estimatedCost = calculateCost(provider, inputTokens, outputTokens);

  // Log the request
  const logResult = await db.insert(usageLogs).values({
    userId,
    requestId,
    provider,
    taskType,
    inputTokens,
    outputTokens,
    estimatedCost,
    status,
    reason,
  });

  // Update quota if successful
  if (status === "success") {
    const quota = await getQuota(userId);
    if (quota) {
      await db!
        .update(userQuotas)
        .set({
          currentTokens: quota.currentTokens + inputTokens + outputTokens,
          currentRequests: quota.currentRequests + 1,
          currentCost: quota.currentCost + estimatedCost,
        })
        .where(eq(userQuotas.userId, userId));
    }
  }

  const result = await db!
    .select()
    .from(usageLogs)
    .where(eq(usageLogs.requestId, requestId))
    .limit(1);

  return result[0];
}

/**
 * Reset monthly quota for a user
 */
export async function resetQuota(userId: number): Promise<void> {
  const db = await getDb();
  if (!db) return;
  
  const subscription = await getSubscription(userId);
  if (!subscription) return;

  const config = TIER_CONFIG[subscription.tier as keyof typeof TIER_CONFIG];
  const resetDate = new Date();
  resetDate.setMonth(resetDate.getMonth() + 1);
  resetDate.setDate(1);

  await db!
    .update(userQuotas)
    .set({
      currentTokens: 0,
      currentRequests: 0,
      currentCost: 0,
      resetDate,
    })
    .where(eq(userQuotas.userId, userId));
}

/**
 * Get usage analytics for a user
 */
export async function getUsageAnalytics(userId: number) {
  const db = await getDb();
  if (!db) return null;
  
  const logs = await db
    .select()
    .from(usageLogs)
    .where(eq(usageLogs.userId, userId));

  const quota = await getQuota(userId);

  // Group by provider
  const byProvider: Record<string, any> = {};
  logs.forEach((log: any) => {
    if (!byProvider[log.provider]) {
      byProvider[log.provider] = {
        requests: 0,
        tokens: 0,
        cost: 0,
      };
    }
    byProvider[log.provider].requests += 1;
    byProvider[log.provider].tokens += log.inputTokens + log.outputTokens;
    byProvider[log.provider].cost += log.estimatedCost;
  });

  // Group by task type
  const byTaskType: Record<string, any> = {};
  logs.forEach((log: any) => {
    if (!byTaskType[log.taskType]) {
      byTaskType[log.taskType] = {
        requests: 0,
        tokens: 0,
        cost: 0,
      };
    }
    byTaskType[log.taskType].requests += 1;
    byTaskType[log.taskType].tokens += log.inputTokens + log.outputTokens;
    byTaskType[log.taskType].cost += log.estimatedCost;
  });

  return {
    quota,
    totalRequests: logs.length,
    totalTokens: logs.reduce((sum: number, log: any) => sum + log.inputTokens + log.outputTokens, 0),
    totalCost: logs.reduce((sum: number, log: any) => sum + log.estimatedCost, 0),
    byProvider,
    byTaskType,
    logs: logs.slice(-50), // Last 50 requests
  };
}

/**
 * Store encrypted API key for developer tier
 */
export async function storeAPIKey(
  userId: number,
  provider: string,
  encryptedKey: string
): Promise<typeof userAPIKeys.$inferSelect> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db
    .insert(userAPIKeys)
    .values({
      userId,
      provider,
      encryptedKey,
    })
    .onDuplicateKeyUpdate({
      set: { encryptedKey, updatedAt: new Date() },
    });

  const keys = await db!
    .select()
    .from(userAPIKeys)
    .where(and(eq(userAPIKeys.userId, userId), eq(userAPIKeys.provider, provider)))
    .limit(1);

  return keys[0];
}

/**
 * Get user's API keys
 */
export async function getAPIKeys(userId: number) {
  const db = await getDb();
  if (!db) return [];
  
  return await db.select().from(userAPIKeys).where(eq(userAPIKeys.userId, userId));
}

/**
 * Delete API key
 */
export async function deleteAPIKey(userId: number, provider: string): Promise<void> {
  const db = await getDb();
  if (!db) return;
  
  await db
    .delete(userAPIKeys)
    .where(and(eq(userAPIKeys.userId, userId), eq(userAPIKeys.provider, provider)));
}

/**
 * Get tier configuration
 */
export function getTierConfig(tier: "basic" | "pro" | "developer") {
  return TIER_CONFIG[tier];
}

/**
 * Get provider pricing
 */
export function getProviderPricing(provider: string) {
  const pricing = PROVIDER_PRICING[provider as keyof typeof PROVIDER_PRICING];
  return pricing || { inputCents: 0, outputCents: 0 };
}
