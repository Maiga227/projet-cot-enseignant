import { requireStudent } from "@/lib/session";
import { peut } from "@/features/doctorant/domain/capacites";
import { getMoi } from "@/features/doctorant/server/moi";
import { TableScroller } from "@/components/table-scroller";
import { DoctorantAppShell } from "../doctorant-shell";
import { DoctorantFooter, EmptyState, RoleChip } from "../ui";

export const dynamic = "force-dynamic";

const STATUTS: Record<string, string> = {
  active: "Active",
  a_venir: "À venir",
  terminee: "Terminée",
  revoquee: "Révoquée",
};

function dateCourte(iso: string): string {
  const d = new Date(iso.length <= 10 ? `${iso}T12:00:00` : iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("fr-FR");
}

export default async function DoctorantAffectationsPage() {
  const student = await requireStudent();
  const moi = await getMoi(student);
  const autorise = peut(moi.capacites, "seances.voir");
  // Uniquement les TD/TP ; jamais de cours magistral pour un doctorant.
  const affectations = autorise
    ? moi.affectations.filter((a) => a.type === "TD" || a.type === "TP")
    : [];

  return (
    <DoctorantAppShell student={student}>
      <section className="page bg-white">
        <header className="page-head border-b border-[var(--border)] bg-white px-4 py-2 sm:px-6">
          <div className="min-w-0">
            <h1 className="page-title text-[1.125rem] font-bold leading-tight sm:text-[1.25rem]">Mes affectations</h1>
            <p className="muted text-[12px] leading-snug sm:text-[13px]">
              {affectations.length} affectation{affectations.length > 1 ? "s" : ""} · TD et TP
            </p>
          </div>
        </header>
        {affectations.length === 0 ? (
          <div className="page-scroll min-h-0 flex-1 overflow-y-auto">
            <EmptyState
              titre="Aucune affectation active."
              texte={autorise ? "Vous n'êtes chargé d'aucun TD ni TP pour le moment." : "Aucune affectation ne vous est attribuée."}
            />
          </div>
        ) : (
          <TableScroller
            cols={["26%", "9%", "13%", "20%", "18%", "14%"]}
            className="flex-1 min-h-0 border-b border-[var(--border)] aff-table"
            tableClassName="notes-table"
            tableStyle={{ width: "100%", tableLayout: "fixed" }}
            ariaLabel="Mes affectations"
            head={
              <tr>
                <th scope="col" className="text-left">UE</th>
                <th scope="col">Type</th>
                <th scope="col">Groupe(s)</th>
                <th scope="col" className="aff-desktop">Responsable</th>
                <th scope="col" className="aff-desktop">Période</th>
                <th scope="col">Statut</th>
              </tr>
            }
          >
            {affectations.map((a) => (
              <tr key={a.id}>
                <td className="aff-cell-ue">
                  <span className="block text-[12px] font-semibold text-[#1b4a8a]">{a.ue}</span>
                  <span className="block font-semibold leading-snug">{a.ueTitre}</span>
                </td>
                <td>
                  <RoleChip role={a.type === "TP" ? "charge_tp" : "charge_td"} compact />
                </td>
                <td className="aff-cell-groupe">{a.groupes.join(", ")}</td>
                <td className="aff-desktop aff-cell-resp">{a.responsable.nom}</td>
                <td className="aff-desktop">
                  {dateCourte(a.du)} – {dateCourte(a.au)}
                </td>
                <td>{STATUTS[a.statut] ?? a.statut}</td>
              </tr>
            ))}
          </TableScroller>
        )}
        <DoctorantFooter />
      </section>
    </DoctorantAppShell>
  );
}
