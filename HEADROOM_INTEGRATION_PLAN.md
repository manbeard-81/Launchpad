# Headroom Integration Plan for Launchpad

**Date:** May 31, 2026  
**Status:** Planning Phase  
**Goal:** Integrate Netflix's Headroom to achieve 60-95% token compression while maintaining result quality

---

## Executive Summary

Headroom is a context compression library created by Netflix senior engineer Tejas Chopra that compresses everything an AI agent reads—tool outputs, logs, RAG chunks, files, and conversation history—before it reaches the LLM. By integrating Headroom into Launchpad, we can:

- **Reduce token usage by 60-95%** (current: 1,697 tokens → target: 170-680 tokens)
- **Cut costs by 60-95%** (current: $0.02-0.05 → target: $0.002-0.020)
- **Maintain result quality** (benchmarks show 97%+ accuracy preservation)
- **Improve latency** (less tokens = faster processing)
- **Enable more requests within free tier** (10-20x more requests possible)

---

## What is Headroom?

### Key Features

1. **Multiple Compression Algorithms**
   - **SmartCrusher** — Universal JSON compression (arrays, nested objects, mixed types)
   - **CodeCompressor** — AST-aware compression for Python, JS, Go, Rust, Java, C++
   - **Kompress-base** — Custom HuggingFace model trained on agentic traces
   - **Image compression** — 40-90% reduction via trained ML router
   - **CacheAligner** — Stabilizes prefixes for KV cache hits

2. **Deployment Options**
   - **Library** — `compress(messages)` inline in any app
   - **Proxy** — `headroom proxy --port 8787` (zero code changes)
   - **MCP Server** — `headroom_compress`, `headroom_retrieve` tools
   - **Agent wrap** — Direct integration with Claude, Codex, Cursor, etc.

3. **Reversible Compression (CCR)**
   - Originals never deleted, stored locally
   - LLM can request full data via `headroom_retrieve` tool
   - Safe aggressive compression with on-demand retrieval

4. **Cross-Agent Memory**
   - Shared context across Claude, Gemini, etc.
   - Auto-dedup of redundant information
   - Persistent memory across sessions

### Real-World Savings

| Workload | Before | After | Savings |
|----------|--------|-------|---------|
| Code search (100 results) | 17,765 | 1,408 | **92%** |
| SRE incident debugging | 65,694 | 5,118 | **92%** |
| GitHub issue triage | 54,174 | 14,761 | **73%** |
| Codebase exploration | 78,502 | 41,254 | **47%** |

### Accuracy Preserved

| Benchmark | Baseline | Headroom | Delta |
|-----------|----------|----------|-------|
| GSM8K (Math) | 0.870 | 0.870 | ±0.000 |
| TruthfulQA (Factual) | 0.530 | 0.560 | +0.030 |
| SQuAD v2 (QA) | — | 97% | 19% compression |
| BFCL (Tools) | — | 97% | 32% compression |

---

## Launchpad Integration Strategy

### Phase 1: Library Integration (Week 1)

**Approach:** Use Headroom as a Python library in the backend gateway

**Implementation:**
```python
# server/_core/headroomCompressor.ts → headroomCompressor.py
from headroom import compress

async def compress_prompt(messages: List[Dict], model: str = "claude-3-sonnet"):
    """Compress messages before sending to LLM"""
    compressed = await compress(messages, model=model)
    return {
        "original_tokens": count_tokens(messages),
        "compressed_tokens": count_tokens(compressed),
        "savings_percent": (1 - len(compressed) / len(messages)) * 100,
        "messages": compressed
    }
```

**Integration Points:**
- Wrap `llmGateway.ts` calls with compression
- Compress enhanced prompts before routing to providers
- Track compression metrics for analytics

**Expected Results:**
- 60-90% token reduction on prompt enhancement
- 60-95% token reduction on tool outputs
- Maintain result quality (97%+ accuracy)

### Phase 2: Proxy Integration (Week 2)

**Approach:** Deploy Headroom as a proxy between Launchpad and LLM providers

**Architecture:**
```
Launchpad App
    ↓
Backend Gateway (llmGateway.ts)
    ↓
Headroom Proxy (port 8787)
    ├─ ContentRouter
    ├─ SmartCrusher (JSON)
    ├─ CodeCompressor (AST)
    └─ Kompress-base (text)
    ↓
LLM Providers (Perplexity, Groq, Mistral, etc.)
```

**Benefits:**
- Zero code changes to existing LLM calls
- Transparent compression at network boundary
- Works with all providers automatically
- Easier to enable/disable per request

**Implementation:**
```bash
# Start Headroom proxy
headroom proxy --port 8787 --model claude-3-sonnet

# Update gateway to route through proxy
LLM_PROXY_URL=http://localhost:8787
```

### Phase 3: MCP Server Integration (Week 3)

**Approach:** Use Headroom as an MCP server for reversible compression

**Tools Exposed:**
- `headroom_compress` — Compress any content
- `headroom_retrieve` — Retrieve original data on demand
- `headroom_stats` — Get compression statistics

**Benefits:**
- LLM can request full data if needed
- Safe aggressive compression (CCR)
- Transparent to LLM (just another tool)

**Implementation:**
```python
# server/_core/headroomMCP.py
from headroom import HeadroomMCPServer

server = HeadroomMCPServer()
server.register_tool("headroom_compress")
server.register_tool("headroom_retrieve")
server.register_tool("headroom_stats")
```

### Phase 4: Analytics & Monitoring (Week 4)

**Track:**
- Compression ratio per request
- Token savings per provider
- Cost savings per day/week/month
- Quality metrics (accuracy, latency)
- Fallback frequency (if LLM needs original data)

**Dashboard:**
- Real-time compression metrics
- Cost comparison (with/without Headroom)
- Provider efficiency rankings
- User impact analysis

---

## Integration Implementation

### Step 1: Install Headroom

```bash
cd /home/ubuntu/prompt-leverager

# Install Python dependencies
pip install headroom-ai[all]

# Verify installation
headroom --version
```

### Step 2: Create Headroom Compressor Service

**File:** `server/_core/headroomCompressor.ts` (Python wrapper)

```python
# server/_core/headroomCompressor.py
from headroom import compress, HeadroomConfig
from typing import List, Dict, Any
import json

class HeadroomCompressor:
    def __init__(self, model: str = "claude-3-sonnet"):
        self.model = model
        self.config = HeadroomConfig(
            model=model,
            aggressive=True,  # 60-95% compression
            reversible=True,  # Keep originals for retrieval
            cache_align=True  # Optimize for KV cache hits
        )
    
    async def compress_prompt(self, messages: List[Dict]) -> Dict[str, Any]:
        """Compress messages before sending to LLM"""
        original_tokens = self._count_tokens(messages)
        
        compressed = await compress(
            messages,
            config=self.config
        )
        
        compressed_tokens = self._count_tokens(compressed)
        savings = (1 - compressed_tokens / original_tokens) * 100
        
        return {
            "original_tokens": original_tokens,
            "compressed_tokens": compressed_tokens,
            "savings_percent": round(savings, 2),
            "messages": compressed,
            "retrieval_tool": "headroom_retrieve"  # For CCR
        }
    
    def _count_tokens(self, messages: List[Dict]) -> int:
        """Estimate token count"""
        text = json.dumps(messages)
        return len(text) // 4  # Rough estimate: 1 token ≈ 4 chars
```

### Step 3: Update LLM Gateway

**File:** `server/_core/llmGateway.ts` (updated)

```typescript
import { HeadroomCompressor } from './headroomCompressor.py';

export class LLMGateway {
  private headroom: HeadroomCompressor;
  
  constructor() {
    this.headroom = new HeadroomCompressor('claude-3-sonnet');
  }
  
  async executePrompt(
    enhancedPrompt: string,
    taskType: string,
    provider: string
  ): Promise<LLMResponse> {
    // 1. Prepare messages
    const messages = [{ role: 'user', content: enhancedPrompt }];
    
    // 2. Compress with Headroom
    const compressed = await this.headroom.compress_prompt(messages);
    
    // 3. Log compression metrics
    console.log(`
      Compression Metrics:
      - Original: ${compressed.original_tokens} tokens
      - Compressed: ${compressed.compressed_tokens} tokens
      - Savings: ${compressed.savings_percent}%
    `);
    
    // 4. Route to provider with compressed prompt
    const response = await this.routeToProvider(
      provider,
      compressed.messages,
      taskType
    );
    
    // 5. Return with metadata
    return {
      ...response,
      compression: {
        original_tokens: compressed.original_tokens,
        compressed_tokens: compressed.compressed_tokens,
        savings_percent: compressed.savings_percent
      }
    };
  }
}
```

### Step 4: Update Frontend to Display Compression

**File:** `app/results.tsx` (updated)

```tsx
// Display compression metrics in results screen
<View className="bg-surface rounded-lg p-4 mb-4">
  <Text className="text-sm font-semibold text-foreground mb-2">
    Compression Metrics
  </Text>
  <View className="gap-2">
    <View className="flex-row justify-between">
      <Text className="text-xs text-muted">Original Tokens:</Text>
      <Text className="text-xs font-mono text-foreground">
        {result.compression.original_tokens}
      </Text>
    </View>
    <View className="flex-row justify-between">
      <Text className="text-xs text-muted">Compressed Tokens:</Text>
      <Text className="text-xs font-mono text-foreground">
        {result.compression.compressed_tokens}
      </Text>
    </View>
    <View className="flex-row justify-between">
      <Text className="text-xs text-muted">Savings:</Text>
      <Text className="text-xs font-mono text-success">
        {result.compression.savings_percent}%
      </Text>
    </View>
  </View>
</View>
```

### Step 5: Add Headroom Settings

**File:** `app/settings.tsx` (updated)

```tsx
// Add Headroom toggle in Settings
<View className="gap-4">
  <Text className="text-lg font-semibold text-foreground">
    Token Compression
  </Text>
  
  <View className="bg-surface rounded-lg p-4 gap-3">
    <View className="flex-row justify-between items-center">
      <Text className="text-sm text-foreground">Enable Headroom</Text>
      <Switch
        value={headroomEnabled}
        onValueChange={setHeadroomEnabled}
      />
    </View>
    
    <Text className="text-xs text-muted">
      Headroom compresses prompts by 60-95%, reducing costs and improving speed.
    </Text>
    
    {headroomEnabled && (
      <View className="gap-2 pt-2 border-t border-border">
        <View className="flex-row justify-between">
          <Text className="text-xs text-muted">Compression Mode:</Text>
          <Picker
            selectedValue={compressionMode}
            onValueChange={setCompressionMode}
          >
            <Picker.Item label="Aggressive (90%)" value="aggressive" />
            <Picker.Item label="Balanced (70%)" value="balanced" />
            <Picker.Item label="Conservative (50%)" value="conservative" />
          </Picker>
        </View>
      </View>
    )}
  </View>
</View>
```

---

## Expected Impact

### Token Usage Reduction

**Current Scenario:** AI news summary request
- Original tokens: 1,697
- With Headroom (70% compression): **509 tokens** (70% savings)
- With Headroom (90% compression): **170 tokens** (90% savings)

**Cost Impact:**
- Current: $0.02-0.05 per request
- With Headroom (70%): $0.006-0.015 per request
- With Headroom (90%): $0.002-0.005 per request

### Monthly Impact (10 requests/day)

**Without Headroom:**
- Requests/month: 300
- Tokens/month: 509,100
- Cost/month: $6-15

**With Headroom (70% compression):**
- Requests/month: 300
- Tokens/month: 152,700
- Cost/month: $1.80-4.50
- **Savings: $4.20-10.50/month**

**With Headroom (90% compression):**
- Requests/month: 300
- Tokens/month: 51,000
- Cost/month: $0.60-1.50
- **Savings: $5.40-13.50/month**

### Free Tier Capacity

**Current:**
- Free tier quota: ~1,000-2,000 requests/month
- At 10 requests/day: 300 requests/month (15% of quota)

**With Headroom (70%):**
- Same quota, 70% fewer tokens
- Can handle 1,000+ requests/month (50% of quota)
- **3.3x more requests possible**

**With Headroom (90%):**
- Same quota, 90% fewer tokens
- Can handle 3,000+ requests/month (150% of quota)
- **10x more requests possible**

---

## Quality Assurance

### Benchmarks to Validate

1. **Accuracy Tests**
   - Run existing test suite with Headroom enabled
   - Verify 97%+ accuracy preservation
   - Compare results with/without compression

2. **Latency Tests**
   - Measure compression overhead (~100-200ms)
   - Measure total latency improvement
   - Expected: 2.8s → 2.0s (28% faster due to fewer tokens)

3. **Fallback Tests**
   - Verify CCR retrieval works if LLM needs original data
   - Test on edge cases where compression might lose info
   - Ensure graceful degradation

4. **Provider Tests**
   - Test with all providers (Perplexity, Groq, Mistral, etc.)
   - Verify fallback routing still works
   - Test rate limit handling

---

## Implementation Timeline

| Phase | Week | Tasks | Deliverable |
|-------|------|-------|-------------|
| 1 | Week 1 | Install Headroom, create compressor service, integrate with gateway | Working compression with metrics |
| 2 | Week 2 | Deploy proxy, update frontend, add settings UI | Transparent compression layer |
| 3 | Week 3 | Implement MCP server, add retrieval tool, test CCR | Reversible compression |
| 4 | Week 4 | Analytics dashboard, monitoring, documentation | Full observability |

---

## Risks & Mitigations

| Risk | Impact | Mitigation |
|------|--------|-----------|
| Compression loses critical info | Low quality results | Use CCR (reversible), test on benchmarks |
| Compression adds latency | Slower responses | Headroom overhead is ~100-200ms, net gain from fewer tokens |
| Provider incompatibility | Requests fail | Test with all providers, use proxy mode if needed |
| User confusion | Support burden | Clear UI explanation, toggle to disable |
| Aggressive compression breaks edge cases | Errors on some requests | Conservative mode default, user can adjust |

---

## Success Metrics

### Quantitative
- ✅ Achieve 60-95% token compression
- ✅ Maintain 97%+ result accuracy
- ✅ Reduce latency by 20-30%
- ✅ Enable 3-10x more requests within free tier
- ✅ Reduce cost per request by 60-95%

### Qualitative
- ✅ Users understand compression trade-offs
- ✅ Easy to enable/disable
- ✅ Transparent metrics visible in UI
- ✅ No degradation in result quality

---

## Next Steps

1. **Immediate (Today)**
   - Install Headroom library
   - Create test script to validate compression
   - Measure baseline metrics

2. **This Week**
   - Implement Phase 1 (library integration)
   - Update gateway with compression
   - Run benchmark tests

3. **Next Week**
   - Implement Phase 2 (proxy integration)
   - Update frontend UI
   - Deploy to staging

4. **Following Week**
   - Implement Phase 3 (MCP server)
   - Add analytics dashboard
   - Full production testing

---

## References

- **GitHub:** https://github.com/chopratejas/headroom
- **Docs:** https://headroom-docs.vercel.app/docs
- **Model:** https://huggingface.co/chopratejas/kompress-base
- **Discord:** https://discord.gg/yRmaUNpsPJ
- **Leaderboard:** https://headroomlabs.ai/dashboard

---

**Document Version:** 1.0  
**Status:** Ready for Implementation  
**Author:** Manus Agent  
**Date:** May 31, 2026
