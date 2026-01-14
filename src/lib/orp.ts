/**
 * Compute the “optimal recognition point” (ORP) index for a token.
 *
 * This is a simple heuristic commonly used in RSVP readers.
 * We strip leading/trailing punctuation when measuring length.
 */
export function computeOrpIndex(tokenText: string): number {
  const s = stripPunctuation(tokenText);
  const len = s.length;

  if (len <= 1) return 0;
  if (len <= 5) return 1;
  if (len <= 9) return 2;
  if (len <= 13) return 3;
  return 4;
}

/**
 * Split a token into left / ORP / right pieces.
 *
 * If the token is a break marker (¶) or empty, ORP will be empty.
 */
export function splitTokenByOrp(tokenText: string): { left: string; orp: string; right: string } {
  if (!tokenText || tokenText === "¶") return { left: tokenText, orp: "", right: "" };

  // Find the “core” word region (strip punctuation for ORP location),
  // but keep punctuation in the displayed left/right.
  const leadingMatch = tokenText.match(/^\s*(["'“”‘’(\[{]*)/);
  const leading = leadingMatch?.[0] ?? "";
  const trailingMatch = tokenText.match(/([,.;:!?"'”’\])}\s]*)$/);
  const trailing = trailingMatch?.[0] ?? "";

  const coreStart = leading.length;
  const coreEnd = tokenText.length - trailing.length;
  const core = tokenText.slice(coreStart, coreEnd);

  if (core.length === 0) {
    // All punctuation; highlight middle char.
    const idx = Math.floor(tokenText.length / 2);
    return {
      left: tokenText.slice(0, idx),
      orp: tokenText[idx] ?? "",
      right: tokenText.slice(idx + 1),
    };
  }

  const orpIndexCore = Math.min(Math.max(computeOrpIndex(core), 0), Math.max(core.length - 1, 0));
  const orpChar = core[orpIndexCore] ?? "";
  const left = tokenText.slice(0, coreStart + orpIndexCore);
  const right = tokenText.slice(coreStart + orpIndexCore + 1);

  return { left, orp: orpChar, right };
}

function stripPunctuation(s: string): string {
  return s.replace(/^[^\p{L}\p{N}]+/u, "").replace(/[^\p{L}\p{N}]+$/u, "");
}
