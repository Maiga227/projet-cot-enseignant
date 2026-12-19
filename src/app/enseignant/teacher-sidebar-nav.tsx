"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { badgeUnread } from "@/features/encadrement/domain/types";
import { useTeacherMsgUnread } from "./teacher-unread";

const LIENS = [
  { href: "/enseignant", label: "Tableau de bord" },
  { href: "/enseignant/profil", label: "Mon profil" },
  { href: "/enseignant/enseignements", label: "Mes enseignements" },
  { href: "/enseignant/emploi-du-temps", label: "Emploi du temps" },
  { href: "/enseignant/notes", label: "Notes et évaluations" },
  { href: "/enseignant/support-de-cours", label: "Support de cours" },
  { href: "/enseignant/encadres", label: "Mes encadrés" },
  { href: "/enseignant/messages", label: "Messagerie" },
];

export function TeacherSidebarNav({ msgUnread = 0 }: { msgUnread?: number }) {
  const pathname = usePathname();
  const nonLus = useTeacherMsgUnread(msgUnread);
  return (
    <nav aria-label="Navigation enseignant" className="nav-list-nav relative z-10 flex min-h-0 flex-1 flex-col px-3 py-4">
      <ul className="flex w-full flex-col gap-1">
        {LIENS.map((lien) => {
          const actif =
            lien.href === "/enseignant"
              ? pathname === "/enseignant"
              : pathname === lien.href || pathname.startsWith(`${lien.href}/`);
          const estMessagerie = lien.href === "/enseignant/messages";
          return (
            <li key={lien.href}>
              <Link
                href={lien.href}
                aria-current={actif ? "page" : undefined}
                aria-label={
                  estMessagerie && nonLus > 0 ? `Messagerie, ${nonLus} message${nonLus > 1 ? "s" : ""} non lu${nonLus > 1 ? "s" : ""}` : undefined
                }
                className={`flex min-h-11 items-center rounded-lg px-3 text-sm text-white hover:bg-white/10 ${
                  actif ? "bg-white/15 font-semibold" : "font-medium"
                }`}
              >
                <span className="min-w-0 flex-1 truncate">{lien.label}</span>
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
  );
}
