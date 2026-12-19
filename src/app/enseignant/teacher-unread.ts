"use client";

import { useEffect, useState } from "react";

/** Compteur de messages non lus du menu enseignant (événement SSE + repli 60 s). */
export function useTeacherMsgUnread(initial: number): number {
  const [count, setCount] = useState(Math.max(0, initial));

  useEffect(() => {
    const apply = (value: number) => setCount(Math.max(0, value));
    const onEvent = (e: Event) => {
      const detail = (e as CustomEvent<number>).detail;
      if (typeof detail === "number") apply(detail);
    };
    const refresh = async () => {
      try {
        const res = await fetch("/api/v1/messages/non-lus/compteur", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as { total?: number };
        if (typeof data.total === "number") apply(data.total);
      } catch {
        // Hors ligne : compteur conservé.
      }
    };
    window.addEventListener("schoolapp:teacher-msg-unread", onEvent);
    window.addEventListener("schoolapp:teacher-refresh-counters", refresh);
    const timer = setInterval(refresh, 60_000);
    return () => {
      window.removeEventListener("schoolapp:teacher-msg-unread", onEvent);
      window.removeEventListener("schoolapp:teacher-refresh-counters", refresh);
      clearInterval(timer);
    };
  }, []);

  return count;
}
