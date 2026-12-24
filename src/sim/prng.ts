/**
 * Deterministic seeded PRNG (Mulberry32) so every campaign seed replays identically.
 * Pure, dependency-free, and safe across JS runtimes.
 */
export interface SeededRng {
  readonly state: number;
  nextFloat(): number;
  nextInt(minInclusive: number, maxInclusive: number): number;
  chance(probability: number): boolean;
  pick<T>(items: readonly T[]): T | undefined;
}

export function normalizeSeed(seed: number | string): number {
  if (typeof seed === 'number' && Number.isFinite(seed)) {
    return (Math.floor(seed) >>> 0) || 1337;
  }
  const str = String(seed);
  let hash = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  return hash || 1337;
}

/**
 * Pure functional step: returns next uint32 state and float in [0, 1).
 */
export function nextRngStep(state: number): { nextState: number; value: number } {
  let t = (state + 0x6d2b79f5) >>> 0;
  const nextState = t;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return { nextState, value };
}

export function createRng(seed: number | string): SeededRng {
  let current = normalizeSeed(seed);
  return {
    get state() {
      return current;
    },
    nextFloat() {
      const step = nextRngStep(current);
      current = step.nextState;
      return step.value;
    },
    nextInt(minInclusive: number, maxInclusive: number) {
      const lo = Math.ceil(minInclusive);
      const hi = Math.floor(maxInclusive);
      if (hi <= lo) return lo;
      const step = nextRngStep(current);
      current = step.nextState;
      return lo + Math.floor(step.value * (hi - lo + 1));
    },
    chance(probability: number) {
      const p = Math.max(0, Math.min(1, probability));
      const step = nextRngStep(current);
      current = step.nextState;
      return step.value < p;
    },
    pick<T>(items: readonly T[]): T | undefined {
      if (items.length === 0) return undefined;
      const step = nextRngStep(current);
      current = step.nextState;
      const idx = Math.floor(step.value * items.length);
      return items[idx];
    },
  };
}
