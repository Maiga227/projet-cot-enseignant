"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { logoutAction } from "@/app/actions";

const items = [
  { href: "/tableau-de-bord", label: "Accueil" },
  { href: "/emploi-du-temps", label: "Emploi du temps" },
  { href: "/notes", label: "Notes & Résultats" },
  { href: "/choix-filiere", label: "Choix de filière" },
  { href: "/absences", label: "Absences" },
  { href: "/sanctions", label: "Sanctions & Convocations" },
  { href: "/documents", label: "Documents" },
  { href: "/historique", label: "Historique" },
  { href: "/annonces", label: "Annonces & Avis" },
  { href: "/profil", label: "Mon Profil" },
];

export function NavDrawer({ name, studentNumber }: { name: string; studentNumber: string }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  return (
    <>
      <button
        type="button"
        aria-label="Ouvrir le menu"
        aria-expanded={open}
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
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-[#0b1d33]/45"
          />
          <nav className="relative flex w-[82%] max-w-[320px] flex-col bg-white">
            <div className="brand-head px-4 pb-4 pt-5">
              <p className="text-[1.0625rem] font-bold">SchoolApp</p>
              <p className="text-[0.75rem] text-white/80">ENSAM Meknès</p>
              <p className="mt-3 text-[0.8125rem] font-semibold">{name}</p>
              <p className="text-[0.6875rem] text-white/75">Apogée {studentNumber}</p>
            </div>

            <ul className="flex-1 overflow-y-auto py-2">
              {items.map((item) => {
                const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className={`flex items-center justify-between px-4 py-3 text-[0.9375rem] ${
                        active
                          ? "border-l-[3px] border-[var(--brand)] bg-[#eef3f9] font-semibold text-[var(--brand)]"
                          : "border-l-[3px] border-transparent text-[#26313d]"
                      }`}
                    >
                      {item.label}
                      <span aria-hidden="true" className="text-[#a9b6c4]">
                        ›
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>

            <form action={logoutAction} className="border-t border-[var(--border)] p-3">
              <button className="h-11 w-full rounded-md border border-[var(--border)] text-[0.875rem] font-semibold text-[var(--err-text)]">
                Se déconnecter
              </button>
            </form>
          </nav>
        </div>
      )}
    </>
  );
}
