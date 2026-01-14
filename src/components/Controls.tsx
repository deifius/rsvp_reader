import React from "react";

type Props = {
  isPlaying: boolean;
  wpm: number;
  setWpm: (v: number) => void;
  index: number;
  setIndex: (v: number) => void;
  maxIndex: number;
  swing: number;
  setSwing: (v: number) => void;
  showImportance: boolean;
  setShowImportance: (v: boolean) => void;
  onPlayPause: () => void;
  onBackWord: () => void;
  onForwardWord: () => void;
  onBackSentence: () => void;
  onForwardSentence: () => void;
  onOpenOverlay: () => void;
  label: string;
};

export function Controls({
  isPlaying,
  wpm,
  setWpm,
  index,
  setIndex,
  maxIndex,
  swing,
  setSwing,
  showImportance,
  setShowImportance,
  onPlayPause,
  onBackWord,
  onForwardWord,
  onBackSentence,
  onForwardSentence,
  onOpenOverlay,
  label,
}: Props) {
  const percent = maxIndex > 0 ? Math.round((index / maxIndex) * 100) : 0;

  return (
    <div className="controls">
      <div className="controlsLeft">
        <div className="docLabel" title={label}>
          {label || "(untitled)"}
        </div>
        <div className="btnRow">
          <button className="btn" onClick={onBackSentence} title="Back sentence (Shift+Left)">
            ↞
          </button>
          <button className="btn" onClick={onBackWord} title="Back word (Left)">
            ←
          </button>
          <button className="btn primary" onClick={onPlayPause} title="Play/Pause (Space)">
            {isPlaying ? "Pause" : "Play"}
          </button>
          <button className="btn" onClick={onForwardWord} title="Forward word (Right)">
            →
          </button>
          <button className="btn" onClick={onForwardSentence} title="Forward sentence (Shift+Right)">
            ↠
          </button>
          <button className="btn" onClick={onOpenOverlay} title="Overview + search (O)">
            Overview
          </button>
        </div>
      </div>

      <div className="controlsRight">
        <div className="sliderRow">
          <label className="sliderLabel">WPM {Math.round(wpm)}</label>
          <input
            type="range"
            min={100}
            max={1200}
            step={10}
            value={wpm}
            onChange={(e) => setWpm(Number(e.target.value))}
          />
        </div>

        <div className="sliderRow">
          <label className="sliderLabel">Swing {Math.round(swing * 100)}%</label>
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={Math.round(swing * 100)}
            onChange={(e) => setSwing(Number(e.target.value) / 100)}
          />
        </div>

        <div className="toggleRow">
          <label className="check">
            <input type="checkbox" checked={showImportance} onChange={(e) => setShowImportance(e.target.checked)} />
            highlight “important” words
          </label>
        </div>

        <div className="scrubRow">
          <input
            type="range"
            min={0}
            max={Math.max(0, maxIndex)}
            value={index}
            onChange={(e) => setIndex(Number(e.target.value))}
          />
          <div className="scrubMeta">
            <span>{percent}%</span>
            <span>
              {index + 1}/{maxIndex + 1}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
