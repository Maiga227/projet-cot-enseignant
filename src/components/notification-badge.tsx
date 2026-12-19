"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Pastille sur la cloche (étape 4.5) : nombre de non-lues sur la barre du haut.
 * - 0 : rien ; 1-9 : le nombre ; 10+ : « 9+ ».
 * - Mise à jour immédiate à la lecture (événement local + BroadcastChannel
 *   pour synchroniser les onglets), repli par interrogation toutes les 60 s.
 * - La pastille est décorative (aria-hidden) : le lien porte le libellé complet,
 *   tenu à jour par le layout via `data-unread` sur le lien cloche.
 * - Paramétrable pour réutiliser exactement le même composant côté enseignant
 *   (autre point d'accès, autre canal de synchronisation).
 */

const CHANNEL = "schoolapp-notifications";
const POLL_MS = 60_000;

function labelFor(unread: number): string {
  return unread >= 10 ? "9+" : String(unread);
}

export function NotificationBadge({
  initialUnread,
  endpoint = "/api/notifications/unread",
  channel: channelName = CHANNEL,
  eventName = "schoolapp:notif-unread",
  linkSelector = "[data-bell-link]",
  refreshEventName,
}: {
  initialUnread: number;
  endpoint?: string;
  channel?: string;
  eventName?: string;
  linkSelector?: string;
  /** Événement qui demande un rafraîchissement immédiat (ex. compteur SSE). */
  refreshEventName?: string;
}) {
  const [unread, setUnread] = useState(initialUnread);
  const channelRef = useRef<BroadcastChannel | null>(null);

  useEffect(() => {
    const apply = (value: number) => {
      setUnread(Math.max(0, value));
      const link = document.querySelector<HTMLAnchorElement>(linkSelector);
      if (link) {
        link.setAttribute(
          "aria-label",
          value > 0 ? `Notifications, ${value} non lues` : "Notifications",
        );
        link.dataset.unread = String(value);
      }
    };
    apply(initialUnread);

    let channel: BroadcastChannel | null = null;
    try {
      channel = new BroadcastChannel(channelName);
      channelRef.current = channel;
      channel.onmessage = (e: MessageEvent) => {
        if (typeof e.data === "number") apply(e.data);
      };
    } catch {
      channel = null;
    }

    const onLocal = (e: Event) => {
      const detail = (e as CustomEvent<number>).detail;
      if (typeof detail === "number") {
        apply(detail);
        channel?.postMessage(detail);
      }
    };
    window.addEventListener(eventName, onLocal);

    const poll = async () => {
      try {
        const res = await fetch(endpoint, { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as { unread?: number };
        if (typeof data.unread === "number") apply(data.unread);
      } catch {
        // Hors ligne : on garde le compteur courant.
      }
    };
    const timer = setInterval(poll, POLL_MS);
    const onRefresh = () => void poll();
    if (refreshEventName) {
      window.addEventListener(refreshEventName, onRefresh);
    }

    return () => {
      window.removeEventListener(eventName, onLocal);
      if (refreshEventName) window.removeEventListener(refreshEventName, onRefresh);
      clearInterval(timer);
      channel?.close();
    };
    // initialUnread ne se relit qu'au montage : ensuite, les événements mènent.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (unread <= 0) return null;

  return (
    <span
      aria-hidden="true"
      data-testid="notification-badge"
      className="notif-badge"
      style={{
        position: "absolute",
        top: "4px",
        right: "2px",
        minWidth: "18px",
        height: "18px",
        padding: "0 5px",
        borderRadius: "9px",
        backgroundColor: "#DC2626",
        color: "#fff",
        fontSize: "10.5px",
        fontWeight: 700,
        lineHeight: "18px",
        textAlign: "center",
        border: "2px solid #1B4F8F",
        boxShadow: "none",
        pointerEvents: "none",
      }}
    >
      {labelFor(unread)}
    </span>
  );
}

/** Émet le nouveau compteur (lecture immédiate + sync entre onglets). */
export function announceUnread(unread: number) {
  window.dispatchEvent(new CustomEvent("schoolapp:notif-unread", { detail: unread }));
}

/** Émet le compteur côté enseignant (les autres composants et onglets suivent). */
export function announceTeacherUnread(unread: number) {
  window.dispatchEvent(new CustomEvent("schoolapp:teacher-notif-unread", { detail: unread }));
}
