# Launchpad Monetization & Cost Control Strategy

**Date:** May 31, 2026  
**Status:** Planning Phase  
**Goal:** Implement flexible billing models while protecting backend costs

---

## Executive Summary

You're facing a critical business decision: backend-managed APIs create unlimited liability without cost controls. This document outlines a **dual-tier monetization model** that:

1. **Protects your backend costs** with strict quotas, rate limits, and cost caps
2. **Offers users two flexible options:**
   - **Monthly Subscription** ($4.99-9.99/month) — Casual users with backend-managed APIs
   - **One-Time Developer License** ($29.99-49.99) — Developers with their own API keys
3. **Eliminates financial risk** through per-user cost caps and automatic enforcement

---

## The Problem

### Current Architecture Risk

```
User → Launchpad App → Backend Gateway → LLM APIs (Gemini, Groq, etc.)
                          ↑
                    You pay for ALL requests
                    No cost limits
                    No usage caps
                    Unlimited liability
```

**Scenarios that could bankrupt you:**

1. **Bot/Scraper Attack:** 10,000 requests/day × $0.05/request = $500/day = $15,000/month
2. **Viral Success:** 100,000 users × 100 requests/month × $0.05 = $500,000/month
3. **Accidental Loop:** User's code runs in a loop, 1M requests in 1 hour = $50,000
4. **Malicious User:** Intentionally abuse free tier to drain your budget

### Why This Matters

- **Headroom reduces costs 60-95%**, but doesn't eliminate risk
- **Free tier optimization** helps, but determined users can still exceed limits
- **Rate limiting alone** isn't enough—need financial enforcement
- **You need predictable costs** to run a sustainable business

---

## Solution: Dual-Tier Monetization Model

### Tier 1: Monthly Subscription (Backend-Managed APIs)

**Target:** Casual users, students, small teams

**Pricing:**
- **Basic:** $2.99/month
  - 100 requests/month
  - 50,000 tokens/month
  - 1 request/minute rate limit
  - Free-tier optimized providers (Groq, Mistral)
  - Headroom compression enabled (60-90% savings)

- **Pro:** $4.99/month
  - 500 requests/month
  - 250,000 tokens/month
  - 5 requests/minute rate limit
  - All providers (Perplexity, Claude, Gemini)
  - Priority fallback routing
  - Advanced analytics

**Cost to You (per user):**
- Basic: ~$0.50/month in API costs (Headroom reduces to $0.15-0.25)
- Pro: ~$2.50/month in API costs (Headroom reduces to $0.75-1.25)
- **Profit margin:** 75-85%

**Revenue Model:**
- 100 Basic users = $299/month revenue, ~$20-25 API cost
- 50 Pro users = $250/month revenue, ~$40-60 API cost
- **Total:** $549/month revenue, ~$60-85 API cost = **$464-489 profit**

### Tier 2: One-Time Developer License (User-Provided APIs)

**Target:** Developers, power users, enterprises

**Pricing:**
- **Developer License:** $14.99 (one-time)
  - Unlimited requests
  - Unlimited tokens
  - Use your own API keys (Gemini, OpenAI, Anthropic, etc.)
  - No rate limits
  - Advanced features (custom templates, analytics, webhooks)
  - Lifetime updates

**Cost to You:**
- **$0** — User provides their own API keys
- You only pay for Launchpad infrastructure (~$10-20/month per active user)
- **Profit:** 100% (after infrastructure costs)

**Revenue Model:**
- 20 Developer licenses = $300 revenue, ~$200-400 infrastructure cost
- **Total:** $300 revenue, $200-400 cost = **$0-100 profit** (or break-even)

---

## Cost Control Architecture

### 1. Per-User Cost Caps

```typescript
interface UserQuota {
  tier: 'basic' | 'pro' | 'developer';
  monthlyTokenLimit: number;
  monthlyRequestLimit: number;
  costCap: number;  // Max $ per month
  currentTokens: number;
  currentRequests: number;
  currentCost: number;
  resetDate: Date;
}

// Example
const basicUser: UserQuota = {
  tier: 'basic',
  monthlyTokenLimit: 50_000,
  monthlyRequestLimit: 100,
  costCap: 5.00,  // Max $5/month
  currentTokens: 45_000,
  currentRequests: 95,
  currentCost: 4.50,
  resetDate: new Date('2026-06-30')
};
```

### 2. Real-Time Cost Tracking

**Before each request:**
```typescript
async function checkCostLimit(userId: string): Promise<boolean> {
  const user = await getUser(userId);
  const quota = await getQuota(userId);
  
  // Estimate cost of next request
  const estimatedCost = estimateRequestCost(user.lastPromptLength);
  
  // Check if request would exceed cap
  if (quota.currentCost + estimatedCost > quota.costCap) {
    return false;  // Block request
  }
  
  return true;  // Allow request
}
```

### 3. Hard Limits & Enforcement

**Rate Limiting:**
- Basic: 1 request/minute (60 requests/hour)
- Pro: 5 requests/minute (300 requests/hour)
- Developer: Unlimited

**Token Limiting:**
- Monthly reset on billing date
- Hard block when limit reached
- Clear warning at 80% usage

**Cost Limiting:**
- Hard block when cost cap reached
- Prevents overage charges
- User must wait for monthly reset or upgrade

### 4. Monitoring & Alerts

**Backend Monitoring:**
```typescript
// Alert if user approaching limits
if (quota.currentCost > quota.costCap * 0.8) {
  await sendAlert(userId, `You're at 80% of your monthly limit`);
}

// Alert if unusual activity detected
if (requestsPerHour > quota.monthlyRequestLimit / 30 / 24 * 10) {
  await flagForReview(userId);  // Potential abuse
}

// Alert if cost spike detected
if (estimatedMonthlySpend > quota.costCap * 2) {
  await notifyAdmin(`Potential cost spike for user ${userId}`);
}
```

### 5. Abuse Prevention

**Mechanisms:**
1. **Rate limiting** — Prevent request floods
2. **Cost caps** — Hard financial limit per user
3. **Anomaly detection** — Flag unusual patterns
4. **IP blocking** — Block known bad actors
5. **CAPTCHA** — On signup and suspicious activity
6. **Email verification** — Prevent throwaway accounts
7. **Payment verification** — Stripe fraud detection

---

## Implementation Plan

### Phase 1: Database Schema (Week 1)

```typescript
// User subscription table
interface UserSubscription {
  userId: string;
  tier: 'basic' | 'pro' | 'developer';
  status: 'active' | 'paused' | 'cancelled';
  stripeCustomerId: string;
  stripeSubscriptionId?: string;  // For monthly tiers
  createdAt: Date;
  renewalDate?: Date;
  cancelledAt?: Date;
}

// User quota table
interface UserQuota {
  userId: string;
  tier: 'basic' | 'pro' | 'developer';
  monthlyTokenLimit: number;
  monthlyRequestLimit: number;
  costCap: number;
  currentTokens: number;
  currentRequests: number;
  currentCost: number;
  resetDate: Date;
}

// Usage tracking table
interface UsageLog {
  userId: string;
  requestId: string;
  timestamp: Date;
  provider: string;
  tokens: number;
  estimatedCost: number;
  status: 'success' | 'blocked' | 'failed';
  reason?: string;  // Why blocked if applicable
}

// API key storage (for developer tier)
interface UserAPIKey {
  userId: string;
  provider: string;  // 'gemini', 'openai', 'anthropic', etc.
  encryptedKey: string;  // Encrypted with user's password
  createdAt: Date;
  lastUsed?: Date;
}
```

### Phase 2: Billing Integration (Week 2)

**Stripe Integration:**
```typescript
// Create subscription
async function createSubscription(
  userId: string,
  tier: 'basic' | 'pro'
): Promise<string> {
  const user = await getUser(userId);
  
  const subscription = await stripe.subscriptions.create({
    customer: user.stripeCustomerId,
    items: [
      {
        price: tier === 'basic' ? BASIC_PRICE_ID : PRO_PRICE_ID
      }
    ],
    payment_behavior: 'default_incomplete',
    expand: ['latest_invoice.payment_intent']
  });
  
  await updateUserSubscription(userId, {
    tier,
    stripeSubscriptionId: subscription.id,
    status: 'active'
  });
  
  return subscription.id;
}

// Handle webhook for subscription events
app.post('/webhooks/stripe', async (req, res) => {
  const event = req.body;
  
  switch (event.type) {
    case 'customer.subscription.updated':
      await handleSubscriptionUpdate(event.data.object);
      break;
    case 'customer.subscription.deleted':
      await handleSubscriptionCancelled(event.data.object);
      break;
    case 'invoice.payment_failed':
      await handlePaymentFailed(event.data.object);
      break;
  }
  
  res.json({ received: true });
});
```

### Phase 3: Cost Control Enforcement (Week 3)

```typescript
// Main request handler with cost checks
async function executePromptWithCostControl(
  userId: string,
  enhancedPrompt: string,
  taskType: string
): Promise<LLMResponse> {
  // 1. Check if user can make request
  const canRequest = await checkCostLimit(userId);
  if (!canRequest) {
    throw new Error('Monthly limit reached. Upgrade or wait for reset.');
  }
  
  // 2. Get user's subscription
  const subscription = await getUserSubscription(userId);
  
  // 3. Route to appropriate provider based on tier
  const provider = selectProvider(subscription.tier, taskType);
  
  // 4. Compress with Headroom
  const compressed = await headroomCompressor.compress(enhancedPrompt);
  
  // 5. Execute request
  const response = await llmGateway.execute(provider, compressed);
  
  // 6. Calculate actual cost
  const actualCost = calculateCost(
    provider,
    compressed.tokens,
    response.tokens
  );
  
  // 7. Update usage tracking
  await updateUsageLog(userId, {
    requestId: response.id,
    tokens: compressed.tokens + response.tokens,
    estimatedCost: actualCost,
    status: 'success'
  });
  
  // 8. Update quota
  await updateQuota(userId, {
    currentTokens: quota.currentTokens + compressed.tokens + response.tokens,
    currentRequests: quota.currentRequests + 1,
    currentCost: quota.currentCost + actualCost
  });
  
  return response;
}
```

### Phase 4: UI Implementation (Week 4)

**New Screens:**

1. **Pricing Screen** (before login)
   - Show Basic ($4.99/month) vs Pro ($9.99/month) vs Developer ($29.99)
   - Feature comparison table
   - CTA buttons to sign up

2. **Subscription Management Screen** (in Settings)
   - Current tier display
   - Usage progress bars (tokens, requests, cost)
   - Upgrade/downgrade buttons
   - Billing history
   - Cancel subscription option

3. **API Key Management Screen** (for Developer tier)
   - Add/edit/delete API keys per provider
   - Test connection button
   - Last used timestamp
   - Encryption notice

4. **Usage Analytics Screen**
   - Daily/weekly/monthly usage charts
   - Cost breakdown by provider
   - Savings from Headroom
   - Projected monthly cost

---

## Frontend Implementation

### Pricing Screen

```tsx
// app/pricing.tsx
export default function PricingScreen() {
  const [selectedTier, setSelectedTier] = useState<'basic' | 'pro' | 'developer'>();
  
  const tiers = [
  {
    name: 'Basic',
    price: '$2.99',
    period: '/month',
    features: [
      '100 requests/month',
      '50,000 tokens/month',
      '1 request/minute',
      'Free-tier providers',
      'Headroom compression'
    ],
    cta: 'Start Free Trial'
  },
  {
    name: 'Pro',
    price: '$4.99',
    period: '/month',
    features: [
      '500 requests/month',
      '250,000 tokens/month',
      '5 requests/minute',
      'All providers',
      'Priority routing',
      'Advanced analytics'
    ],
    cta: 'Upgrade to Pro',
    highlighted: true
  },
  {
    name: 'Developer',
    price: '$14.99',
    period: 'one-time',
      features: [
        'Unlimited requests',
        'Unlimited tokens',
        'Your own API keys',
        'No rate limits',
        'Custom templates',
        'Lifetime updates'
      ],
      cta: 'Buy Developer License'
    }
  ];
  
  return (
    <ScreenContainer className="p-4">
      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <View className="gap-4">
          <Text className="text-3xl font-bold text-foreground text-center">
            Choose Your Plan
          </Text>
          
          {tiers.map((tier) => (
            <PricingCard
              key={tier.name}
              tier={tier}
              selected={selectedTier === tier.name.toLowerCase()}
              onSelect={() => setSelectedTier(tier.name.toLowerCase() as any)}
            />
          ))}
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
```

### Subscription Management Screen

```tsx
// app/subscription-management.tsx
export default function SubscriptionManagementScreen() {
  const [subscription, setSubscription] = useState<UserSubscription>();
  const [quota, setQuota] = useState<UserQuota>();
  
  useEffect(() => {
    loadSubscription();
  }, []);
  
  return (
    <ScreenContainer className="p-4">
      <ScrollView>
        <View className="gap-4">
          {/* Current Tier */}
          <View className="bg-surface rounded-lg p-4">
            <Text className="text-sm text-muted mb-2">Current Plan</Text>
            <Text className="text-2xl font-bold text-foreground">
              {subscription?.tier === 'basic' && 'Basic - $2.99/month'}
              {subscription?.tier === 'pro' && 'Pro - $4.99/month'}
              {subscription?.tier === 'developer' && 'Developer - $14.99 (one-time)'}
            </Text>
          </View>
          
          {/* Usage Progress */}
          <View className="bg-surface rounded-lg p-4 gap-3">
            <Text className="text-sm font-semibold text-foreground">
              Monthly Usage
            </Text>
            
            {/* Requests */}
            <View className="gap-1">
              <View className="flex-row justify-between">
                <Text className="text-xs text-muted">Requests</Text>
                <Text className="text-xs font-mono text-foreground">
                  {quota?.currentRequests} / {quota?.monthlyRequestLimit}
                </Text>
              </View>
              <ProgressBar
                value={quota?.currentRequests / quota?.monthlyRequestLimit}
                color={getProgressColor(quota?.currentRequests / quota?.monthlyRequestLimit)}
              />
            </View>
            
            {/* Tokens */}
            <View className="gap-1">
              <View className="flex-row justify-between">
                <Text className="text-xs text-muted">Tokens</Text>
                <Text className="text-xs font-mono text-foreground">
                  {quota?.currentTokens} / {quota?.monthlyTokenLimit}
                </Text>
              </View>
              <ProgressBar
                value={quota?.currentTokens / quota?.monthlyTokenLimit}
                color={getProgressColor(quota?.currentTokens / quota?.monthlyTokenLimit)}
              />
            </View>
            
            {/* Cost */}
            <View className="gap-1">
              <View className="flex-row justify-between">
                <Text className="text-xs text-muted">Cost</Text>
                <Text className="text-xs font-mono text-foreground">
                  ${quota?.currentCost.toFixed(2)} / ${quota?.costCap.toFixed(2)}
                </Text>
              </View>
              <ProgressBar
                value={quota?.currentCost / quota?.costCap}
                color={getProgressColor(quota?.currentCost / quota?.costCap)}
              />
            </View>
          </View>
          
          {/* Upgrade/Downgrade */}
          <Pressable className="bg-primary rounded-lg p-4">
            <Text className="text-center text-white font-semibold">
              {subscription?.tier === 'basic' ? 'Upgrade to Pro' : 'Manage Subscription'}
            </Text>
          </Pressable>
          
          {/* Billing History */}
          <View className="bg-surface rounded-lg p-4">
            <Text className="text-sm font-semibold text-foreground mb-3">
              Billing History
            </Text>
            {/* List invoices */}
          </View>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
```

---

## Financial Projections

### Break-Even Analysis

**Fixed Costs (per month):**
- Server infrastructure: $50
- Database: $20
- Monitoring/logging: $10
- Stripe fees: ~2.9% + $0.30 per transaction
- **Total:** ~$80/month

**Variable Costs (per user):**
- API costs (with Headroom): $0.15-1.25/month
- Infrastructure per user: $0.10/month
- **Total:** $0.25-1.35/month

**Revenue per User:**
- Basic: $2.99/month
- Pro: $4.99/month
- Developer: $14.99 (one-time, amortized)

**Break-Even Point:**
- Need ~35 Basic users ($105/month) OR
- Need ~20 Pro users ($100/month) OR
- Need ~10 Developer licenses ($150/month)

**Profit Margins:**
- Basic: 75-85% margin ($2.24-2.84 profit per user/month)
- Pro: 75-85% margin ($3.74-4.24 profit per user/month)
- Developer: 90%+ margin ($12-14.99 profit per license)

### Growth Scenarios

**Conservative (Year 1):**
- 150 Basic users = $449/month
- 75 Pro users = $375/month
- 15 Developer licenses = $225/month
- **Total Revenue:** $1,049/month = $12,588/year
- **API Costs:** ~$100/month
- **Profit:** $949/month = $11,388/year

**Moderate (Year 2):**
- 750 Basic users = $2,243/month
- 300 Pro users = $1,497/month
- 75 Developer licenses = $1,125/month
- **Total Revenue:** $4,865/month = $58,380/year
- **API Costs:** ~$400/month
- **Profit:** $4,465/month = $53,580/year

**Aggressive (Year 3):**
- 3,000 Basic users = $8,970/month
- 1,500 Pro users = $7,485/month
- 300 Developer licenses = $4,500/month
- **Total Revenue:** $20,955/month = $251,460/year
- **API Costs:** ~$1,500/month
- **Profit:** $19,455/month = $233,460/year

---

## Risk Mitigation

### What Could Go Wrong?

| Risk | Probability | Impact | Mitigation |
|------|-------------|--------|-----------|
| User abuse (bot attacks) | High | High | Rate limiting, cost caps, IP blocking |
| Chargeback fraud | Medium | Medium | Stripe fraud detection, email verification |
| API provider rate limits | High | Medium | Fallback routing, queue system |
| Free tier abuse | High | High | Cost caps, anomaly detection |
| Payment processing failure | Low | Medium | Retry logic, manual intervention |
| Competitor undercutting | Medium | Low | Focus on quality, not price |

### Safeguards

1. **Cost Caps** — Hard limit per user prevents runaway costs
2. **Rate Limiting** — Prevents request floods
3. **Monitoring** — Alert on unusual activity
4. **Fraud Detection** — Stripe + custom anomaly detection
5. **Backup Providers** — Fallback routing prevents single provider failure
6. **Usage Alerts** — Notify users before limits reached

---

## Implementation Roadmap

### Week 1: Database & Schema
- [ ] Create subscription tables
- [ ] Create quota tables
- [ ] Create usage logging tables
- [ ] Create API key storage

### Week 2: Billing Integration
- [ ] Integrate Stripe SDK
- [ ] Implement subscription creation
- [ ] Implement webhook handlers
- [ ] Test payment flow

### Week 3: Cost Control
- [ ] Implement cost checking
- [ ] Implement quota enforcement
- [ ] Implement rate limiting
- [ ] Implement anomaly detection

### Week 4: UI & Frontend
- [ ] Build pricing screen
- [ ] Build subscription management
- [ ] Build API key management
- [ ] Build usage analytics

### Week 5: Testing & Deployment
- [ ] End-to-end testing
- [ ] Load testing
- [ ] Security audit
- [ ] Production deployment

---

## Conclusion

This dual-tier monetization model:

✅ **Protects your backend costs** with hard limits and enforcement  
✅ **Offers flexible user options** (subscription or one-time)  
✅ **Eliminates financial risk** through cost caps  
✅ **Provides clear revenue** from day one  
✅ **Scales sustainably** as user base grows  
✅ **Maintains profitability** with 80-95% margins  

**Next Steps:**
1. Decide on pricing ($4.99 vs $9.99 vs $29.99)
2. Set up Stripe account and products
3. Implement database schema
4. Integrate billing system
5. Build UI screens
6. Deploy to production

---

**Document Version:** 1.0  
**Status:** Ready for Implementation  
**Author:** Manus Agent  
**Date:** May 31, 2026
