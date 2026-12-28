import { useEffect, useLayoutEffect, useRef, useState, type AnimationEvent, type CSSProperties } from "react";
import { formatClock, timerRemaining } from "./slides";
import type { OutputSlide, OutputState, OutputTheme, TransitionStyle } from "./types";

function useScale(fill: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ scale: 0.2, width: 1920, height: 1080 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const width = el.clientWidth;
      const height = el.clientHeight;
      if (!fill) {
        const next = Math.min(width / 1920, height / 1080);
        setBox({ scale: Number.isFinite(next) && next > 0 ? next : 0.2, width: 1920, height: 1080 });
        return;
      }
      const scale = height > 0 ? height / 1080 : 0.2;
      const designWidth = scale > 0 ? width / scale : 1920;
      setBox({
        scale: Number.isFinite(scale) && scale > 0 ? scale : 0.2,
        width: Number.isFinite(designWidth) && designWidth > 0 ? designWidth : 1920,
        height: 1080,
      });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [fill]);
  return { ref, ...box };
}

function useNow(running: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setNow(Date.now()), 200);
    return () => window.clearInterval(id);
  }, [running]);
  return now;
}

function useSlideMotion(slideKey: string, style: TransitionStyle, enabled: boolean) {
  const seen = useRef<string | null>(null);
  const [motion, setMotion] = useState("");
  useEffect(() => {
    if (!enabled) {
      setMotion("");
      return;
    }
    if (seen.current === null && slideKey === "clear") {
      seen.current = slideKey;
      return;
    }
    if (seen.current === slideKey) return;
    if (style === "pan-up" || style === "pan-down" || style === "wipe" || style === "wipe-vertical" || style === "circle") {
      seen.current = slideKey;
      setMotion(style);
      return;
    }
    if (style === "none") {
      seen.current = slideKey;
      setMotion("");
      return;
    }
    setMotion("");
    const id = window.setTimeout(() => {
      seen.current = slideKey;
      setMotion(style);
    }, 0);
    return () => window.clearTimeout(id);
  }, [slideKey, style, enabled]);
  return motion;
}

function Clip({
  src,
  className,
  transport,
  playing,
  loop,
  volume,
  muted,
  audible,
  backdrop,
}: {
  src: string;
  className: string;
  transport: boolean;
  playing: boolean;
  loop: boolean;
  volume: number;
  muted: boolean;
  audible: boolean;
  backdrop?: boolean;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const hear = audible && !muted && volume > 0;
  const shouldLoop = backdrop ? true : loop || !transport;
  const shouldPlay = backdrop ? (transport ? playing : true) : playing;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.loop = shouldLoop;
    if (!transport) return;
    el.muted = !hear;
    el.volume = hear ? Math.min(1, Math.max(0, volume)) : 0;
    if (shouldPlay) {
      if (!backdrop && el.ended) el.currentTime = 0;
      void el.play().catch(() => undefined);
    } else {
      el.pause();
    }
  }, [transport, shouldPlay, shouldLoop, volume, muted, hear, audible, src, backdrop]);
  return (
    <video
      ref={ref}
      className={className}
      src={src}
      autoPlay={shouldPlay || !transport}
      muted={!transport || !hear}
      loop={shouldLoop}
      playsInline
      preload="auto"
      disablePictureInPicture
    />
  );
}

function Backdrop({
  theme,
  transport,
  playing,
  loop,
  volume,
  muted,
  audible,
}: {
  theme: OutputTheme;
  transport: boolean;
  playing: boolean;
  loop: boolean;
  volume: number;
  muted: boolean;
  audible: boolean;
}) {
  if (theme.backgroundUrl && theme.backgroundKind === "video") {
    return (
      <Clip
        key={theme.backgroundUrl}
        className="media cover"
        src={theme.backgroundUrl}
        transport={transport}
        playing={playing}
        loop={loop}
        volume={volume}
        muted={muted}
        audible={audible}
        backdrop
      />
    );
  }
  if (theme.backgroundUrl) return <img key={theme.backgroundUrl} className="media cover" src={theme.backgroundUrl} alt="" />;
  return null;
}

function SlideBody({
  theme,
  slide,
  transport,
  playing,
  loop,
  volume,
  muted,
  audible,
  fit,
}: {
  theme: OutputTheme;
  slide: OutputSlide | null;
  transport: boolean;
  playing: boolean;
  loop: boolean;
  volume: number;
  muted: boolean;
  audible: boolean;
  fit: "contain" | "cover";
}) {
  if (!slide) return null;
  const fullBleed = slide.kind === "image" || slide.kind === "video";
  const mediaFit = fullBleed ? `media ${fit}` : "media cover dim";
  const showText = !fullBleed && (slide.title || slide.lines.some(Boolean) || slide.reference);
  return (
    <>
      {slide.mediaUrl && slide.mediaKind === "video" && (
        <Clip
          key={slide.mediaUrl}
          className={mediaFit}
          src={slide.mediaUrl}
          transport={transport}
          playing={playing}
          loop={loop}
          volume={volume}
          muted={muted}
          audible={audible && fullBleed}
        />
      )}
      {slide.mediaUrl && slide.mediaKind !== "video" && (
        <img className={mediaFit} src={slide.mediaUrl} alt="" />
      )}
      {showText && (() => {
        const vertical = Math.min(100, Math.max(0, theme.vertical ?? 50));
        const textStyle = {
          textAlign: theme.align,
          color: theme.textColor,
          fontFamily: theme.fontFamily,
          textShadow: theme.shadow ? "0 8px 28px rgba(0,0,0,.55)" : undefined,
        } as const;
        return (
          <div className="copy" style={textStyle}>
            <div className="copy-pad" style={{ flexGrow: vertical, flexShrink: 0, flexBasis: 0, minHeight: 0 }} aria-hidden />
            <div className="copy-body" style={{ flex: "0 0 auto" }}>
              {slide.title && slide.kind !== "lyrics" && (
                <div className={slide.kind === "text" ? "title" : "kicker"} style={{ fontSize: slide.kind === "bible" || slide.kind === "text" ? theme.titleSize : Math.round(theme.titleSize * 0.42), color: slide.kind === "bible" ? (theme.titleColor || theme.textColor) : undefined, opacity: slide.kind === "bible" ? 1 : undefined, fontFamily: slide.kind === "bible" ? theme.fontFamily : undefined }}>
                  {slide.title}
                </div>
              )}
              {slide.lines.map((line, index) => (
                <div key={`${line}-${index}`} style={{ fontSize: slide.accent === "title" ? theme.titleSize : theme.bodySize, color: slide.kind === "lyrics" && slide.accent === "title" ? "#ffe14a" : undefined }}>{line}</div>
              ))}
              {slide.reference && <div className="cite" style={slide.kind === "bible" ? { color: theme.titleColor || theme.textColor, fontFamily: theme.fontFamily, fontSize: theme.titleSize, opacity: 1 } : undefined}>{slide.reference}</div>}
            </div>
            <div className="copy-pad" style={{ flexGrow: 100 - vertical, flexShrink: 0, flexBasis: 0, minHeight: 0 }} aria-hidden />
          </div>
        );
      })()}
    </>
  );
}

function isTextSlide(slide: OutputSlide | null) {
  return Boolean(slide && slide.kind !== "image" && slide.kind !== "video" && slide.kind !== "blank");
}

function LyricLines({ theme, slide }: { theme: OutputTheme; slide: OutputSlide | null }) {
  if (!slide) return null;
  return (
    <>
      {slide.title && slide.kind !== "lyrics" && (
        <div className={slide.kind === "text" ? "title" : "kicker"} style={{ fontSize: slide.kind === "bible" || slide.kind === "text" ? theme.titleSize : Math.round(theme.titleSize * 0.42), color: slide.kind === "bible" ? (theme.titleColor || theme.textColor) : undefined, opacity: slide.kind === "bible" ? 1 : undefined, fontFamily: slide.kind === "bible" ? theme.fontFamily : undefined }}>
          {slide.title}
        </div>
      )}
      {slide.lines.map((line, index) => (
        <div key={`${line}-${index}`} style={{ fontSize: slide.accent === "title" ? theme.titleSize : theme.bodySize, color: slide.kind === "lyrics" && slide.accent === "title" ? "#ffe14a" : undefined }}>{line}</div>
      ))}
      {slide.reference && <div className="cite" style={slide.kind === "bible" ? { color: theme.titleColor || theme.textColor, fontFamily: theme.fontFamily, fontSize: theme.titleSize, opacity: 1 } : undefined}>{slide.reference}</div>}
    </>
  );
}

function LyricPan({ theme, current, previous, pan, ms }: {
  theme: OutputTheme;
  current: OutputSlide | null;
  previous: OutputSlide | null;
  pan: "pan-up" | "pan-down";
  ms: string;
}) {
  const outRef = useRef<HTMLDivElement>(null);
  const inRef = useRef<HTMLDivElement>(null);
  const [motion, setMotion] = useState({ from: "0px", to: "0px", clip: 0 });
  useLayoutEffect(() => {
    const outH = outRef.current?.offsetHeight ?? 0;
    const inH = inRef.current?.offsetHeight ?? 0;
    const clip = pan === "pan-up" ? outH || inH : inH || outH;
    setMotion(pan === "pan-up"
      ? { from: "0px", to: `${-outH}px`, clip }
      : { from: `${-inH}px`, to: "0px", clip });
  }, [pan, current, previous]);
  const vertical = Math.min(100, Math.max(0, theme.vertical ?? 50));
  const textStyle: CSSProperties = {
    textAlign: theme.align,
    color: theme.textColor,
    fontFamily: theme.fontFamily,
    textShadow: theme.shadow ? "0 8px 28px rgba(0,0,0,.55)" : undefined,
  };
  const down = pan === "pan-down";
  const trackStyle = { "--pan-from": motion.from, "--pan-to": motion.to, "--slide-ms": ms } as CSSProperties;
  return (
    <div className="copy" style={textStyle}>
      <div className="copy-pad" style={{ flexGrow: vertical, flexShrink: 0, flexBasis: 0, minHeight: 0 }} aria-hidden />
      <div className="lyric-clip" style={{ height: motion.clip || undefined }}>
        <div className={motion.clip ? "lyric-track" : "lyric-track idle"} style={trackStyle}>
          {down && <div className="copy-body" ref={inRef}><LyricLines theme={theme} slide={current} /></div>}
          <div className="copy-body" ref={outRef}><LyricLines theme={theme} slide={previous} /></div>
          {!down && <div className="copy-body" ref={inRef}><LyricLines theme={theme} slide={current} /></div>}
        </div>
      </div>
      <div className="copy-pad" style={{ flexGrow: 100 - vertical, flexShrink: 0, flexBasis: 0, minHeight: 0 }} aria-hidden />
    </div>
  );
}

type HeldFrame = {
  key: string;
  kind: "live" | "black" | "logo";
  slide: OutputSlide | null;
  logoUrl?: string;
  theme: OutputTheme;
};

const COVER_FADE_MS = 1600;

function liveItemIdOf(view: string) {
  if (!view.startsWith("live:")) return null;
  const body = view.slice(5);
  const cut = body.lastIndexOf(":");
  return cut >= 0 ? body.slice(0, cut) : body;
}

function sameLiveItem(from: string, to: string) {
  const left = liveItemIdOf(from);
  const right = liveItemIdOf(to);
  return Boolean(left && right && left === right);
}

function coverPlate(theme: OutputTheme, black: boolean): CSSProperties {
  if (black) return { backgroundColor: "#000" };
  const plate: CSSProperties = { backgroundColor: theme.background };
  if (theme.backgroundUrl && theme.backgroundKind !== "video") {
    plate.backgroundImage = `url("${theme.backgroundUrl.replace(/"/g, "%22")}")`;
    plate.backgroundSize = "cover";
    plate.backgroundPosition = "center";
  }
  return plate;
}

function RevealPlate({ plate }: { plate?: CSSProperties }) {
  if (!plate) return null;
  return <div className="reveal-plate" style={plate} aria-hidden />;
}

function HeldLayer({ frame, className, theme, clip, ms, plate, fit, scene }: {
  frame: HeldFrame;
  className: string;
  theme: OutputTheme;
  clip: { transport: boolean; playing: boolean; loop: boolean; volume: number; muted: boolean; audible: boolean };
  ms: string;
  plate?: CSSProperties;
  fit: "contain" | "cover";
  scene?: boolean;
}) {
  if (frame.kind === "live") {
    const heldTheme = frame.theme || theme;
    return (
      <div className={className} style={{ ["--slide-ms" as string]: ms, background: scene ? heldTheme.background : undefined, ...plate }}>
        {scene && <Backdrop theme={heldTheme} {...clip} />}
        {scene && (heldTheme.backgroundUrl || frame.slide?.mediaUrl) && <div className="scrim" />}
        <RevealPlate plate={plate} />
        {plate && heldTheme.backgroundUrl && <div className="scrim" />}
        <SlideBody theme={heldTheme} slide={frame.slide} fit={fit} {...clip} />
      </div>
    );
  }
  return (
    <div className={className} style={{ ["--slide-ms" as string]: ms, background: "#000" }}>
      {frame.kind === "logo" && frame.logoUrl && <img className={`media ${fit}`} src={frame.logoUrl} alt="" />}
    </div>
  );
}

export function Stage({ state, audience = false, transport = false }: { state: OutputState; audience?: boolean; transport?: boolean }) {
  const { ref, scale, width, height } = useScale(audience);
  const fit = audience ? "cover" : "contain";
  const now = useNow(state.timer.running);
  const page = state.pages[state.pageIndex] ?? null;
  const theme = state.theme;
  const video = state.video ?? { playing: true, loop: true, volume: 1, muted: false };
  const clip = {
    transport,
    playing: video.playing,
    loop: video.loop,
    volume: video.volume,
    muted: video.muted ?? false,
    audible: audience,
  };
  const view = state.black ? "black" : state.logo ? "logo" : state.clear || !state.liveItemId ? "clear" : `live:${state.liveItemId}:${state.pageIndex}`;
  const prevView = useRef(view);
  const [seenView, setSeenView] = useState(view);
  const [coverFade, setCoverFade] = useState(false);
  const [sceneHold, setSceneHold] = useState(false);
  const settledScene = useRef(false);
  const coverFrame = useRef<HeldFrame | null>(null);
  if (view !== seenView) {
    const fromCover = seenView === "logo" || seenView === "black";
    setSeenView(view);
    setCoverFade(!sameLiveItem(view, seenView));
    setSceneHold(fromCover && view.startsWith("live"));
    settledScene.current = false;
  }
  const style = coverFade ? "fade" : (state.transition || "none");
  const motion = useSlideMotion(view, style, transport);
  const durationMs = coverFade ? COVER_FADE_MS : (state.transitionMs || 600);
  const ms = `${durationMs}ms`;
  const pan = style === "pan-up" || style === "pan-down" ? style : null;
  const reveal = style === "wipe" || style === "wipe-vertical" || style === "circle";
  const nextHeld: HeldFrame | null = view === "black" || view === "logo" || view.startsWith("live")
    ? { key: view, kind: view === "black" ? "black" : view === "logo" ? "logo" : "live", slide: page, logoUrl: state.logoUrl, theme }
    : null;
  const heldRef = useRef<HeldFrame | null>(null);
  const nextHeldRef = useRef(nextHeld);
  nextHeldRef.current = nextHeld;
  const [leaving, setLeaving] = useState<HeldFrame | null>(null);
  useLayoutEffect(() => {
    if (prevView.current === view) return;
    const previous = heldRef.current;
    const pageChange = sameLiveItem(view, prevView.current);
    if (!pageChange && transport && previous && previous.key !== view) setLeaving(previous);
    else if (pageChange && transport && (pan || reveal) && previous && previous.key !== view) setLeaving(previous);
    else setLeaving(null);
  }, [view, transport, pan, reveal]);
  useEffect(() => {
    prevView.current = view;
    heldRef.current = nextHeldRef.current;
  }, [view]);
  useEffect(() => {
    if (!leaving) return;
    const timer = window.setTimeout(() => setLeaving(null), durationMs + (reveal ? 80 : 0));
    return () => window.clearTimeout(timer);
  }, [leaving, durationMs, reveal]);
  useEffect(() => {
    if (!coverFade) {
      setSceneHold(false);
      return;
    }
    const timer = window.setTimeout(() => setCoverFade(false), COVER_FADE_MS);
    return () => window.clearTimeout(timer);
  }, [coverFade, view]);
  const showProgram = view.startsWith("live") || view === "black" || view === "logo" || leaving?.kind === "live";
  const showLiveLayer = view.startsWith("live");
  const motionClass = motion && motion !== "pan-up" && motion !== "pan-down" ? `slide-layer anim-${motion}` : "slide-layer";
  const textSlide = view.startsWith("live") && isTextSlide(page);
  const enterClass = sceneHold || settledScene.current
    ? "slide-layer"
    : coverFade
    ? "slide-layer anim-fade"
    : pan
      ? (leaving && !textSlide ? `slide-layer anim-${pan}` : "slide-layer")
      : reveal
        ? (leaving ? `slide-layer anim-${style}` : "slide-layer")
        : motionClass;
  const clearFade = view === "clear" && coverFade && Boolean(leaving);
  const onRevealEnd = (event: AnimationEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget) return;
    const name = event.animationName;
    if (name !== "rise-wipe" && name !== "rise-wipe-vertical" && name !== "rise-circle") return;
    setLeaving(null);
  };
  const exitClass = pan === "pan-down" ? "slide-layer pan-out-down" : pan === "pan-up" ? "slide-layer pan-out-up" : "slide-layer";
  const lyricPan = Boolean(pan && leaving?.kind === "live" && view.startsWith("live") && isTextSlide(leaving.slide) && isTextSlide(page));
  const itemCrossfade = Boolean(transport && coverFade && leaving?.kind === "live" && view.startsWith("live") && !sameLiveItem(leaving.key, view));
  const heldCover = leaving && (leaving.kind === "logo" || leaving.kind === "black")
    ? leaving
    : heldRef.current && (heldRef.current.kind === "logo" || heldRef.current.kind === "black")
      ? heldRef.current
      : null;
  if (sceneHold && heldCover) coverFrame.current = heldCover;
  if (!sceneHold) coverFrame.current = null;
  const coverToLive = Boolean(transport && sceneHold && view.startsWith("live") && (heldCover || coverFrame.current));
  const heldLogo = heldCover || coverFrame.current;
  const sceneFade = itemCrossfade || coverToLive;
  if (sceneHold) settledScene.current = true;
  const plate = reveal && leaving ? coverPlate(theme, view === "black" || view === "logo") : undefined;
  const rootBackground = view === "black" || view === "logo" ? "#000" : itemCrossfade && leaving ? leaving.theme.background : theme.background;
  return (
    <div className={audience ? "frame audience" : "frame"} ref={ref} style={{ ["--stage-w" as string]: `${width}px` }}>
      <div className="pixel" style={{ width, height, marginLeft: -width / 2, marginTop: -height / 2, transform: `scale(${scale})` }}>
        <div className="slide-root" style={{ width, height, background: rootBackground, fontFamily: theme.fontFamily }}>
          {coverToLive && heldLogo && <HeldLayer frame={heldLogo} className="slide-layer" theme={theme} clip={clip} ms={ms} fit={fit} />}
          {itemCrossfade && leaving && <HeldLayer frame={leaving} className="slide-layer" theme={theme} clip={clip} ms={ms} fit={fit} scene />}
          {showProgram && (
            <div className={sceneFade ? "slide-layer anim-fade" : undefined} style={sceneFade ? { ["--slide-ms" as string]: ms, background: coverToLive ? theme.background : undefined } : undefined}>
              <Backdrop theme={theme} {...clip} />
              {(theme.backgroundUrl || page?.mediaUrl) && <div className="scrim" />}
              {coverToLive && showLiveLayer && <SlideBody theme={theme} slide={page} fit={fit} {...clip} />}
            </div>
          )}
          {lyricPan && pan && (
            <div className="slide-layer">
              <LyricPan theme={theme} current={page} previous={leaving?.slide ?? null} pan={pan} ms={ms} />
            </div>
          )}
          {!lyricPan && leaving && !itemCrossfade && !coverToLive && <HeldLayer frame={leaving} className={clearFade ? "slide-layer anim-fade-out" : exitClass} theme={theme} clip={clip} ms={ms} fit={fit} plate={reveal && leaving.kind === "live" ? coverPlate(theme, false) : undefined} />}
          {!lyricPan && showLiveLayer && !coverToLive && (
            <div key={view} className={view.startsWith("live") ? enterClass : "slide-layer"} style={{ ["--slide-ms" as string]: ms, ...plate }} onAnimationEnd={reveal ? onRevealEnd : undefined}>
              <RevealPlate plate={plate} />
              {plate && theme.backgroundUrl && view.startsWith("live") && <div className="scrim" />}
              <SlideBody theme={theme} slide={page} fit={fit} {...clip} />
            </div>
          )}
          {(view === "black" || view === "logo") && (
            <div key={view} className={enterClass} style={{ ["--slide-ms" as string]: ms, background: "#000" }} onAnimationEnd={reveal ? onRevealEnd : undefined}>
              <RevealPlate plate={plate} />
              {view === "logo" && state.logoUrl && <img className={`media ${fit}`} src={state.logoUrl} alt="" />}
            </div>
          )}
          {clearFade && (
            <div key="clear-fade" className={transport ? "slide-layer anim-fade" : "slide-layer"} style={{ ["--slide-ms" as string]: ms, ...coverPlate(theme, false) }} />
          )}
          {!state.black && !state.logo && state.alert.visible && (state.alert.title || state.alert.subtitle) && (
            <div className="lower" style={{ background: theme.lowerBg, color: theme.lowerText }}>
              {state.alert.title && <strong>{state.alert.title}</strong>}
              {state.alert.subtitle && <span>{state.alert.subtitle}</span>}
            </div>
          )}
          {!state.black && !state.logo && state.timer.visible && (
            <div className="timer-chip">
              <small>{state.timer.label || "Timer"}</small>
              <b>{formatClock(timerRemaining(state.timer, now))}</b>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}