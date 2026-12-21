import { requireStudent } from "@/lib/session";
import { peut } from "@/features/doctorant/domain/capacites";
import { getMoi } from "@/features/doctorant/server/moi";
import { DoctorantAppShell } from "../doctorant-shell";
import { DoctorantFooter, EmptyState, PageHead, RoleChip, dateFr } from "../ui";

export const dynamic = "force-dynamic";

const STATUTS: Record<string, string> = {
  active: "Active",
  a_venir: "À venir",
  terminee: "Terminée",
  revoquee: "Révoquée",
};

export default async function DoctorantAffectationsPage() {
  const student = await requireStudent();
  const moi = await getMoi(student);
  if (!peut(moi.capacites, "seances.voir")) {
    return (
      <DoctorantAppShell student={student}>
        <section className="page">
          <PageHead titre="Mes affectations" />
          <div className="page-scroll min-h-0 flex-1 overflow-y-auto">
            <EmptyState
              titre="Aucune affectation active."
              texte="Vous n'êtes chargé d'aucun TD ni TP pour le moment."
            />
          </div>
          <DoctorantFooter />
        </section>
      </DoctorantAppShell>
    );
  }
  // Uniquement les TD/TP ; jamais de cours magistral pour un doctorant.
  const affectations = moi.affectations.filter((a) => a.type === "TD" || a.type === "TP");
  return (
    <DoctorantAppShell student={student}>
      <section className="page">
        <PageHead
          titre="Mes affectations"
          sousTitre={`${affectations.length} affectation${affectations.length > 1 ? "s" : ""} · TD et TP`}
        />
        <div className="page-scroll min-h-0 flex-1 overflow-y-auto px-4 pb-6 md:px-8">
          <ul className="mx-auto w-full max-w-[1000px] space-y-3" aria-label="Mes affectations">
            {affectations.map((a) => (
              <li key={a.id} className="rounded-[6px] border border-[#dde1e8] bg-white p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[15px] font-bold leading-snug text-[#111827]">
                      <span className="mr-2 text-[13px] font-semibold text-[#1b4a8a]">{a.ue}</span>
                      {a.ueTitre}
                    </p>
                    <p className="mt-1 text-sm text-[#4b5563]">
                      Responsable : {a.responsable.nom} · Groupe{a.groupes.length > 1 ? "s" : ""} {a.groupes.join(", ")}
                    </p>
                    <p className="mt-1 text-[13px] text-[#4b5563]">
                      Du {dateFr(a.du)} au {dateFr(a.au)}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <RoleChip role={a.type === "TP" ? "charge_tp" : "charge_td"} />
                  </div>
                </div>
                <p className="mt-2 text-[12px] font-semibold uppercase tracking-wide text-[#6b7280]">
                  {STATUTS[a.statut] ?? a.statut}
                </p>
              </li>
            ))}
          </ul>
        </div>
        <DoctorantFooter />
      </section>
    </DoctorantAppShell>
  );
}
