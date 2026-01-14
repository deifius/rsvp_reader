# RSVP Reader (Spritz-like)

A small, shareable RSVP (Rapid Serial Visual Presentation) reader:

- Renders **one token at a time** on a black stage
- Highlights the **ORP** (optimal recognition point) letter in red
- **Play/pause**, **WPM** control, **scrub** timeline
- **Overview/hover mode**: full text view, click-to-jump, type-to-search
- Optional **importance** highlighting + a **swing** knob (linger slightly on “important” words)
- Import via:
  - Paste text
  - Upload `.txt`
  - Wikipedia extract (CORS-friendly)
  - Project Gutenberg plaintext (may be blocked by CORS; upload works as fallback)

## Quick start

```bash
npm install
npm run dev
```

Then open the printed local URL.

## Keyboard shortcuts

- `Space` play/pause
- `← / →` back/forward a word
- `Shift + ← / →` back/forward a sentence-ish boundary
- `↑ / ↓` WPM +/-
- `O` overview + search
- Hold `Alt` to “peek” overview (release to close)
- `Esc` closes overview
- In overview: `Enter` jumps to first match; `F3` cycles matches (Shift+F3 backwards)

## Notes

- Tokenization is intentionally simple for v1; PRs welcome.
- Importance highlighting is a lightweight frequency/proper-noun heuristic (not an LLM).

## License

MIT
