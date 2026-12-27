import { useEffect, useRef, useState, type ReactNode } from "react";

const HINT_DELAY_MS = 2000;

export function Hinted({ text, children }: { text: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [place, setPlace] = useState({ top: 0, left: 0, flip: false });
  const wrapRef = useRef<HTMLSpanElement>(null);
  const timerRef = useRef<number>();

  const clearTimer = () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = undefined;
  };

  const hide = () => {
    clearTimer();
    setOpen(false);
  };

  const show = () => {
    const rect = wrapRef.current?.getBoundingClientRect();
    if (!rect) return;
    const flip = rect.right > window.innerWidth - 260;
    setPlace({
      top: Math.min(rect.top, window.innerHeight - 48),
      left: flip ? rect.left - 8 : rect.right + 8,
      flip,
    });
    setOpen(true);
  };

  useEffect(() => {
    const node = wrapRef.current;
    if (!node) return;
    const onEnter = () => {
      clearTimer();
      timerRef.current = window.setTimeout(show, HINT_DELAY_MS);
    };
    node.addEventListener("pointerenter", onEnter);
    node.addEventListener("pointerleave", hide);
    return () => {
      clearTimer();
      node.removeEventListener("pointerenter", onEnter);
      node.removeEventListener("pointerleave", hide);
    };
  }, []);

  return (
    <span ref={wrapRef} className="hinted">
      {children}
      {open && (
        <span
          className={place.flip ? "hint-bubble flip" : "hint-bubble"}
          role="tooltip"
          style={{ top: place.top, left: place.left }}
        >
          {text}
        </span>
      )}
    </span>
  );
}
