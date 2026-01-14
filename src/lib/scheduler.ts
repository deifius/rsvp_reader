import type { Token } from "./tokenize";

export type TimingConfig = {
  wpm: number;
  punctuationPause: number; // multiplier for hard punctuation
  commaPause: number; // multiplier for commas/semicolons
  breakPause: number; // multiplier for paragraph breaks
  swing: number; // 0..1, slows “important” words a bit
};

export function baseMsPerWord(wpm: number): number {
  const safe = Math.max(10, Math.min(2000, wpm));
  return 60000 / safe;
}

export function computeDelayMs(
  token: Token,
  baseMs: number,
  cfg: TimingConfig,
  importanceScore: number
): number {
  if (token.isBreak) return Math.round(baseMs * cfg.breakPause);

  const t = token.text;
  const endsHard = /[.!?]$/.test(t);
  const endsComma = /[,;:]$/.test(t);
  const hasDash = /[—\u2014]$/.test(t);

  let mult = 1;
  if (endsHard) mult *= cfg.punctuationPause;
  else if (endsComma) mult *= cfg.commaPause;
  else if (hasDash) mult *= 1.4;

  // Swing: linger slightly longer on “important” words.
  if (cfg.swing > 0) {
    const linger = 1 + cfg.swing * 0.75 * importanceScore;
    mult *= linger;
  }

  return Math.max(10, Math.round(baseMs * mult));
}
