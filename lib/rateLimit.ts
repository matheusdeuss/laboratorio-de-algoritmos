export interface RateLimitDecision {
  readonly allowed: boolean;
  readonly remaining: number;
  readonly retryAfterSeconds: number;
}

export interface RateLimiterOptions {
  readonly windowMs: number;
  readonly maxRequests: number;
  readonly maxTrackedKeys?: number;
}

export class SlidingWindowRateLimiter {
  private readonly buckets = new Map<string, number[]>();
  private readonly windowMs: number;
  private readonly maxRequests: number;
  private readonly maxTrackedKeys: number;

  constructor(options: RateLimiterOptions) {
    this.windowMs = options.windowMs;
    this.maxRequests = options.maxRequests;
    this.maxTrackedKeys = options.maxTrackedKeys ?? 1000;
  }

  check(key: string, nowMs: number = Date.now()): RateLimitDecision {
    const cutoff = nowMs - this.windowMs;
    const existing = this.buckets.get(key) ?? [];
    const active = existing.filter((ts) => ts > cutoff);

    if (active.length >= this.maxRequests) {
      this.buckets.set(key, active);
      const oldest = active[0] ?? nowMs;
      const retryAfterMs = Math.max(1000, oldest + this.windowMs - nowMs);
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds: Math.ceil(retryAfterMs / 1000),
      };
    }

    if (!this.buckets.has(key) && this.buckets.size >= this.maxTrackedKeys) {
      this.prune(cutoff);
      if (this.buckets.size >= this.maxTrackedKeys) {
        // Evict only a non-blocked key with the fewest hits; never evict blocked keys
        let victimKey: string | null = null;
        let minCount = this.maxRequests;
        for (const [candidateKey, timestamps] of this.buckets.entries()) {
          if (timestamps.length < minCount) {
            minCount = timestamps.length;
            victimKey = candidateKey;
            if (minCount <= 1) break;
          }
        }

        if (victimKey !== null) {
          this.buckets.delete(victimKey);
        } else {
          return {
            allowed: false,
            remaining: 0,
            retryAfterSeconds: Math.ceil(this.windowMs / 1000),
          };
        }
      }
    }

    const updated = [...active, nowMs];
    this.buckets.set(key, updated);

    return {
      allowed: true,
      remaining: Math.max(0, this.maxRequests - updated.length),
      retryAfterSeconds: 0,
    };
  }

  reset(): void {
    this.buckets.clear();
  }

  private prune(cutoff: number): void {
    for (const [k, timestamps] of this.buckets.entries()) {
      const filtered = timestamps.filter((ts) => ts > cutoff);
      if (filtered.length === 0) {
        this.buckets.delete(k);
      } else {
        this.buckets.set(k, filtered);
      }
    }
  }
}
