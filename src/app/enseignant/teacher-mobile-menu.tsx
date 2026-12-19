"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { BrandLogo } from "@/components/brand-logo";
import { useBrand } from "@/components/brand-provider";
import { IconeDeconnexion } from "@/features/tiroir/icones";
import { logoutTeacherAction } from "./actions";
import { badgeUnread } from "@/features/encadrement/domain/types";
import { useTeacherMsgUnread } from "./teacher-unread";

const links = [
  { href: "/enseignant", label: "Tableau de bord" },
  { href: "/enseignant/profil", label: "Mon profil" },
  { href: "/enseignant/enseignements", label: "Mes enseignements" },
  { href: "/enseignant/emploi-du-temps", label: "Emploi du temps" },
  { href: "/enseignant/notes", label: "Notes et évaluations" },
  { href: "/enseignant/support-de-cours", label: "Support de cours" },
  { href: "/enseignant/encadres", label: "Mes encadrés" },
  { href: "/enseignant/messages", label: "Messagerie" },
];

type Props = {
  /** Rattachement lu cote serveur (faculte • niveau • parcours). Null : rien sous « Espace enseignant ». */
  affiliationLabel?: string | null;
  /** Messages non lus (badge de l'entrée Messagerie). */
  msgUnread?: number;
};

export function TeacherMobileMenu({ affiliationLabel = null, msgUnread = 0 }: Props) {
  const nonLus = useTeacherMsgUnread(msgUnread);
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

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const onChange = () => {
      if (mq.matches) setOpen(false);
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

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
        className="teacher-mobile-trigger flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-white"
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
                  <p className="drawer-brand-school text-[13px] leading-tight text-white/85">{brand.schoolName}</p>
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
                  {links.map((link) => {
                    const estMessagerie = link.href === "/enseignant/messages";
                    return (
                      <li key={link.href}>
                        <Link
                          href={link.href}
                          onClick={() => setOpen(false)}
                          aria-current={pathname === link.href || pathname.startsWith(`${link.href}/`) ? "page" : undefined}
                          aria-label={
                            estMessagerie && nonLus > 0
                              ? `Messagerie, ${nonLus} message${nonLus > 1 ? "s" : ""} non lu${nonLus > 1 ? "s" : ""}`
                              : undefined
                          }
                          className={`flex min-h-11 items-center rounded-lg px-3 text-sm text-white hover:bg-white/10 ${pathname === link.href || pathname.startsWith(`${link.href}/`) ? "bg-white/15 font-semibold" : "font-medium"}`}
                        >
                          <span className="min-w-0 flex-1 truncate">{link.label}</span>
                          {estMessagerie && nonLus > 0 && (
                            <span
                              aria-hidden="true"
                              className="ml-2 inline-flex min-w-[22px] shrink-0 items-center justify-center rounded-full px-1.5 text-[11px] font-bold leading-[18px]"
                              style={{ backgroundColor: "#ffffff", color: "var(--brand)" }}
                            >
                              {badgeUnread(nonLus)}
                            </span>
                          )}
                        </Link>
                      </li>
                    );
                  })}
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
