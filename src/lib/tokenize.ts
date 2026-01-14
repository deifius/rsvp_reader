export type Token = {
  /** The token as displayed (word or punctuation). */
  text: string;
  /** Start char offset in the normalized source string. */
  start: number;
  /** End char offset (exclusive) in the normalized source string. */
  end: number;
  /** True if this token represents a paragraph / hard break marker. */
  isBreak?: boolean;
};

/**
 * Tokenize text for RSVP display.
 *
 * Design goals:
 * - Keep indices stable so scrub/search/jump work well.
 * - Preserve paragraph breaks as explicit tokens (so we can pause on them).
 * - Keep punctuation attached when it helps readability (e.g., "word," is one token).
 */
export function tokenizeToTokens(inputRaw: string): { normalized: string; tokens: Token[] } {
  // Normalize newlines and collapse weird whitespace.
  const normalized = inputRaw
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/\t/g, " ")
    // Keep double-newlines meaningful, but collapse long runs.
    .replace(/\n{3,}/g, "\n\n")
    // Collapse spaces (not newlines).
    .replace(/[ \f\v]+/g, " ")
    .trim();

  const tokens: Token[] = [];
  let i = 0;

  const pushBreak = (start: number, end: number) => {
    tokens.push({ text: "¶", start, end, isBreak: true });
  };

  while (i < normalized.length) {
    const ch = normalized[i];

    // Paragraph break: two newlines.
    if (ch === "\n") {
      const start = i;
      // Count consecutive newlines.
      let j = i;
      while (j < normalized.length && normalized[j] === "\n") j++;
      const count = j - i;

      if (count >= 2) {
        pushBreak(start, j);
      }

      i = j;
      continue;
    }

    // Skip single newlines (treat like a space).
    if (ch === " ") {
      i++;
      continue;
    }

    const start = i;

    // A “wordy” token: letters/numbers plus internal apostrophes/hyphens.
    // Also allow leading quotes/parentheses to stick to the token for readability.
    // Example: “(hello,” should display as one chunk in RSVP mode.
    const leading = /^["'“”‘’(\[{]+/;
    const trailing = /^[,.;:!?"'”’\])}]+/;

    // 1) Consume any leading quote/bracket chars.
    while (i < normalized.length && leading.test(normalized[i])) i++;

    // 2) Consume the core word (or a single punctuation token if no word).
    const coreStart = i;
    while (
      i < normalized.length &&
      // Stop on space or newline.
      normalized[i] !== " " &&
      normalized[i] !== "\n" &&
      // Stop on obvious separator punctuation, but keep apostrophes/hyphens if between letters.
      !/[\u2014—]/.test(normalized[i])
    ) {
      const c = normalized[i];
      // Break on em-dash (handled as its own token).
      if (c === "—" || c === "\u2014") break;
      i++;
      // If next char is an apostrophe/hyphen and followed by a letter/number, include it.
      if (
        i < normalized.length - 1 &&
        (normalized[i] === "'" || normalized[i] === "’" || normalized[i] === "-" || normalized[i] === "‑") &&
        /[\p{L}\p{N}]/u.test(normalized[i + 1])
      ) {
        i++;
      }
      // Stop if we hit a space/newline after advancing.
      if (i < normalized.length && (normalized[i] === " " || normalized[i] === "\n")) break;
      // If we hit an em-dash, stop.
      if (i < normalized.length && /[\u2014—]/.test(normalized[i])) break;
    }

    // If no core was consumed, we likely hit punctuation; consume a single char.
    if (coreStart === i) {
      i = Math.min(i + 1, normalized.length);
    }

    // 3) Consume trailing punctuation.
    while (i < normalized.length && trailing.test(normalized[i])) i++;

    const end = i;
    const text = normalized.slice(start, end);

    // Emit em-dash as its own token if present.
    if (text.includes("—")) {
      // Split around em-dash, but keep offsets approximately correct.
      // For v1, keep it simple: just emit the full chunk.
      tokens.push({ text, start, end });
    } else {
      tokens.push({ text, start, end });
    }
  }

  return { normalized, tokens };
}

export function tokensToPlainText(tokens: Token[]): string {
  return tokens.map((t) => (t.isBreak ? "\n\n" : t.text)).join(" ");
}
