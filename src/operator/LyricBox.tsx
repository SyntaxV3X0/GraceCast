import { useLayoutEffect, useRef, useState } from "react";
import { colorLyricLines, parseLyricText, songToText } from "../core/lyrics";
import type { LyricRole } from "../core/lyrics";
import type { Song } from "../core/types";

const LEGEND: { role: LyricRole; label: string }[] = [
  { role: "title", label: "Title" },
  { role: "verse", label: "Verse" },
  { role: "pre-chorus", label: "Pre-Chorus" },
  { role: "chorus", label: "Chorus" },
  { role: "bridge", label: "Bridge" },
  { role: "outro", label: "Outro" },
  { role: "intro", label: "Intro" },
];

export function LyricBox({ song, onChange }: { song: Song; onChange: (song: Song) => void }) {
  const [text, setText] = useState(() => songToText(song));
  const [loadedId, setLoadedId] = useState(song.id);
  const loadedText = useRef(songToText(song));
  const backdrop = useRef<HTMLPreElement>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const caret = useRef<{ start: number; end: number } | null>(null);
  const incoming = songToText(song);
  if (song.id !== loadedId) {
    setLoadedId(song.id);
    loadedText.current = incoming;
    setText(incoming);
  } else if (incoming !== loadedText.current && text === loadedText.current) {
    loadedText.current = incoming;
    setText(incoming);
  }
  useLayoutEffect(() => {
    const field = area.current;
    const next = caret.current;
    if (!field || !next) return;
    field.selectionStart = next.start;
    field.selectionEnd = next.end;
    caret.current = null;
  }, [text]);

  const painted = colorLyricLines(text);

  return (
    <div className="lyric-editor">
      <div className="lyric-legend">
        {LEGEND.map((item) => <span key={item.role} className={`lyric-swatch lyric-${item.role}`}>{item.label}</span>)}
      </div>
      <div className="lyric-box">
        <pre ref={backdrop} aria-hidden="true">
          {painted.map((entry, index) => (
            <div key={index} className={entry.role ? `lyric-${entry.role}${entry.marker ? " marker" : ""}` : undefined}>
              {entry.line || " "}
            </div>
          ))}
        </pre>
        <textarea
          ref={area}
          value={text}
          spellCheck={false}
          placeholder={"Title\n\nVerse 1"}
          onScroll={(event) => {
            if (backdrop.current) backdrop.current.scrollTop = event.currentTarget.scrollTop;
          }}
          onChange={(event) => {
            const next = event.target.value;
            caret.current = { start: event.target.selectionStart, end: event.target.selectionEnd };
            setText(next);
            loadedText.current = next;
            onChange({ ...song, sections: parseLyricText(next, song.sections) });
          }}
        />
      </div>
      <p className="hint">Press Enter for a new line. A blank line starts a new slide. Type a section name and press Enter to start that section.</p>
    </div>
  );
}
