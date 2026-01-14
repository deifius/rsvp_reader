import React, { useEffect, useMemo, useRef, useState } from "react";
import type { Token } from "../lib/tokenize";

type Props = {
  isOpen: boolean;
  onClose: () => void;
  tokens: Token[];
  normalizedText: string;
  currentIndex: number;
  onJump: (index: number) => void;
};

function normalizeQuery(q: string): string {
  return q.trim().toLowerCase();
}

export function HoverOverlay({ isOpen, onClose, tokens, normalizedText, currentIndex, onJump }: Props) {
  const [query, setQuery] = useState("");
  const [activeResult, setActiveResult] = useState(0);
  const searchBoxRef = useRef<HTMLInputElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setQuery("");
    setActiveResult(0);
    // Focus search by default.
    const t = setTimeout(() => searchBoxRef.current?.focus(), 50);
    return () => clearTimeout(t);
  }, [isOpen]);

  const results = useMemo(() => {
    const q = normalizeQuery(query);
    if (!q) return [] as number[];
    const out: number[] = [];
    for (let i = 0; i < tokens.length; i++) {
      const tt = tokens[i].text.toLowerCase();
      if (tt.includes(q)) out.push(i);
      if (out.length > 5000) break;
    }
    return out;
  }, [query, tokens]);

  // Scroll the active/current token into view.
  useEffect(() => {
    if (!isOpen) return;
    const container = scrollRef.current;
    if (!container) return;

    const el = container.querySelector(`[data-idx='${currentIndex}']`) as HTMLElement | null;
    if (el) el.scrollIntoView({ block: "center" });
  }, [isOpen, currentIndex]);

  // Keyboard shortcuts inside overlay.
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === "Enter" && results.length > 0) {
        e.preventDefault();
        const idx = results[Math.min(activeResult, results.length - 1)];
        onJump(idx);
        return;
      }
      if (e.key === "F3") {
        e.preventDefault();
        if (results.length === 0) return;
        const next = (activeResult + (e.shiftKey ? -1 : 1) + results.length) % results.length;
        setActiveResult(next);
        onJump(results[next]);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose, onJump, results, activeResult]);

  if (!isOpen) return null;

  const q = normalizeQuery(query);

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label="Text overview">
      <div className="overlayBar">
        <div className="overlayTitle">Overview</div>
        <div className="overlayControls">
          <input
            ref={searchBoxRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveResult(0);
            }}
            placeholder="Search (type)…  Enter to jump, F3 next/prev, Esc closes"
            className="overlaySearch"
          />
          <button className="btn" onClick={onClose}>
            Close
          </button>
        </div>
      </div>

      <div className="overlayMeta">
        <span>Token {currentIndex + 1} / {tokens.length}</span>
        {q && (
          <span>
            · {results.length} matches
            {results.length > 0 ? ` (jump: Enter, cycle: F3)` : ""}
          </span>
        )}
      </div>

      <div className="overlayBody" ref={scrollRef}>
        {/*
          Render tokens in a lightweight way (not the full normalizedText) so we can jump precisely.
          For v1, we simply show token spans; paragraph breaks show as a visible marker.
        */}
        <div className="overlayText">
          {tokens.map((t, i) => {
            const isCurrent = i === currentIndex;
            const isMatch = q ? t.text.toLowerCase().includes(q) : false;
            const cls = [
              "tok",
              t.isBreak ? "break" : "",
              isCurrent ? "current" : "",
              isMatch ? "match" : "",
            ]
              .filter(Boolean)
              .join(" ");

            return (
              <span
                key={i}
                data-idx={i}
                className={cls}
                onClick={() => onJump(i)}
                title="Click to jump here"
              >
                {t.isBreak ? "¶" : t.text}
                {t.isBreak ? "\n\n" : " "}
              </span>
            );
          })}
        </div>

        {/* Hidden full text (handy for copy/paste in dev). */}
        <textarea readOnly value={normalizedText} className="overlayHiddenText" aria-hidden="true" />
      </div>
    </div>
  );
}
