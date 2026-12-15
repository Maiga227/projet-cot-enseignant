"use client";

import Link from "next/link";
import { useState } from "react";

const links = [
  { href: "/enseignant", label: "Tableau de bord" },
  { href: "/enseignant/enseignements", label: "Mes enseignements" },
];

export function TeacherMobileMenu() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" aria-label="Ouvrir le menu enseignant" aria-expanded={open} onClick={() => setOpen(true)} className="flex h-11 w-11 items-center justify-center rounded-md text-white">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
      </button>
      {open ? (
        <div className="fixed inset-0 z-[100] lg:hidden">
          <button type="button" aria-label="Fermer le menu" onClick={() => setOpen(false)} className="absolute inset-0 bg-slate-900/40" />
          <aside className="brand-head absolute inset-y-0 left-0 flex w-[min(82vw,320px)] flex-col px-4 pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)] shadow-xl">
            <div className="relative z-10 flex items-center justify-between border-b border-white/20 py-5">
              <span className="font-bold">Espace enseignant</span>
              <button type="button" aria-label="Fermer le menu" onClick={() => setOpen(false)} className="flex h-10 w-10 items-center justify-center rounded-md text-white"><span aria-hidden="true" className="text-2xl">×</span></button>
            </div>
            <nav aria-label="Navigation enseignant" className="relative z-10 flex flex-col gap-2 py-4">
              {links.map((link) => <Link key={link.href} href={link.href} onClick={() => setOpen(false)} className="rounded-lg px-3 py-3 text-sm font-medium text-white hover:bg-white/10">{link.label}</Link>)}
            </nav>
          </aside>
        </div>
      ) : null}
    </>
  );
}
