import React, { useEffect, useMemo, useRef, useState } from "react";
import "./App.css";
import { ImportPanel } from "./components/ImportPanel";
import { Controls } from "./components/Controls";
import { HoverOverlay } from "./components/HoverOverlay";
import { WordRenderer } from "./components/WordRenderer";
import { tokenizeToTokens, type Token } from "./lib/tokenize";
import { computeImportance } from "./lib/importance";
import { baseMsPerWord, computeDelayMs, type TimingConfig } from "./lib/scheduler";

type DocState = {
  label: string;
  normalizedText: string;
  tokens: Token[];
  scores: number[];
  keywords: string[];
};

const LS_KEY = "rsvp_reader_v1";

function clamp(n: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, n));
}

function isTextInputTarget(t: EventTarget | null): boolean {
  const el = t as HTMLElement | null;
  if (!el) return false;
  const tag = (el.tagName || "").toLowerCase();
  return tag === "input" || tag === "textarea" || el.isContentEditable;
}

function findPrevSentence(tokens: Token[], from: number): number {
  for (let i = Math.max(0, from - 1); i >= 0; i--) {
    const t = tokens[i];
    if (t.isBreak) return i;
    if (/[.!?]$/.test(t.text)) return i;
  }
  return 0;
}

function findNextSentence(tokens: Token[], from: number): number {
  for (let i = clamp(from + 1, 0, tokens.length - 1); i < tokens.length; i++) {
    const t = tokens[i];
    if (t.isBreak) return i;
    if (/[.!?]$/.test(t.text)) return i;
  }
  return tokens.length - 1;
}

export default function App() {
  const [doc, setDoc] = useState<DocState | null>(null);
  const [index, setIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [wpm, setWpm] = useState(420);
  const [swing, setSwing] = useState(0.25);
  const [showImportance, setShowImportance] = useState(true);
  const [overlayOpen, setOverlayOpen] = useState(false);

  const overlayAltHeld = useRef(false);
  const timerRef = useRef<number | null>(null);

  // Restore settings.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (!raw) return;
      const st = JSON.parse(raw);
      if (typeof st.wpm === "number") setWpm(st.wpm);
      if (typeof st.swing === "number") setSwing(st.swing);
      if (typeof st.showImportance === "boolean") setShowImportance(st.showImportance);
      if (typeof st.index === "number") setIndex(st.index);
      if (typeof st.doc === "object" && st.doc?.normalizedText && Array.isArray(st.doc?.tokens)) {
        // We don't store full tokens (big) by default; but if user added it, accept.
      }
    } catch {
      // ignore
    }
  }, []);

  // Persist settings.
  useEffect(() => {
    try {
      localStorage.setItem(
        LS_KEY,
        JSON.stringify({
          wpm,
          swing,
          showImportance,
          index,
          label: doc?.label ?? "",
        })
      );
    } catch {
      // ignore
    }
  }, [wpm, swing, showImportance, index, doc?.label]);

  // Playback loop.
  useEffect(() => {
    if (!doc) return;
    if (!isPlaying) return;

    const cfg: TimingConfig = {
      wpm,
      punctuationPause: 3.0,
      commaPause: 1.9,
      breakPause: 4.0,
      swing,
    };

    const base = baseMsPerWord(wpm);
    const current = doc.tokens[index];
    const score = doc.scores[index] ?? 0;
    const delay = computeDelayMs(current, base, cfg, score);

    timerRef.current = window.setTimeout(() => {
      setIndex((prev) => {
        const next = prev + 1;
        if (next >= doc.tokens.length) {
          setIsPlaying(false);
          return prev;
        }
        return next;
      });
    }, delay);

    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = null;
    };
  }, [doc, isPlaying, index, wpm, swing]);

  // Global keyboard controls.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isTextInputTarget(e.target)) return;
      if (!doc) return;

      if (e.key === " ") {
        e.preventDefault();
        setIsPlaying((p) => !p);
        return;
      }

      if (e.key === "o" || e.key === "O") {
        e.preventDefault();
        setOverlayOpen((v) => !v);
        return;
      }

      if (e.key === "Alt") {
        overlayAltHeld.current = true;
        setOverlayOpen(true);
        return;
      }

      if (e.key === "ArrowLeft") {
        e.preventDefault();
        setIsPlaying(false);
        if (e.shiftKey) {
          const prevSent = findPrevSentence(doc.tokens, index);
          setIndex(clamp(prevSent, 0, doc.tokens.length - 1));
        } else {
          setIndex((i) => clamp(i - 1, 0, doc.tokens.length - 1));
        }
        return;
      }

      if (e.key === "ArrowRight") {
        e.preventDefault();
        setIsPlaying(false);
        if (e.shiftKey) {
          const nextSent = findNextSentence(doc.tokens, index);
          setIndex(clamp(nextSent, 0, doc.tokens.length - 1));
        } else {
          setIndex((i) => clamp(i + 1, 0, doc.tokens.length - 1));
        }
        return;
      }

      if (e.key === "ArrowUp") {
        e.preventDefault();
        setWpm((v) => clamp(v + 25, 100, 1200));
        return;
      }
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setWpm((v) => clamp(v - 25, 100, 1200));
        return;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === "Alt" && overlayAltHeld.current) {
        overlayAltHeld.current = false;
        // Only close if it was opened by Alt-hold.
        setOverlayOpen(false);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [doc, index]);

  const leftPadCh = useMemo(() => {
    // A fixed pad works well in practice; slightly generous so punctuation doesn’t drift.
    return 12;
  }, []);

  const currentTokenText = doc?.tokens[index]?.text ?? "";
  const currentImportance = doc?.scores[index] ?? 0;
  const isImportant = showImportance && currentImportance >= 0.55;

  if (!doc) {
    return (
      <div className="shell">
        <header className="topHeader">
          <div className="brand">RSVP Reader</div>
          <div className="sub">One word at a time · ORP highlighted · scrub + search</div>
        </header>
        <ImportPanel
          onLoadText={(text, label) => {
            const { normalized, tokens } = tokenizeToTokens(text);
            const { scores, keywords } = computeImportance(tokens);
            setDoc({ label, normalizedText: normalized, tokens, scores, keywords });
            setIndex(0);
            setIsPlaying(false);
          }}
        />
        <footer className="footer">
          <div className="kbd">
            <span className="kbdKey">Space</span> play/pause · <span className="kbdKey">←/→</span> word ·{" "}
            <span className="kbdKey">Shift+←/→</span> sentence · <span className="kbdKey">O</span> overview ·{" "}
            <span className="kbdKey">Alt</span> peek overview
          </div>
        </footer>
      </div>
    );
  }

  return (
    <div className="readerShell">
      <Controls
        isPlaying={isPlaying}
        wpm={wpm}
        setWpm={setWpm}
        index={index}
        setIndex={(v) => {
          setIsPlaying(false);
          setIndex(clamp(v, 0, doc.tokens.length - 1));
        }}
        maxIndex={doc.tokens.length - 1}
        swing={swing}
        setSwing={setSwing}
        showImportance={showImportance}
        setShowImportance={setShowImportance}
        onPlayPause={() => setIsPlaying((p) => !p)}
        onBackWord={() => {
          setIsPlaying(false);
          setIndex((i) => clamp(i - 1, 0, doc.tokens.length - 1));
        }}
        onForwardWord={() => {
          setIsPlaying(false);
          setIndex((i) => clamp(i + 1, 0, doc.tokens.length - 1));
        }}
        onBackSentence={() => {
          setIsPlaying(false);
          setIndex(clamp(findPrevSentence(doc.tokens, index), 0, doc.tokens.length - 1));
        }}
        onForwardSentence={() => {
          setIsPlaying(false);
          setIndex(clamp(findNextSentence(doc.tokens, index), 0, doc.tokens.length - 1));
        }}
        onOpenOverlay={() => setOverlayOpen(true)}
        label={doc.label}
      />

      <main
        className="reader"
        onDoubleClick={() => setOverlayOpen(true)}
        title="Double-click for overview"
      >
        <div className="wordStage">
          <WordRenderer token={currentTokenText} leftPadCh={leftPadCh} isImportant={isImportant} />
        </div>

        <div className="hintBar">
          <span>
            {showImportance ? (
              <>
                Importance: <strong>{Math.round(currentImportance * 100)}%</strong>
              </>
            ) : (
              <>Importance highlighting off</>
            )}
          </span>
          <span className="hintRight">
            Tip: <strong>O</strong> opens overview · <strong>Alt</strong> to peek · <strong>↑/↓</strong> WPM
          </span>
        </div>
      </main>

      <HoverOverlay
        isOpen={overlayOpen}
        onClose={() => setOverlayOpen(false)}
        tokens={doc.tokens}
        normalizedText={doc.normalizedText}
        currentIndex={index}
        onJump={(i) => {
          setIsPlaying(false);
          setIndex(clamp(i, 0, doc.tokens.length - 1));
        }}
      />

      <div className="bottomBar">
        <button
          className="btn"
          onClick={() => {
            setIsPlaying(false);
            setDoc(null);
          }}
        >
          Load another text
        </button>
        <div className="kw">
          Keywords: {doc.keywords.slice(0, 10).join(", ") || "(none)"}
        </div>
      </div>
    </div>
  );
}
