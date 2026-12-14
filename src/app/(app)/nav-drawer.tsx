"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { logoutAction } from "@/app/actions";
import { BrandLogo } from "@/components/brand-logo";
import { useBrand } from "@/components/brand-provider";
import { ENTREES_MENU, entreeInactive } from "@/features/tiroir/config";
import { IconeDeconnexion } from "@/features/tiroir/icones";

type Props = {
  program: string;
  semester: string;
  /** Vrai quand la campagne est ouverte ou le classement validé. */
  choixFiliereActif: boolean;
};

export function NavDrawer({ program, semester, choixFiliereActif }: Props) {
  const brand = useBrand();
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const debutGlissement = useRef<number | null>(null);

  const fermer = useCallback(() => {
    // Retirer d'abord le fond inerte : un élément sous inert ne peut pas
    // recevoir le focus. Le nettoyage de l'effet refera la même chose.
    const phone = document.querySelector<HTMLElement>(".phone");
    phone?.removeAttribute("inert");
    phone?.removeAttribute("aria-hidden");
    setOpen(false);
    triggerRef.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // Voile, Échap, focus piégé, fond rendu inactif et défilement bloqué
  // pendant l'ouverture. Le panneau vit en portail sous <body>, hors de la
  // barre du haut : il couvre donc toute la hauteur de l'écran.
  useEffect(() => {
    if (!open) return;

    const phone = document.querySelector<HTMLElement>(".phone");
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    if (phone) {
      phone.setAttribute("inert", "");
      phone.setAttribute("aria-hidden", "true");
    }
    // Focus après le premier rendu positionné, sans aucun défilement :
    // sur le conteneur du tiroir, jamais sur un élément profond.
    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        panelRef.current?.focus({ preventScroll: true });
      });
    });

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
        dernier.focus({ preventScroll: true });
      } else if (!e.shiftKey && document.activeElement === dernier) {
        e.preventDefault();
        premier.focus({ preventScroll: true });
      }
    };

    document.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
      document.body.style.overflow = overflow;
      if (phone) {
        phone.removeAttribute("inert");
        phone.removeAttribute("aria-hidden");
      }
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

      {open &&
        createPortal(
          <>
            <button
              type="button"
              aria-label="Fermer le menu"
              tabIndex={-1}
              onClick={fermer}
              className="bg-[rgba(31,41,55,0.40)]"
              style={{
                position: "fixed",
                top: 0,
                right: 0,
                bottom: 0,
                left: 0,
                zIndex: "var(--z-scrim)",
              }}
            />

            <div
              ref={panelRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="titre-tiroir"
              tabIndex={-1}
              className="tiroir-entree brand-head flex flex-col shadow-[6px_0_18px_rgba(12,26,45,0.28)] outline-none"
              style={{
                position: "fixed",
                top: 0,
                bottom: 0,
                left: 0,
                width: "min(78vw, 320px)",
                zIndex: "var(--z-drawer)",
                                paddingTop: "env(safe-area-inset-top)",
                // Hauteur des entrées calculée selon leur nombre (étape 2).
                // Le bas du panneau ne prend que la zone sûre : --bottom-clear
                // ne s'applique jamais au tiroir.
                ["--n" as string]: ENTREES_MENU.length,
                paddingBottom: "env(safe-area-inset-bottom)",
              }}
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
              <div className="relative z-10 grid shrink-0 items-center px-3 pt-4" style={{ gridTemplateColumns: "44px 1fr 44px" }}>
                <div className="flex items-center justify-start">
                  <BrandLogo size={44} />
                </div>
                <div className="min-w-0 text-center leading-tight">
                  <p id="titre-tiroir" className="truncate text-[18px] font-bold leading-[22px] text-white">
                    {brand.appName}
                  </p>
                  <p className="text-[13px] leading-tight text-white/85" style={{
                    whiteSpace: "normal",
                    overflowWrap: "anywhere",
                    display: "-webkit-box",
                    WebkitBoxOrient: "vertical",
                    WebkitLineClamp: 2,
                    lineClamp: 2,
                  }}>{brand.schoolName}</p>
                </div>
                <div className="flex items-center justify-end">
                <button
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
              </div>

              <p className="relative z-10 shrink-0 truncate px-2 pt-[14px] text-center text-[13px] text-white/85">
                {program} • Semestre {semester}
              </p>

              <div className="relative z-10 mx-5 mt-4 h-px shrink-0 bg-white/20" />

              <nav
                aria-label="Menu principal"
                className="zone-defile relative z-10 flex min-h-0 flex-1 flex-col justify-evenly px-3 py-2"
                style={{ overflowY: "auto", overscrollBehavior: "none" }}
              >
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
                          onClick={() => setOpen(false)}
                          className={`flex items-center gap-3.5 rounded-[10px] px-3 text-[15px] text-white ${
                            active ? "bg-[rgba(255,255,255,0.14)] font-semibold" : "font-medium"
                          }`}
                          style={{
                            height: "clamp(38px, calc((100dvh - 212px) / var(--n)), 50px)",
                            ...(inactive ? { opacity: 0.72 } : {}),
                          }}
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

              <form
                action={logoutAction}
                className="relative z-10 shrink-0 px-3 py-[10px]"
                style={{ paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 16px)" }}
              >
                <button
                  type="submit"
                  className="flex w-full items-center justify-center gap-3.5 rounded-[10px] px-3 text-[15px] font-medium text-white"
                  style={{ height: "clamp(38px, calc((100dvh - 212px) / var(--n)), 50px)" }}
                >
                  <IconeDeconnexion size={22} />
                  <span>Déconnexion</span>
                </button>
              </form>
            </div>
          </>,
          document.body,
        )}
    </>
  );
}
