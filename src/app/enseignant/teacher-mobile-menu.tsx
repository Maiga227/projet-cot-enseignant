"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { BrandLogo } from "@/components/brand-logo";
import { useBrand } from "@/components/brand-provider";
import { IconeDeconnexion } from "@/features/tiroir/icones";
import { logoutTeacherAction } from "./actions";

const links = [
  { href: "/enseignant", label: "Tableau de bord" },
  { href: "/enseignant/profil", label: "Mon profil" },
  { href: "/enseignant/enseignements", label: "Mes enseignements" },
];

type Props = {
  /** Rattachement lu cote serveur (faculte • niveau • parcours). Null : rien sous « Espace enseignant ». */
  affiliationLabel?: string | null;
};

export function TeacherMobileMenu({ affiliationLabel = null }: Props) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const brand = useBrand();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLElement>(null);

  const fermer = useCallback(() => {
    const phone = document.querySelector<HTMLElement>(".phone");
    phone?.removeAttribute("inert");
    phone?.removeAttribute("aria-hidden");
    setOpen(false);
    triggerRef.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // A partir de l'ordinateur, le menu lateral permanent remplace le tiroir :
  // on referme le tiroir si la fenetre s'elargit pendant qu'il est ouvert.
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const onChange = () => {
      if (mq.matches) setOpen(false);
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // Voile, Echap, focus piege, fond rendu inactif et defilement bloque
  // pendant l'ouverture. Le panneau vit en portail sous <body>, hors de la
  // barre du haut : il couvre donc toute la hauteur de l'ecran.
  useEffect(() => {
    if (!open) return;

    const phone = document.querySelector<HTMLElement>(".phone");
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    if (phone) {
      phone.setAttribute("inert", "");
      phone.setAttribute("aria-hidden", "true");
    }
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
        aria-label="Ouvrir le menu enseignant"
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-white"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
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

            <aside
              ref={panelRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="titre-tiroir-enseignant"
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
                paddingBottom: "env(safe-area-inset-bottom)",
              }}
            >
              <div className="relative z-10 grid shrink-0 items-center px-3 pt-4" style={{ gridTemplateColumns: "44px 1fr 44px" }}>
                <div className="flex items-center justify-start">
                  <BrandLogo size={44} />
                </div>
                <div className="min-w-0 text-center leading-tight">
                  <p id="titre-tiroir-enseignant" className="truncate text-[18px] font-bold leading-[22px] text-white">
                    {brand.appName}
                  </p>
                  <p className="truncate text-[13px] leading-tight text-white/85">{brand.schoolName}</p>
                </div>
                <div className="flex items-center justify-end">
                  <button type="button" aria-label="Fermer le menu" onClick={fermer} className="flex h-11 w-11 items-center justify-center rounded-md text-white">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
                  </button>
                </div>
              </div>

              <p className="relative z-10 shrink-0 px-3 pt-[14px] text-center text-[13px] text-white/85">Espace enseignant</p>
              {affiliationLabel && (
                <p className="relative z-10 shrink-0 px-2 pt-1 text-center text-[13px] text-white/85">{affiliationLabel}</p>
              )}
              <div className="relative z-10 mx-5 mt-4 h-px shrink-0 bg-white/20" />

              <nav aria-label="Navigation enseignant" className="relative z-10 flex min-h-0 flex-1 flex-col px-3 py-4">
                <ul className="flex w-full flex-col gap-1">
                  {links.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        onClick={() => setOpen(false)}
                        aria-current={pathname === link.href ? "page" : undefined}
                        className="flex min-h-11 items-center rounded-lg px-3 text-sm font-medium text-white hover:bg-white/10"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>

              <div className="relative z-10 mx-5 h-px shrink-0 bg-white/20" />
              <form action={logoutTeacherAction} className="relative z-10 shrink-0 px-3 py-3">
                <button type="submit" className="flex min-h-11 w-full items-center justify-center gap-3.5 rounded-lg px-3 text-sm font-medium text-white hover:bg-white/10">
                  <IconeDeconnexion size={22} />
                  <span>Déconnexion</span>
                </button>
              </form>
            </aside>
          </>,
          document.body,
        )}
    </>
  );
}
