import type { ReactNode } from "react";

/** Composants d'interface partagés de l'Espace doctorant (mêmes tokens que le reste). */

export function DoctorantFooter() {
  return (
    <footer className="page-foot mt-auto border-t border-[var(--border)] bg-[#eef2f7] px-4 py-3 text-center">
      <p className="foot-note justify-center text-xs text-[#6b7b8c]">U-Connect · Espace doctorant</p>
    </footer>
  );
}

const ROLES: Record<string, string> = {
  cm: "Cours magistral",
  charge_td: "Chargé de TD",
  charge_tp: "Chargé de TP",
  surveillant: "Surveillance",
};

/** Puce de rôle unique, partagée par tous les écrans de séance. */
export function RoleChip({ role, compact = false }: { role: string; compact?: boolean }) {
  const libelle = ROLES[role] ?? role;
  const court = role === "charge_tp" ? "TP" : role === "charge_td" ? "TD" : libelle;
  return (
    <span
      title={libelle}
      className="inline-flex min-h-[24px] shrink-0 items-center whitespace-nowrap rounded-full bg-[#dfe8f7] px-2.5 py-0.5 text-[12px] font-semibold leading-none text-[#1b4a8a]"
    >
      {compact ? court : libelle}
    </span>
  );
}

export function StatutPuce({ label }: { label: string }) {
  return (
    <span className="inline-flex min-h-[24px] shrink-0 items-center whitespace-nowrap rounded-full bg-[#edf0f5] px-2.5 py-0.5 text-[12px] font-semibold leading-none text-[#374151]">
      {label}
    </span>
  );
}

export function InfoBanner({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-[6px] bg-[#edf0f5] px-4 py-3 text-[14px] leading-snug text-[#4b5563]">{children}</p>
  );
}

export function PageHead({ titre, sousTitre, action }: { titre: string; sousTitre?: string; action?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-3 px-4 pb-2 pt-2 md:px-8">
      <div className="min-w-0">
        <h1 className="break-words text-[1.375rem] font-bold leading-tight text-[#16202b] md:text-[1.5rem]">{titre}</h1>
        {sousTitre ? <p className="mt-0.5 text-[13px] text-[#5f7083]">{sousTitre}</p> : null}
      </div>
      {action}
    </header>
  );
}

export function EmptyState({ titre, texte }: { titre: string; texte?: string }) {
  return (
    <div className="px-6 py-10 text-center">
      <p className="text-sm font-semibold text-[#26313d]">{titre}</p>
      {texte ? <p className="mt-1 text-sm text-[#5f7083]">{texte}</p> : null}
    </div>
  );
}

export function dateFr(iso: string): string {
  const d = new Date(iso.length <= 10 ? `${iso}T12:00:00` : iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
}
