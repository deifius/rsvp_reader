# RSVP Reader (ORP-locked)

A little black stage. One word at a time.  
The red letter never budges. Your eyes don’t have to, either.

This is an RSVP (Rapid Serial Visual Presentation) reader inspired by Spritz-style “ORP” highlighting: the word’s optimal recognition point is colored red and kept fixed on screen while the rest of the word arranges itself around it.

It’s fast. It’s adjustable. It’s oddly soothing.  
And like any good tool, it behaves better when you do.

---

## What it does

- Renders text one token at a time on a black screen
- Locks the **red ORP letter** to the same spot (dead center)
- Lets you **play/pause**, change **WPM**, and **scrub** through the text
- Offers an **Overview** mode to peek, search, and jump around
- Optional “importance” highlighting + a “swing” knob to linger on key words

---

## Controls

- **Play / Pause**
- **WPM slider** (speed)
- **Swing** (adds emphasis timing on “important” words)
- **Progress scrubber** (jump anywhere)
- **Overview** (shows text, lets you click-to-jump, type-to-search)

Keyboard shortcuts are discoverable in the UI hints. (They are there. Like a good knife: you notice it when you need it.)

---

## Importing text

- Paste text
- Upload a `.txt` file
- Fetch from Wikipedia / Gutenberg (where the browser and CORS gods permit)

If a fetch fails, uploading the text is the reliable route. The universe respects the prepared.

---

## Run locally

### Requirements
- Node.js **20.19+** or **22.12+**

### Dev
npm install
npm run dev
Build

npm run build
npm run preview

The ORP letter is rendered as its own element and laid out with a three-column grid:
[left part] [ORP] [right part]
The middle column stays centered. The word obeys.

Roadmap (small, sharp steps)
Phrase mode (2–3 word chunks)

Better sentence-aware timing

Bookmarks + shareable links (position + settings)

More robust tokenization for punctuation and quotes

License
MIT. Do what you like. Don’t be a jerk.

