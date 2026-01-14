import type { Token } from "./tokenize";

// Small, pragmatic stopword list (English) for v1.
const STOPWORDS = new Set([
  "a",
  "an",
  "the",
  "and",
  "or",
  "but",
  "if",
  "then",
  "else",
  "when",
  "while",
  "for",
  "to",
  "of",
  "in",
  "on",
  "at",
  "by",
  "with",
  "from",
  "as",
  "is",
  "are",
  "was",
  "were",
  "be",
  "been",
  "being",
  "it",
  "its",
  "this",
  "that",
  "these",
  "those",
  "i",
  "you",
  "he",
  "she",
  "we",
  "they",
  "them",
  "his",
  "her",
  "our",
  "your",
  "their",
  "not",
  "no",
  "yes",
  "do",
  "does",
  "did",
  "have",
  "has",
  "had",
  "can",
  "could",
  "should",
  "would",
  "may",
  "might",
  "must",
  "will",
  "shall",
]);

export type ImportanceResult = {
  /** 0..1 importance per token index */
  scores: number[];
  /** the top keywords used (lowercase) */
  keywords: string[];
};

/**
 * Very lightweight keyword heuristic:
 * - Score non-stopwords based on frequency (log-scaled)
 * - Boost capitalized words (crude “proper noun” hint)
 */
export function computeImportance(tokens: Token[], topK = 20): ImportanceResult {
  const freq = new Map<string, number>();
  const tokenWord = (t: Token) => normalizeWord(t.text);

  for (const t of tokens) {
    if (t.isBreak) continue;
    const w = tokenWord(t);
    if (!w || w.length < 3) continue;
    if (STOPWORDS.has(w)) continue;
    freq.set(w, (freq.get(w) ?? 0) + 1);
  }

  const entries = [...freq.entries()].sort((a, b) => b[1] - a[1]);
  const keywords = entries.slice(0, topK).map(([w]) => w);
  const maxCount = entries.length ? entries[0][1] : 1;

  const scores = tokens.map((t) => {
    if (t.isBreak) return 0;
    const w = tokenWord(t);
    if (!w || STOPWORDS.has(w)) return 0;

    const count = freq.get(w) ?? 0;
    if (count === 0) return 0;

    // Frequency signal, log-scaled.
    const freqScore = Math.log1p(count) / Math.log1p(maxCount);

    // Proper-noun-ish boost.
    const capBoost = /^[A-Z][a-z]/.test(t.text) ? 0.15 : 0;

    return clamp01(freqScore + capBoost);
  });

  return { scores, keywords };
}

export function normalizeWord(s: string): string {
  return s
    .replace(/^[^\p{L}\p{N}]+/u, "")
    .replace(/[^\p{L}\p{N}]+$/u, "")
    .toLowerCase();
}

function clamp01(x: number): number {
  return Math.max(0, Math.min(1, x));
}
