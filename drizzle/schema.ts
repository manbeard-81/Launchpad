import { int, mysqlEnum, mysqlTable, text, timestamp, varchar } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * User subscription table - tracks billing tier and status
 */
export const userSubscriptions = mysqlTable("userSubscriptions", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  tier: mysqlEnum("tier", ["basic", "pro", "developer"]).notNull(),
  status: mysqlEnum("status", ["active", "paused", "cancelled"]).default("active").notNull(),
  stripeCustomerId: varchar("stripeCustomerId", { length: 255 }),
  stripeSubscriptionId: varchar("stripeSubscriptionId", { length: 255 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  renewalDate: timestamp("renewalDate"),
  cancelledAt: timestamp("cancelledAt"),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type UserSubscription = typeof userSubscriptions.$inferSelect;
export type InsertUserSubscription = typeof userSubscriptions.$inferInsert;

/**
 * User quota table - tracks monthly limits and current usage
 */
export const userQuotas = mysqlTable("userQuotas", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  tier: mysqlEnum("tier", ["basic", "pro", "developer"]).notNull(),
  monthlyTokenLimit: int("monthlyTokenLimit").notNull(),
  monthlyRequestLimit: int("monthlyRequestLimit").notNull(),
  costCap: int("costCap").notNull(), // Stored in cents to avoid float precision issues
  currentTokens: int("currentTokens").default(0).notNull(),
  currentRequests: int("currentRequests").default(0).notNull(),
  currentCost: int("currentCost").default(0).notNull(), // Stored in cents
  resetDate: timestamp("resetDate").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type UserQuota = typeof userQuotas.$inferSelect;
export type InsertUserQuota = typeof userQuotas.$inferInsert;

/**
 * Usage log table - tracks every request for analytics and debugging
 */
export const usageLogs = mysqlTable("usageLogs", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  requestId: varchar("requestId", { length: 255 }).notNull().unique(),
  provider: varchar("provider", { length: 64 }).notNull(), // 'gemini', 'groq', 'mistral', etc.
  taskType: varchar("taskType", { length: 64 }).notNull(), // 'image', 'code', 'research', etc.
  inputTokens: int("inputTokens").notNull(),
  outputTokens: int("outputTokens").notNull(),
  estimatedCost: int("estimatedCost").notNull(), // Stored in cents
  status: mysqlEnum("status", ["success", "blocked", "failed"]).notNull(),
  reason: varchar("reason", { length: 255 }), // Why blocked/failed if applicable
  timestamp: timestamp("timestamp").defaultNow().notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type UsageLog = typeof usageLogs.$inferSelect;
export type InsertUsageLog = typeof usageLogs.$inferInsert;

/**
 * User API keys table - stores encrypted API keys for developer tier
 */
export const userAPIKeys = mysqlTable("userAPIKeys", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  provider: varchar("provider", { length: 64 }).notNull(), // 'gemini', 'openai', 'anthropic', etc.
  encryptedKey: text("encryptedKey").notNull(), // Encrypted with user's password
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  lastUsed: timestamp("lastUsed"),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type UserAPIKey = typeof userAPIKeys.$inferSelect;
export type InsertUserAPIKey = typeof userAPIKeys.$inferInsert;
