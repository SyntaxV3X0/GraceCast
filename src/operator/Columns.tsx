import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type DragEvent, type MouseEvent, type PointerEvent as ReactPointerEvent } from "react";
import { Stage } from "../core/Stage";
import { mediaSrc, presentPages, resolveTheme, scriptureHeading } from "../core/slides";
import type { MediaItem, OutputSlide, Presentation, ServiceItem, Song } from "../core/types";
import { dragSchedule, readDrop } from "./dnd";
import { Hinted } from "./hints";
import { MediaChoiceGrid } from "./mediaPick";
import { useSanctuary } from "./store";

function sectionLook(title?: string) {
  const tag = (title || "").trim();
  if (/^pre[-\s]?chorus/i.test(tag)) return { letter: "P", color: "#ff4fa3" };
  if (/^chorus/i.test(tag)) return { letter: "C", color: "#ff4d4d" };
  if (/^verse/i.test(tag)) return { letter: "S", color: "#1e88e5" };
  if (/^bridge/i.test(tag)) return { letter: "B", color: "#9b4dca" };
  if (/^tag/i.test(tag)) return { letter: "T", color: "#e53935" };
  if (/^intro/i.test(tag)) return { letter: "I", color: "#26a69a" };
  if (/^outro/i.test(tag)) return { letter: "O", color: "#a67c52" };
  if (/^title/i.test(tag)) return { letter: "", color: "#c9a227" };
  return { letter: "", color: "#1e88e5" };
}

function thumbBackground(page: OutputSlide, media: MediaItem[]) {
  if (page.background) return { color: page.background };
  const file = page.backgroundMediaId ? media.find((item) => item.id === page.backgroundMediaId) : undefined;
  if (file?.kind === "image") return { image: mediaSrc(file.filename) };
  if (page.kind === "image" && page.mediaUrl) return { image: page.mediaUrl };
  return {};
}

function missingNote(entry: ServiceItem, songs: Song[], media: MediaItem[], presentations: Presentation[]) {
  const hasMedia = (id?: string) => Boolean(id && media.some((file) => file.id === id));
  if (entry.type === "song" && entry.songId && !songs.some((song) => song.id === entry.songId)) return "Deleted from songs";
  if (entry.type === "media" && !hasMedia(entry.mediaId)) return "Deleted from media";
  if (entry.type === "presentation" && entry.presentationId && !presentations.some((item) => item.id === entry.presentationId)) return "Deleted from presentations";
  if (entry.pages.some((page) => page.mediaId && !hasMedia(page.mediaId))) return "A media file used here was deleted";
  return "";
}

const LIVE_KEY = "sanctuary-live-w";
const MONITOR_KEY = "sanctuary-live-monitor-h";

function clampMonitor(height: number, panelHeight: number) {
  const max = Math.max(140, panelHeight - 150);
  return Math.min(max, Math.max(120, Math.round(height)));
}

function clampLive(width: number, app: HTMLElement) {
  const bounds = app.getBoundingClientRect();
  const schedule = app.querySelector(".schedule")?.getBoundingClientRect().width ?? 280;
  const max = Math.max(220, bounds.width - schedule - 48 - 280);
  return Math.min(max, Math.max(220, Math.round(width)));
}

export function Columns() {
  const store = useSanctuary();
  const [liveWidth, setLiveWidth] = useState(() => {
    const saved = Number(localStorage.getItem(LIVE_KEY));
    return Number.isFinite(saved) && saved >= 220 ? saved : 320;
  });
  const [monitorHeight, setMonitorHeight] = useState(() => {
    const saved = Number(localStorage.getItem(MONITOR_KEY));
    return Number.isFinite(saved) && saved >= 120 ? saved : 240;
  });
  useEffect(() => {
    localStorage.setItem(LIVE_KEY, String(liveWidth));
    const app = document.querySelector(".app") as HTMLElement | null;
    app?.style.setProperty("--live-w", `${liveWidth}px`);
  }, [liveWidth]);
  useEffect(() => {
    localStorage.setItem(MONITOR_KEY, String(monitorHeight));
  }, [monitorHeight]);

  const resizeLive = (event: ReactPointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    const app = event.currentTarget.closest(".app") as HTMLElement | null;
    if (!app) return;
    const bounds = app.getBoundingClientRect();
    document.body.classList.add("resizing-col");
    const move = (e: PointerEvent) => setLiveWidth(clampLive(bounds.right - e.clientX - 16, app));
    const up = () => {
      document.body.classList.remove("resizing-col");
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };
  const resizeMonitor = (event: ReactPointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    const panel = event.currentTarget.parentElement;
    if (!panel) return;
    const bounds = panel.getBoundingClientRect();
    document.body.classList.add("resizing-row");
    const move = (e: PointerEvent) => setMonitorHeight(clampMonitor(bounds.bottom - e.clientY, bounds.height));
    const up = () => {
      document.body.classList.remove("resizing-row");
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };
  const item = store.previewItem;
  const previewTheme = resolveTheme(store.themes, store.service, item);
  const previewPages = item ? presentPages(item.pages, store.media) : [];
  const previewIndex = Math.min(store.previewPage, Math.max(0, previewPages.length - 1));
  const thumbGrid = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const grid = thumbGrid.current;
    if (!grid) return;
    const fit = () => {
      const width = grid.querySelector(".thumb")?.clientWidth || 240;
      grid.style.setProperty("--thumb-w", `${width}px`);
      grid.querySelectorAll<HTMLElement>(".thumb-copy").forEach((copy) => {
        const canvas = copy.closest(".thumb-canvas");
        if (!(canvas instanceof HTMLElement)) return;
        copy.style.fontSize = "";
        const limit = Math.max(24, canvas.clientHeight - 10);
        let size = parseFloat(getComputedStyle(copy).fontSize) || 12;
        while (copy.scrollHeight > limit && size > 8) {
          size -= 0.5;
          copy.style.fontSize = `${size}px`;
        }
      });
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(grid);
    return () => observer.disconnect();
  }, [item?.id, previewPages.length]);
  const [slideMenu, setSlideMenu] = useState<{ x: number; y: number; index: number } | null>(null);
  const [slideEdit, setSlideEdit] = useState<{ index: number; title: string; text: string } | null>(null);
  const [slideBackground, setSlideBackground] = useState<number | null>(null);
  const [songMenu, setSongMenu] = useState<{ x: number; y: number; id: string } | null>(null);
  const [songBackground, setSongBackground] = useState<string | null>(null);
  const [dropSlide, setDropSlide] = useState<number | null>(null);
  const [dropBackground, setDropBackground] = useState<{ index: number; mediaId: string } | null>(null);
  const droppedMedia = dropBackground ? store.media.find((file) => file.id === dropBackground.mediaId) : undefined;
  useEffect(() => {
    if (!slideMenu && !songMenu) return;
    const close = () => {
      setSlideMenu(null);
      setSongMenu(null);
    };
    window.addEventListener("pointerdown", close);
    window.addEventListener("scroll", close, true);
    return () => {
      window.removeEventListener("pointerdown", close);
      window.removeEventListener("scroll", close, true);
    };
  }, [slideMenu, songMenu]);
  const video = store.live.video ?? { playing: true, loop: true, volume: 1, muted: false };
  const livePage = store.live.pages[store.live.pageIndex];
  const liveVideo = !store.live.black && !store.live.logo && (livePage?.mediaKind === "video" || store.live.theme.backgroundKind === "video");

  const acceptDrop = (event: DragEvent, targetId?: string) => {
    event.preventDefault();
    const drop = readDrop(event);
    if (!drop) return;
    if (drop.type === "schedule" && targetId) store.moveItem(drop.id, targetId);
    if (drop.type === "library") {
      if (drop.payload.kind === "song") store.addSongItem(drop.payload.id);
      if (drop.payload.kind === "presentation") store.addPresentationItem(drop.payload.id);
      if (drop.payload.kind === "media") store.addMediaItem(drop.payload.id);
    }
  };

  return (
    <div className="workspace" style={{ "--live-w": `${liveWidth}px` } as CSSProperties}>
      <section className="panel schedule">
        <header className="panel-head">
          <div className="schedule-title">
            <span className="eyebrow">Schedule</span>
            <input
              className="name"
              value={store.service?.name || ""}
              placeholder="Schedule name"
              aria-label="Schedule name"
              onChange={(event) => store.renameService(event.target.value)}
            />
          </div>
        </header>
        <div className="schedule-list" onDragOver={(event) => event.preventDefault()} onDrop={(event) => acceptDrop(event)}>
          {store.service?.items.map((entry) => {
            const gone = missingNote(entry, store.songs, store.media, store.presentations);
            return (
            <article
              key={entry.id}
              className={`song-row${entry.id === store.previewItemId ? " on" : ""}${entry.id === store.editingItemId ? " editing" : ""}`}
              onClick={() => store.selectItem(entry.id)}
              onDoubleClick={() => store.goLive(entry.id, 0)}
              onContextMenu={(event: MouseEvent) => {
                if (entry.type !== "song" && entry.type !== "presentation") return;
                event.preventDefault();
                store.selectItem(entry.id);
                setSongMenu({
                  x: Math.min(event.clientX, window.innerWidth - 240),
                  y: Math.min(event.clientY, window.innerHeight - 120),
                  id: entry.id,
                });
              }}
              title={entry.type === "song" ? "Double-click to send to output. Right-click to update or change background" : entry.type === "presentation" ? "Double-click to send to output. Right-click to update" : "Double-click to send to output"}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => { event.stopPropagation(); acceptDrop(event, entry.id); }}
            >
              <Hinted text="Drag to change this item’s place in the schedule.">
                <button type="button" className="grip" draggable onDragStart={(event) => dragSchedule(event, entry.id)} aria-label="Reorder">⋮⋮</button>
              </Hinted>
              <div className="song-copy">
                <strong>{entry.label}</strong>
                {gone && <small className="missing">{gone}</small>}
                <input
                  className="notes"
                  value={entry.notes}
                  placeholder="notes"
                  onChange={(event) => store.setNotes(entry.id, event.target.value)}
                  onClick={(event) => event.stopPropagation()}
                  onDoubleClick={(event) => event.stopPropagation()}
                />
              </div>
              <Hinted text="Removes this item from the schedule. The song or file stays in the library.">
                <button type="button" className="ghost" onClick={(event) => { event.stopPropagation(); store.removeItem(entry.id); }} aria-label="Remove">×</button>
              </Hinted>
            </article>
            );
          })}
          {!store.service?.items.length && <p className="empty">Drop a song, scripture, or media item here.</p>}
        </div>
        {songMenu && (
          <div className="context-menu" style={{ left: songMenu.x, top: songMenu.y }} onPointerDown={(event) => event.stopPropagation()}>
            <button type="button" onClick={() => { store.openScheduleItem(songMenu.id); setSongMenu(null); }}>Update</button>
            {store.service?.items.find((entry) => entry.id === songMenu.id)?.type === "song" && (
              <button type="button" onClick={() => { setSongBackground(songMenu.id); setSongMenu(null); }}>Change background</button>
            )}
          </div>
        )}
        {songBackground && (
          <div className="notice-backdrop" role="presentation" onMouseDown={() => setSongBackground(null)}>
            <div className="notice slide-edit" role="dialog" aria-modal="true" aria-labelledby="song-bg-title" onMouseDown={(event) => event.stopPropagation()}>
              <strong id="song-bg-title">Song background</strong>
              <MediaChoiceGrid
                media={store.media}
                selectedId={store.service?.items.find((entry) => entry.id === songBackground)?.pages.find((page) => page.backgroundMediaId)?.backgroundMediaId}
                onTheme={() => { store.setSongItemBackground(songBackground, null); setSongBackground(null); }}
                onPick={(id) => { store.setSongItemBackground(songBackground, id); setSongBackground(null); }}
              />
              <button type="button" className="btn" onClick={() => setSongBackground(null)}>Close</button>
            </div>
          </div>
        )}
      </section>

      <section className="panel preview-col">
        <header className="panel-head">
          <div>
            <span className="eyebrow">Preview</span>
            <h2>{item?.label || "Nothing selected"}</h2>
          </div>
          <span className="count">{previewPages.length ? `${previewIndex + 1} / ${previewPages.length}` : "—"}</span>
        </header>
        <div className="thumb-grid" ref={thumbGrid}>
          {previewPages.map((page, index) => {
            const look = sectionLook(page.title);
            const startsSection = index === 0 || previewPages[index - 1]?.title !== page.title;
            const canvas = thumbBackground(page, store.media);
            const lines = page.kind === "image" || page.kind === "video" ? [] : page.lines.filter(Boolean);
            return (
              <button
                type="button"
                key={`${page.title}-${index}`}
                className={`${index === previewIndex ? "thumb on" : "thumb"}${dropSlide === index ? " drop" : ""}`}
                onClick={() => {
                  store.setPreviewPage(index);
                  if (item && store.live.liveItemId === item.id) store.jumpLive(index);
                }}
                onDoubleClick={() => { if (item) store.goLive(item.id, index); }}
                onDragOver={(event) => {
                  if (!event.dataTransfer.types.includes("text/plain")) return;
                  event.preventDefault();
                  event.dataTransfer.dropEffect = "copy";
                  setDropSlide(index);
                }}
                onDragLeave={() => setDropSlide((current) => current === index ? null : current)}
                onDrop={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  setDropSlide(null);
                  const drop = readDrop(event);
                  if (drop?.type !== "library" || drop.payload.kind !== "media") return;
                  if (!store.media.some((file) => file.id === drop.payload.id)) return;
                  store.setPreviewPage(index);
                  setDropBackground({ index, mediaId: drop.payload.id });
                }}
                onContextMenu={(event: MouseEvent) => {
                  event.preventDefault();
                  store.setPreviewPage(index);
                  setSlideMenu({
                    x: Math.min(event.clientX, window.innerWidth - 240),
                    y: Math.min(event.clientY, window.innerHeight - 120),
                    index,
                  });
                }}
              >
                <span
                  className="thumb-canvas"
                  style={{
                    backgroundColor: canvas.color || undefined,
                    backgroundImage: canvas.image ? `url("${canvas.image.replace(/"/g, "%22")}")` : undefined,
                  }}
                >
                  {startsSection && look.letter && <i className="thumb-mark">{look.letter}</i>}
                  {page.mediaUrl && page.kind === "video" && <video className="thumb-media" src={page.mediaUrl} muted />}
                  {page.mediaUrl && page.kind !== "video" && page.kind !== "image" && <img className="thumb-media dim" src={page.mediaUrl} alt="" />}
                  <span className="thumb-copy">
                    {page.kind === "bible" && page.title && <b>{scriptureHeading(page.title, page.reference)}</b>}
                    {page.kind !== "lyrics" && page.kind !== "bible" && page.title && <b>{page.title}</b>}
                    {lines.map((line, lineIndex) => <span key={`${line}-${lineIndex}`}>{line}</span>)}
                    {page.reference && page.kind !== "bible" && <small>{page.reference}</small>}
                  </span>
                </span>
                <span className="thumb-bar" style={{ background: look.color }}>
                  <b>{index + 1}</b>
                  {startsSection && page.title && page.kind === "lyrics" ? <span>{page.title.replace(/^\w/, (letter) => letter.toUpperCase())}</span> : null}
                </span>
              </button>
            );
          })}
          {!previewPages.length && <p className="empty">{item ? "This item has no slides." : "Select a schedule item to see its slides."}</p>}
        </div>
        {slideMenu && (
          <div className="context-menu" style={{ left: slideMenu.x, top: slideMenu.y }} onPointerDown={(event) => event.stopPropagation()}>
            {item?.type !== "scripture" && (
              <button type="button" onClick={() => {
                const page = item?.pages[slideMenu.index];
                setSlideEdit({ index: slideMenu.index, title: page?.title || "", text: page?.lines.join("\n") || "" });
                setSlideMenu(null);
              }}>Edit text</button>
            )}
            <button type="button" onClick={() => { setSlideBackground(slideMenu.index); setSlideMenu(null); }}>Change background</button>
            <button type="button" onClick={() => { store.deletePreviewSlide(slideMenu.index); setSlideMenu(null); }}>Delete</button>
          </div>
        )}
        {slideEdit && (
          <div className="notice-backdrop" role="presentation" onMouseDown={() => setSlideEdit(null)}>
            <div className="notice slide-edit" role="dialog" aria-modal="true" aria-labelledby="slide-edit-title" onMouseDown={(event) => event.stopPropagation()}>
              <strong id="slide-edit-title">Edit slide text</strong>
              <input value={slideEdit.title} aria-label="Slide title" onChange={(event) => setSlideEdit({ ...slideEdit, title: event.target.value })} />
              <textarea rows={6} value={slideEdit.text} aria-label="Slide text" onChange={(event) => setSlideEdit({ ...slideEdit, text: event.target.value })} />
              <div className="row-tools">
                <button type="button" className="btn primary" onClick={() => {
                  store.updatePreviewSlide(slideEdit.index, {
                    title: slideEdit.title,
                    lines: slideEdit.text.replace(/\r\n/g, "\n").split("\n").map((line) => line.trim()).filter(Boolean),
                  });
                  setSlideEdit(null);
                }}>Save</button>
                <button type="button" className="btn" onClick={() => setSlideEdit(null)}>Cancel</button>
              </div>
            </div>
          </div>
        )}
        {slideBackground !== null && (
          <div className="notice-backdrop" role="presentation" onMouseDown={() => setSlideBackground(null)}>
            <div className="notice slide-edit" role="dialog" aria-modal="true" aria-labelledby="slide-bg-title" onMouseDown={(event) => event.stopPropagation()}>
              <strong id="slide-bg-title">Slide background</strong>
              <label>Color
                <input
                  type="color"
                  value={item?.pages[slideBackground]?.background || previewTheme?.background || "#070b14"}
                  onChange={(event) => store.updatePreviewSlide(slideBackground, { background: event.target.value, backgroundMediaId: null })}
                />
              </label>
              <MediaChoiceGrid
                media={store.media}
                selectedId={item?.pages[slideBackground]?.backgroundMediaId}
                onTheme={() => { store.updatePreviewSlide(slideBackground, { background: null, backgroundMediaId: null }); setSlideBackground(null); }}
                onPick={(id) => { store.updatePreviewSlide(slideBackground, { backgroundMediaId: id, background: null }); setSlideBackground(null); }}
              />
              <button type="button" className="btn" onClick={() => setSlideBackground(null)}>Close</button>
            </div>
          </div>
        )}
        {dropBackground && droppedMedia && (
          <div className="notice-backdrop" role="presentation" onMouseDown={() => setDropBackground(null)}>
            <div className="notice" role="dialog" aria-modal="true" aria-labelledby="drop-bg-title" onMouseDown={(event) => event.stopPropagation()}>
              <strong id="drop-bg-title">Use as slide background?</strong>
              <p>Use {droppedMedia.name} as the background for slide {dropBackground.index + 1}?</p>
              <div className="row-tools">
                <button type="button" className="btn primary" onClick={() => {
                  store.updatePreviewSlide(dropBackground.index, { backgroundMediaId: dropBackground.mediaId, background: null });
                  setDropBackground(null);
                }}>Use as background</button>
                <button type="button" className="btn" onClick={() => setDropBackground(null)}>Cancel</button>
              </div>
            </div>
          </div>
        )}
      </section>

      <div className="splitter v" role="separator" aria-orientation="vertical" aria-label="Resize live column" title="Drag to resize" onPointerDown={resizeLive} />

      <section className="panel live-col" style={{ "--live-monitor-h": `${monitorHeight}px` } as CSSProperties}>
        <header className="panel-head">
          <div>
            <span className="eyebrow">Live</span>
            <h2>{store.live.label}</h2>
          </div>
          <span className={store.onAir ? "live-dot on-air" : "live-dot"}>Live</span>
        </header>
        <div className="live-list">
          {store.live.pages.map((page, index) => {
            const previous = store.live.pages[index - 1];
            const showTitle = page.kind !== "lyrics" || index === 0 || previous?.title !== page.title || previous?.kind !== "lyrics";
            return (
              <button type="button" key={`${page.title}-${index}`} className={index === store.live.pageIndex ? "live-row on" : "live-row"} onClick={() => store.jumpLive(index)}>
                {showTitle && <b>{page.title || `Slide ${index + 1}`}</b>}
                <span>{page.lines.slice(0, 2).join(" / ")}</span>
              </button>
            );
          })}
          {!store.live.pages.length && <p className="empty">Press Live to send the preview to the screen.</p>}
        </div>
        <div className="splitter h live-split" role="separator" aria-orientation="horizontal" aria-label="Resize live preview" title="Drag to resize the live preview" onPointerDown={resizeMonitor} />
        <div className="monitor">
          <Stage state={store.live} transport />
          {liveVideo && (
            <div className="video-controls">
              <Hinted text="Plays the video on the live screen.">
                <button type="button" className={video.playing ? "btn on" : "btn"} onClick={() => store.setVideo({ playing: true })}>Play</button>
              </Hinted>
              <Hinted text="Pauses the video on the live screen.">
                <button type="button" className={video.playing ? "btn" : "btn on"} onClick={() => store.setVideo({ playing: false })}>Pause</button>
              </Hinted>
              <Hinted text="Keeps this video playing continuously.">
                <button type="button" className={video.loop ? "btn on" : "btn"} onClick={() => store.setVideo({ loop: !video.loop })}>Loop</button>
              </Hinted>
              <Hinted text="Mutes the video on the projector.">
                <button type="button" className={video.muted ? "btn on" : "btn"} onClick={() => store.setVideo({ muted: !video.muted })}>Mute</button>
              </Hinted>
              <label className="video-volume">Volume
                <input
                  type="range"
                  min={0}
                  max={100}
                  aria-label="Adjust video volume"
                  value={Math.round(video.volume * 100)}
                  disabled={video.muted}
                  onChange={(event) => store.setVideo({ volume: Number(event.target.value) / 100, muted: false })}
                />
              </label>
            </div>
          )}
          <footer>
            <span>Live output{store.live.black ? " · Black" : store.live.clear ? " · Clear" : store.live.logo ? " · Logo" : ""}</span>
            <div className="pager">
              <Hinted text="Previous live slide. Arrow keys stay inside the current song.">
                <button type="button" onClick={() => store.livePrev()} aria-label="Previous live">‹</button>
              </Hinted>
              <Hinted text="Next live slide. These buttons also walk to the next schedule item.">
                <button type="button" onClick={() => store.liveNext()} aria-label="Next live">›</button>
              </Hinted>
            </div>
          </footer>
        </div>
      </section>
    </div>
  );
}
