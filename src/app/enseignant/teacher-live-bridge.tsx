"use client";

import { useEffect } from "react";

/**
 * Relais temps réel de l'espace enseignant : écoute le flux SSE des
 * conversations et met à jour les compteurs (Messagerie + cloche) via des
 * événements fenêtre. Reconnexion automatique par EventSource ; au retour
 * de visibilité, les compteurs sont rafraîchis par interrogation.
 */
export function TeacherLiveBridge() {
  useEffect(() => {
    if (typeof window === "undefined" || typeof EventSource === "undefined") return;
    const source = new EventSource("/api/v1/conversations/flux");

    const onCompteur = (ev: Event) => {
      try {
        const data = JSON.parse((ev as MessageEvent).data) as {
          role?: string;
          count?: number;
          notifications?: number;
        };
        if (data.role !== "enseignant") return;
        if (typeof data.count === "number") {
          window.dispatchEvent(new CustomEvent("schoolapp:teacher-msg-unread", { detail: data.count }));
        }
        if (typeof data.notifications === "number") {
          window.dispatchEvent(new CustomEvent("schoolapp:teacher-notif-unread", { detail: data.notifications }));
        }
      } catch {
        // Charge utile ignorée.
      }
    };
    source.addEventListener("compteur.non_lus", onCompteur);
    source.onerror = () => {
      // EventSource se reconnecte seul ; on rafraîchit les compteurs en attendant.
      window.dispatchEvent(new CustomEvent("schoolapp:teacher-refresh-counters"));
    };

    const onVisible = () => {
      if (document.visibilityState === "visible") {
        window.dispatchEvent(new CustomEvent("schoolapp:teacher-refresh-counters"));
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      source.removeEventListener("compteur.non_lus", onCompteur);
      source.close();
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  return null;
}
