import Link from "next/link";
import type { ReactNode } from "react";
import { BrandLogo } from "@/components/brand-logo";
import { BrandProvider } from "@/components/brand-provider";
import { ShellScrollGuard } from "@/components/shell-scroll-guard";
import { getBrand } from "@/lib/brand";
import { getTeacherAffiliationLabel } from "@/lib/teacher-assignments";
import { IconeDeconnexion } from "@/features/tiroir/icones";
import { logoutTeacherAction } from "./actions";
import { TeacherMobileMenu } from "./teacher-mobile-menu";

type TeacherIdentity = { id: string; firstName: string; lastName: string; teacherNumber: string; email: string; gradeCode?: string | null };

export async function TeacherAppShell({ teacher, children }: { teacher: TeacherIdentity; children: ReactNode }) {
  const brand = await getBrand();
  const affiliationLabel = await getTeacherAffiliationLabel(
    teacher.id,
    brand.profilEtablissement,
    brand.extra?.structure as never,
  );
  const initials = `${teacher.firstName.charAt(0)}${teacher.lastName.charAt(0)}`.toUpperCase();
  const fullName = `${teacher.firstName} ${teacher.lastName}`;

  return (
    <BrandProvider brand={brand}>
      <div className="phone app-shell teacher-shell">
        <ShellScrollGuard />
        <aside className="app-sidebar brand-head">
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
          <nav aria-label="Navigation enseignant" className="nav-list-nav relative z-10 flex min-h-0 flex-1 flex-col px-3 py-4">
            <ul className="flex w-full flex-col gap-1">
              <li><Link href="/enseignant" className="flex min-h-11 items-center rounded-lg px-3 text-sm font-medium text-white hover:bg-white/10">Tableau de bord</Link></li>
              <li><Link href="/enseignant/profil" className="flex min-h-11 items-center rounded-lg px-3 text-sm font-medium text-white hover:bg-white/10">Mon profil</Link></li>
              <li><Link href="/enseignant/enseignements" className="flex min-h-11 items-center rounded-lg px-3 text-sm font-medium text-white hover:bg-white/10">Mes enseignements</Link></li>
              <li><Link href="/enseignant/notes" className="flex min-h-11 items-center rounded-lg px-3 text-sm font-medium text-white hover:bg-white/10">Notes et évaluations</Link></li>
            </ul>
          </nav>
          <div className="relative z-10 mx-5 h-px shrink-0 bg-white/20" />
          <form action={logoutTeacherAction} className="nav-list-logout relative z-10 shrink-0 px-3 py-3">
            <button type="submit" className="flex min-h-11 w-full items-center justify-center gap-3.5 rounded-lg px-3 text-sm font-medium text-white hover:bg-white/10"><IconeDeconnexion size={22} /><span>Déconnexion</span></button>
          </form>
        </aside>

        <header className="topbar brand-head">
          <div className="topbar-trigger relative z-10 justify-self-start"><TeacherMobileMenu affiliationLabel={affiliationLabel} /></div>
          <div className="topbar-brand relative z-10 flex min-w-0 max-w-[min(48vw,260px)] items-center gap-2 justify-self-center text-center">
            <div className="min-w-0 text-center leading-tight">
              <p className="truncate text-[0.9375rem] font-bold">{brand.appName}</p>
              <p className="text-[0.6875rem] text-white/80">{brand.schoolName}</p>
            </div>
          </div>
          <div className="topbar-actions relative z-10 flex items-center justify-self-end gap-2">
            <span className="hidden text-right text-xs text-white sm:block"><span className="block font-semibold">{fullName}</span><span className="text-white/75">{teacher.teacherNumber}</span></span>
            <span title={fullName} aria-label={fullName} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-xs font-bold text-[var(--brand)]">{initials}</span>
            <form action={logoutTeacherAction} className="hidden sm:block"><button type="submit" className="min-h-9 rounded-lg border border-white/40 px-3 text-xs font-semibold text-white hover:bg-white/10">Déconnexion</button></form>
          </div>
        </header>

        <main className="app-main">{children}</main>
      </div>
    </BrandProvider>
  );
}
