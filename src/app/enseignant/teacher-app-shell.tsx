import type { ReactNode } from "react";
import { BrandLogo } from "@/components/brand-logo";
import { BrandProvider } from "@/components/brand-provider";
import { ShellScrollGuard } from "@/components/shell-scroll-guard";
import { SidebarToggle } from "@/components/sidebar-toggle";
import { getBrand } from "@/lib/brand";
import { getTeacherAffiliationLabel } from "@/lib/teacher-assignments";
import { titreEnseignant } from "@/lib/teacher-title";
import { IconeDeconnexion } from "@/features/tiroir/icones";
import { logoutTeacherAction } from "./actions";
import { TeacherMobileMenu } from "./teacher-mobile-menu";
import { TeacherSidebarNav } from "./teacher-sidebar-nav";
import { TeacherBell } from "./teacher-bell";
import { TeacherLiveBridge } from "./teacher-live-bridge";
import { getTeacherUnreadCount } from "@/features/encadrement/server/notifications";
import { getUnreadCounter } from "@/features/encadrement/server/messaging-service";
import { getSurveillancesEnseignant } from "@/features/surveillances/server/surveillances";
import { getTeacherAssignments } from "@/lib/teacher-assignments";

type TeacherIdentity = { id: string; firstName: string; lastName: string; teacherNumber: string; email: string; gradeCode?: string | null };

export async function TeacherAppShell({
  teacher,
  children,
  shellClassName = "",
}: {
  teacher: TeacherIdentity;
  children: ReactNode;
  shellClassName?: string;
}) {
  const brand = await getBrand();
  const affiliationLabel = await getTeacherAffiliationLabel(
    teacher.id,
    brand.profilEtablissement,
    brand.extra?.structure as never,
  );
  const initials = `${teacher.firstName.charAt(0)}${teacher.lastName.charAt(0)}`.toUpperCase();
  const fullName = `${teacher.firstName} ${teacher.lastName}`;
  const titre = titreEnseignant(teacher.gradeCode);
  const [notifUnread, msgUnread, surveillances, assignments] = await Promise.all([
    getTeacherUnreadCount(teacher.id),
    getUnreadCounter({ role: "enseignant", id: teacher.id }),
    getSurveillancesEnseignant(teacher.id),
    getTeacherAssignments(teacher.id),
  ]);
  const aSurveillances = surveillances.length > 0;
  const aEmploiDuTemps = assignments.length > 0;

  return (
    <BrandProvider brand={brand}>
      <div className={`phone app-shell teacher-shell ${shellClassName}`.trim()}>
        <ShellScrollGuard />
        <TeacherLiveBridge />
        <aside id="menu-app" className="app-sidebar brand-head">
          <div className="nav-list-head relative z-10 grid shrink-0 items-center px-3 pt-5" style={{ gridTemplateColumns: "44px 1fr" }}>
            <BrandLogo size={44} />
            <div className="min-w-0 text-center leading-tight">
              <p className="text-lg font-bold text-white">{brand.appName}</p>
              <p className="text-xs text-white/85">{brand.schoolName}</p>
            </div>
          </div>
          <p className="nav-list-program relative z-10 shrink-0 px-3 pt-[14px] text-center text-[13px] text-white/85">Espace enseignant</p>
          {affiliationLabel && (
            <p className="relative z-10 shrink-0 px-2 pt-1 text-center text-[13px] text-white/85">{affiliationLabel}</p>
          )}
          <div className="relative z-10 mx-5 mt-4 h-px shrink-0 bg-white/20" />
          <TeacherSidebarNav msgUnread={msgUnread} aSurveillances={aSurveillances} aEmploiDuTemps={aEmploiDuTemps} />
          <div className="relative z-10 mx-5 h-px shrink-0 bg-white/20" />
          <form action={logoutTeacherAction} suppressHydrationWarning className="nav-list-logout relative z-10 shrink-0 px-3 py-3">
            <button type="submit" className="flex min-h-11 w-full items-center justify-center gap-3.5 rounded-lg px-3 text-sm font-medium text-white hover:bg-white/10"><IconeDeconnexion size={22} /><span>Déconnexion</span></button>
          </form>
        </aside>

        <header className="topbar brand-head">
          <div className="topbar-trigger relative z-10 flex items-center justify-self-start"><TeacherMobileMenu affiliationLabel={affiliationLabel} msgUnread={msgUnread} aSurveillances={aSurveillances} aEmploiDuTemps={aEmploiDuTemps} /><SidebarToggle /></div>
          <div className="topbar-brand relative z-10 flex min-w-0 max-w-[min(44vw,240px)] items-center gap-2 justify-self-center text-center">
            <div className="min-w-0 text-center leading-tight">
              <p className="truncate text-[0.9375rem] font-bold">{brand.appName}</p>
              <p className="topbar-brand-school text-[0.6875rem] text-white/80" title={brand.schoolName}>{brand.schoolName}</p>
            </div>
          </div>
          <div className="topbar-actions relative z-10 flex items-center justify-self-end gap-2">
            <TeacherBell initialUnread={notifUnread} />
            <span className="hidden flex-col justify-center text-right text-xs leading-[1.25] text-white sm:flex"><span className="whitespace-nowrap font-semibold">{titre} {fullName}</span><span className="whitespace-nowrap text-white/75">{teacher.teacherNumber}</span></span>
            <span title={fullName} aria-label={fullName} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-[13px] font-bold leading-none whitespace-nowrap text-[var(--brand)] ring-2 ring-white/30">{initials}</span>
          </div>
        </header>

        <main className="app-main" style={{ paddingBottom: 0 }}>{children}</main>
      </div>
    </BrandProvider>
  );
}
