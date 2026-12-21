"use client";

import { useEffect } from "react";

/**
 * Garde anti-défilement de la coquille : `.phone`, `main` et le document
 * ne doivent JAMAIS défiler (ni au geste, ni au focus sur iOS).
 * Si un défilement y est détecté, on remet immédiatement à 0.
 * Les seules zones défilantes sont les `.tbl-body` / listes internes,
 * qui ne sont pas touchées ici.
 */
export function ShellScrollGuard() {
  useEffect(() => {
    const reset = () => {
      const elements = [
        document.scrollingElement,
        document.querySelector(".phone"),
        document.querySelector(".app-main"),
        ...Array.from(document.querySelectorAll(".tiroir-entree")),
      ];
      for (const el of elements) {
        if (el && (el.scrollTop !== 0 || el.scrollLeft !== 0)) {
          el.scrollTop = 0;
          el.scrollLeft = 0;
        }
      }
    };
    const options: AddEventListenerOptions = { passive: true, capture: true };
    document.addEventListener("scroll", reset, options);
    window.addEventListener("scroll", reset, options);
    return () => {
      document.removeEventListener("scroll", reset, options);
      window.removeEventListener("scroll", reset, options);
    };
  }, []);

  return null;
}
