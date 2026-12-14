"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { logoutAction } from "@/app/actions";
import { Emblem } from "@/components/emblem";
import { ENTREES_MENU, entreeInactive } from "@/features/tiroir/config";
import { IconeDeconnexion } from "@/features/tiroir/icones";

type Props = {
  program: string;
  semester: string;
  /** Vrai quand la campagne est ouverte ou le classement validé. */
  choixFiliereActif: boolean;
};

export function NavDrawer({ program, semester, choixFiliereActif }: Props) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const debutGlissement = useRef<number | null>(null);

  const fermer = useCallback(() => {
    setOpen(false);
    triggerRef.current?.focus();
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // Voile, Échap, focus piégé et défilement bloqué pendant l'ouverture.
  useEffect(() => {
    if (!open) return;

    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        fermer();
        return;
      }
      if (e.key !== "Tab") return;
      const noeuds = panelRef.current?.querySelectorAll<HTMLElement>("a[href], button:not([disabled])");
      if (!noeuds || noeuds.length === 0) return;
      const premier = noeuds[0];
      const dernier = noeuds[noeuds.length - 1];
      if (e.shiftKey && document.activeElement === premier) {
        e.preventDefault();
        dernier.focus();
      } else if (!e.shiftKey && document.activeElement === dernier) {
        e.preventDefault();
        premier.focus();
      }
    };

    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener("keydown", onKey);
    };
  }, [open, fermer]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-label="Ouvrir le menu"
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-white"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 mx-auto flex w-full max-w-[430px]">
          <button
            type="button"
            aria-label="Fermer le menu"
            tabIndex={-1}
            onClick={fermer}
            className="absolute inset-0 bg-[rgba(31,41,55,0.40)]"
          />

          <div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="titre-tiroir"
            tabIndex={-1}
            className="tiroir-entree brand-head relative flex h-full w-[78%] max-w-[320px] flex-col shadow-[6px_0_18px_rgba(12,26,45,0.28)] outline-none"
            onTouchStart={(e) => {
              debutGlissement.current = e.touches[0].clientX;
            }}
            onTouchEnd={(e) => {
              const debut = debutGlissement.current;
              debutGlissement.current = null;
              if (debut === null) return;
              if (e.changedTouches[0].clientX - debut <= -50) fermer();
            }}
          >
            <div className="relative z-10 flex items-start gap-2 pl-5 pr-2 pt-4">
              <div className="flex min-w-0 flex-1 items-center gap-2.5">
                <Emblem size={46} />
                <div className="min-w-0 leading-tight">
                  <p id="titre-tiroir" className="truncate text-[18px] font-bold text-white">
                    SchoolApp
                  </p>
                  <p className="truncate text-[13px] text-white/85">ENSAM Meknès</p>
                </div>
              </div>
              <button
                ref={closeRef}
                type="button"
                aria-label="Fermer le menu"
                onClick={fermer}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-white"
              >
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                  <path d="M6 6l12 12M18 6 6 18" />
                </svg>
              </button>
            </div>

            <p className="relative z-10 truncate px-5 pb-4 pt-2 text-[13px] text-white/85">
              {program} • Semestre {semester}
            </p>

            <div className="relative z-10 mx-5 h-px shrink-0 bg-white/20" />

            <nav aria-label="Menu principal" className="zone-defile relative z-10 min-h-0 flex-1 px-3 py-2">
              <ul>
                {ENTREES_MENU.map((entree) => {
                  const active = pathname === entree.route || pathname.startsWith(`${entree.route}/`);
                  const inactive = entreeInactive(entree, choixFiliereActif);
                  const Icone = entree.Icone;
                  return (
                    <li key={entree.id}>
                      <Link
                        href={entree.route}
                        aria-current={active ? "page" : undefined}
                        aria-label={inactive ? `${entree.libelle}, inactif` : undefined}
                        className={`flex h-[50px] items-center gap-3.5 rounded-[10px] px-3 text-[15px] text-white ${
                          active ? "bg-[rgba(255,255,255,0.14)] font-semibold" : "font-medium"
                        }`}
                        style={inactive ? { opacity: 0.72 } : undefined}
                      >
                        <Icone size={22} />
                        <span className="truncate">{entree.libelle}</span>
                        {inactive && (
                          <span className="ml-auto shrink-0 rounded-full bg-white/20 px-[9px] py-[3px] text-[11px] font-semibold text-white">
                            Inactif
                          </span>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>

            <div className="relative z-10 mx-5 h-px shrink-0 bg-white/20" />

            <form action={logoutAction} className="relative z-10 shrink-0 px-3 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-2">
              <button
                type="submit"
                className="flex h-[50px] w-full items-center gap-3.5 rounded-[10px] px-3 text-[15px] font-medium text-white"
              >
                <IconeDeconnexion size={22} />
                <span>Déconnexion</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
