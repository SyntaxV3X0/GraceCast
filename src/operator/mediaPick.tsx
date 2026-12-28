import { useEffect, useRef, useState } from "react";
import { mediaSrc } from "../core/slides";
import type { MediaItem } from "../core/types";

export function MediaThumb({ item }: { item: MediaItem }) {
  const src = mediaSrc(item.filename);
  return item.kind === "video"
    ? <video src={src} muted playsInline preload="metadata" />
    : <img src={src} alt="" />;
}

export function MediaPick({ value, media, onChange }: { value?: string; media: MediaItem[]; onChange: (id?: string) => void }) {
  const [open, setOpen] = useState(false);
  const [place, setPlace] = useState({ top: 0, left: 0, width: 280, up: false });
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const chosen = media.find((item) => item.id === value);

  const locate = () => {
    const rect = buttonRef.current?.getBoundingClientRect();
    if (!rect) return;
    const width = Math.max(rect.width, 280);
    const up = rect.bottom + 280 > window.innerHeight && rect.top > 280;
    setPlace({
      top: up ? rect.top - 6 : rect.bottom + 6,
      left: Math.min(rect.left, window.innerWidth - width - 8),
      width,
      up,
    });
  };

  useEffect(() => {
    if (!open) return;
    locate();
    const close = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (buttonRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("pointerdown", close);
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", locate);
    return () => {
      window.removeEventListener("pointerdown", close);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", locate);
    };
  }, [open]);

  return (
    <div className="media-pick">
      <button
        ref={buttonRef}
        type="button"
        className="media-pick-btn"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => { locate(); setOpen((current) => !current); }}
      >
        {chosen ? <span className="media-pick-thumb"><MediaThumb item={chosen} /></span> : <span className="media-pick-thumb empty" />}
        <span>{chosen?.name || "None"}</span>
      </button>
      {open && (
        <div
          ref={menuRef}
          className={place.up ? "media-pick-menu up" : "media-pick-menu"}
          role="listbox"
          style={{ top: place.up ? undefined : place.top, bottom: place.up ? window.innerHeight - place.top : undefined, left: place.left, width: place.width }}
        >
          <button type="button" role="option" aria-selected={!value} className={!value ? "media-pick-option on" : "media-pick-option"} onClick={() => { onChange(undefined); setOpen(false); }}>
            <span className="media-pick-thumb empty" />
            <span>None</span>
          </button>
          {media.map((item) => (
            <button
              type="button"
              role="option"
              aria-selected={item.id === value}
              key={item.id}
              className={item.id === value ? "media-pick-option on" : "media-pick-option"}
              onClick={() => { onChange(item.id); setOpen(false); }}
            >
              <span className="media-pick-thumb"><MediaThumb item={item} /></span>
              <span>{item.name}</span>
            </button>
          ))}
          {!media.length && <p className="hint">Import an image or video in Media to use it here.</p>}
        </div>
      )}
    </div>
  );
}

export function MediaChoiceGrid({ media, selectedId, onPick, onTheme }: {
  media: MediaItem[];
  selectedId?: string | null;
  onPick: (id: string) => void;
  onTheme: () => void;
}) {
  return (
    <div className="media-choice-grid">
      <button type="button" className={!selectedId ? "media-choice on" : "media-choice"} onClick={onTheme} title="Use theme background">
        <span className="media-choice-thumb empty">Theme</span>
      </button>
      {media.map((item) => (
        <button
          type="button"
          key={item.id}
          className={item.id === selectedId ? "media-choice on" : "media-choice"}
          title={item.name}
          aria-label={item.name}
          onClick={() => onPick(item.id)}
        >
          <span className="media-choice-thumb"><MediaThumb item={item} /></span>
        </button>
      ))}
      {!media.length && <p>Import an image or video in Media to use it here.</p>}
    </div>
  );
}
