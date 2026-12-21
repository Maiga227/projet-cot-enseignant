import Link from "next/link";
import { forbidden } from "next/navigation";
import type { ReactNode } from "react";
import { BrandLogo } from "@/components/brand-logo";
import { BrandProvider } from "@/components/brand-provider";
import { ShellScrollGuard } from "@/components/shell-scroll-guard";
import { SidebarToggle } from "@/components/sidebar-toggle";
import { getBrand } from "@/lib/brand";
import { logoutAction } from "@/app/actions";

import { IconeDeconnexion } from "@/features/tiroir/icones";
import { getUnreadCounter } from "@/features/encadrement/server/messaging-service";
import { menuDoctorant } from "@/features/doctorant/domain/capacites";
import { estDoctorant, getMoi, type EtudiantSession } from "@/features/doctorant/server/moi";
import { DoctorantAvatarMenu, DoctorantSidebarNav } from "./doctorant-nav";
import { DoctorantMobileMenu } from "./doctorant-mobile-menu";

/**
 * Coquille de l'Espace doctorant : même structure et mêmes classes que
 * l'Espace enseignant. Le menu vient uniquement des capacités.
 */
export async function DoctorantAppShell({
  student,
  children,
  shellClassName = "",
}: {
  student: EtudiantSession;
  children: ReactNode;
  shellClassName?: string;
}) {
  if (!estDoctorant(student)) forbidden();

  const brand = await getBrand();
  const moi = await getMoi(student);
  const entrees = menuDoctorant(moi.capacites);
  const msgUnread = await getUnreadCounter({ role: "etudiant", id: student.id });
  const initials = `${student.firstName.charAt(0)}${student.lastName.charAt(0)}`.toUpperCase();
  const fullName = `${student.firstName} ${student.lastName}`;
  const notifUnread = student.unreadNotifs ?? 0;

  return (
    <BrandProvider brand={brand}>
      <div className={`phone app-shell teacher-shell doctorant-shell ${shellClassName}`.trim()}>
        <ShellScrollGuard />
        <aside id="menu-app" className="app-sidebar brand-head">
          <div
            className="nav-list-head relative z-10 grid shrink-0 items-center px-3 pt-5"
            style={{ gridTemplateColumns: "44px 1fr" }}
          >
            <BrandLogo size={44} />
            <div className="min-w-0 text-center leading-tight">
              <p className="text-lg font-bold text-white">{brand.appName}</p>
              <p className="text-xs text-white/85">{brand.schoolName}</p>
            </div>
          </div>
          <p className="nav-list-program relative z-10 shrink-0 px-3 pt-[14px] text-center text-[13px] text-white/85">
            Espace doctorant
          </p>
          {moi.affiliation && (
            <p className="relative z-10 shrink-0 px-2 pt-1 text-center text-[13px] text-white/85">{moi.affiliation}</p>
          )}
          <div className="relative z-10 mx-5 mt-4 h-px shrink-0 bg-white/20" />
          <DoctorantSidebarNav entrees={entrees} msgUnread={msgUnread} />
          <div className="relative z-10 mx-5 h-px shrink-0 bg-white/20" />
          <form action={logoutAction} className="nav-list-logout relative z-10 shrink-0 px-3 py-3">
            <button
              type="submit"
              className="flex min-h-11 w-full items-center justify-center gap-3.5 rounded-lg px-3 text-sm font-medium text-white hover:bg-white/10"
            >
              <IconeDeconnexion size={22} />
              <span>Déconnexion</span>
            </button>
          </form>
        </aside>

        <header className="topbar brand-head">
          <div className="topbar-trigger relative z-10 flex items-center justify-self-start">
            <DoctorantMobileMenu entrees={entrees} affiliationLabel={moi.affiliation} msgUnread={msgUnread} />
            <SidebarToggle />
          </div>
          <div className="topbar-brand relative z-10 flex min-w-0 max-w-[min(44vw,240px)] items-center gap-2 justify-self-center text-center">
            <div className="min-w-0 text-center leading-tight">
              <p className="truncate text-[0.9375rem] font-bold">{brand.appName}</p>
              <p className="topbar-brand-school text-[0.6875rem] text-white/80" title={brand.schoolName}>
                {brand.schoolName}
              </p>
            </div>
          </div>
          <div className="topbar-actions relative z-10 flex items-center justify-self-end gap-2">
            <Link
              href="/notifications"
              aria-label={
                notifUnread > 0
                  ? `Notifications, ${notifUnread} non lue${notifUnread > 1 ? "s" : ""}`
                  : "Notifications"
              }
              className="relative flex h-10 w-10 items-center justify-center rounded-full text-white hover:bg-white/10"
            >
              <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M6 9a6 6 0 1 1 12 0c0 4 1.5 5.5 2 6H4c.5-.5 2-2 2-6z" />
                <path d="M10 19a2 2 0 0 0 4 0" />
              </svg>
              {notifUnread > 0 && (
                <span
                  aria-hidden="true"
                  className="absolute right-1 top-1 inline-flex min-w-[17px] items-center justify-center rounded-full bg-[var(--rouge-absent,#c62828)] px-1 text-[10px] font-bold leading-[15px] text-white"
                >
                  {notifUnread > 99 ? "99+" : notifUnread}
                </span>
              )}
            </Link>
            <span className="hidden flex-col justify-center text-right text-xs leading-[1.25] text-white sm:flex">
              <span className="whitespace-nowrap font-semibold">{fullName}</span>
              <span className="whitespace-nowrap text-white/75">{student.studentNumber}</span>
            </span>
            <DoctorantAvatarMenu initials={initials} fullName={fullName} matricule={student.studentNumber} />
          </div>
        </header>

        <main className="app-main" style={{ paddingBottom: 0 }}>
          {children}
        </main>
      </div>
    </BrandProvider>
  );
}
