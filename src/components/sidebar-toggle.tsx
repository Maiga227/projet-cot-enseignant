"use client";

import { useEffect, useState } from "react";

const STOCKAGE = "uconnect:sidebar-collapsed";

/**
 * Bouton hamburger des écrans larges (≥ 1024 px) : replie ou déplie le menu
 * latéral permanent. L'état est mémorisé dans le navigateur. Sur mobile et
 * tablette, le bouton reste masqué (le tiroir garde son propre déclencheur).
 */
export function SidebarToggle() {
  const [replie, setReplie] = useState(false);

  useEffect(() => {
    let stocke = false;
    try {
      stocke = window.localStorage.getItem(STOCKAGE) === "1";
    } catch {
      stocke = false;
    }
    setReplie(stocke);
    document.querySelector(".app-shell")?.classList.toggle("sidebar-collapsed", stocke);
  }, []);

  const basculer = () => {
    setReplie((precedent) => {
      const suivant = !precedent;
      document.querySelector(".app-shell")?.classList.toggle("sidebar-collapsed", suivant);
      try {
        window.localStorage.setItem(STOCKAGE, suivant ? "1" : "0");
      } catch {
        // Stockage indisponible : l'état reste valable pour cette page.
      }
      return suivant;
    });
  };

  return (
    <button
      type="button"
      onClick={basculer}
      aria-label={replie ? "Déplier le menu" : "Replier le menu"}
      aria-expanded={!replie}
      aria-controls="menu-app"
      title={replie ? "Déplier le menu" : "Replier le menu"}
      className="sidebar-toggle h-11 w-11 shrink-0 items-center justify-center rounded-md text-white"
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
        <path d="M4 7h16M4 12h16M4 17h16" />
      </svg>
    </button>
  );
}
