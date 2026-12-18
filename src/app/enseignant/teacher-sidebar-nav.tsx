"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LIENS = [
  { href: "/enseignant", label: "Tableau de bord" },
  { href: "/enseignant/profil", label: "Mon profil" },
  { href: "/enseignant/enseignements", label: "Mes enseignements" },
  { href: "/enseignant/emploi-du-temps", label: "Emploi du temps" },
  { href: "/enseignant/notes", label: "Notes et évaluations" },
  { href: "/enseignant/support-de-cours", label: "Support de cours" },
];

export function TeacherSidebarNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Navigation enseignant" className="nav-list-nav relative z-10 flex min-h-0 flex-1 flex-col px-3 py-4">
      <ul className="flex w-full flex-col gap-1">
        {LIENS.map((lien) => {
          const actif =
            lien.href === "/enseignant"
              ? pathname === "/enseignant"
              : pathname === lien.href || pathname.startsWith(`${lien.href}/`);
          return (
            <li key={lien.href}>
              <Link
                href={lien.href}
                aria-current={actif ? "page" : undefined}
                className={`flex min-h-11 items-center rounded-lg px-3 text-sm text-white hover:bg-white/10 ${
                  actif ? "bg-white/15 font-semibold" : "font-medium"
                }`}
              >
                {lien.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
