"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";

export function NotesScroll({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [showFade, setShowFade] = useState(true);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 2;
      setShowFade(!atBottom);
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", update);
      ro.disconnect();
    };
  }, []);

  return (
    <div className="notes-scroll" ref={ref}>
      {children}
      {showFade ? <div className="notes-scroll-fade" aria-hidden="true" /> : null}
    </div>
  );
}