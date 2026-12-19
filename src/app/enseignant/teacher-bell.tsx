"use client";

import Link from "next/link";
import { NotificationBadge } from "@/components/notification-badge";

/**
 * Cloche de l'en-tête enseignant : même modèle que côté étudiant — lien vers
 * la page Notifications, pastille des non-lues, rafraîchie par interrogation
 * et par le flux temps réel.
 */
export function TeacherBell({ initialUnread }: { initialUnread: number }) {
  return (
    <Link
      href="/enseignant/notifications"
      data-teacher-bell-link=""
      data-unread={initialUnread}
      aria-label={initialUnread > 0 ? `Notifications, ${initialUnread} non lues` : "Notifications"}
      className="relative flex h-11 w-11 items-center justify-center rounded-full text-white hover:bg-white/10"
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M6.5 9.5a5.5 5.5 0 0 1 11 0c0 4 1.5 5.2 1.5 5.2H5s1.5-1.2 1.5-5.2Z"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path d="M10 18.2a2.2 2.2 0 0 0 4 0" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
      <NotificationBadge
        initialUnread={initialUnread}
        endpoint="/api/enseignant/notifications/unread"
        channel="schoolapp-teacher-notifications"
        eventName="schoolapp:teacher-notif-unread"
        linkSelector="[data-teacher-bell-link]"
        refreshEventName="schoolapp:teacher-refresh-counters"
      />
    </Link>
  );
}
