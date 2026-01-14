import React, { useRef, useState } from "react";

type Props = {
  onLoadText: (text: string, label: string) => void;
};

async function fetchWikipediaExtract(title: string): Promise<string> {
  const encoded = encodeURIComponent(title.trim());
  const url = `https://en.wikipedia.org/w/api.php?action=query&prop=extracts&explaintext=1&exsectionformat=plain&titles=${encoded}&format=json&origin=*`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Wikipedia request failed: ${res.status}`);
  const json = await res.json();
  const pages = json?.query?.pages;
  const firstKey = pages ? Object.keys(pages)[0] : null;
  const extract = firstKey ? pages[firstKey]?.extract : "";
  if (!extract) throw new Error("No extract found (title might not exist, or response blocked).");
  return extract as string;
}

async function fetchGutenbergPlainText(id: string): Promise<string> {
  const num = id.trim().replace(/[^0-9]/g, "");
  if (!num) throw new Error("Please enter a numeric Gutenberg book ID.");
  const url = `https://www.gutenberg.org/cache/epub/${num}/pg${num}.txt`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Gutenberg fetch failed: ${res.status} (CORS may block direct browser fetches).`);
  return await res.text();
}

export function ImportPanel({ onLoadText }: Props) {
  const [paste, setPaste] = useState("");
  const [wikiTitle, setWikiTitle] = useState("Emma (novel)");
  const [gutId, setGutId] = useState("1342");
  const [status, setStatus] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const loadFile = async (file: File) => {
    const text = await file.text();
    onLoadText(text, file.name);
  };

  return (
    <div className="importPanel">
      <div className="importRow">
        <h2 className="panelTitle">Load text</h2>
        <p className="panelHint">
          Paste, upload a <code>.txt</code>, or pull from Wikipedia / Gutenberg. (If Gutenberg is blocked by CORS,
          download the text file and upload it.)
        </p>
      </div>

      <div className="importGrid">
        <div className="card">
          <div className="cardTitle">Paste</div>
          <textarea
            value={paste}
            onChange={(e) => setPaste(e.target.value)}
            placeholder="Paste text here…"
            className="pasteBox"
          />
          <button
            className="btn primary"
            onClick={() => {
              const t = paste.trim();
              if (!t) return;
              onLoadText(t, "Pasted text");
            }}
          >
            Use pasted text
          </button>
        </div>

        <div className="card">
          <div className="cardTitle">Upload .txt</div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".txt,text/plain"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void loadFile(f);
            }}
          />
          <button className="btn" onClick={() => fileInputRef.current?.click()}>
            Choose file
          </button>
        </div>

        <div className="card">
          <div className="cardTitle">Wikipedia</div>
          <input
            value={wikiTitle}
            onChange={(e) => setWikiTitle(e.target.value)}
            className="textInput"
            placeholder='Article title, e.g. "Solar punk"'
          />
          <button
            className="btn"
            onClick={async () => {
              try {
                setStatus("Fetching Wikipedia…");
                const t = await fetchWikipediaExtract(wikiTitle);
                onLoadText(t, `Wikipedia: ${wikiTitle}`);
                setStatus(null);
              } catch (err: any) {
                setStatus(err?.message ?? String(err));
              }
            }}
          >
            Fetch
          </button>
        </div>

        <div className="card">
          <div className="cardTitle">Project Gutenberg</div>
          <input
            value={gutId}
            onChange={(e) => setGutId(e.target.value)}
            className="textInput"
            placeholder="Book ID, e.g. 1342"
          />
          <button
            className="btn"
            onClick={async () => {
              try {
                setStatus("Fetching Gutenberg…");
                const t = await fetchGutenbergPlainText(gutId);
                onLoadText(t, `Gutenberg: ${gutId}`);
                setStatus(null);
              } catch (err: any) {
                setStatus(err?.message ?? String(err));
              }
            }}
          >
            Fetch
          </button>
        </div>
      </div>

      {status && <div className="status">{status}</div>}
    </div>
  );
}
