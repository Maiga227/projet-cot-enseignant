import Link from "next/link";
import { requireStudent } from "@/lib/session";
import { peut } from "@/features/doctorant/domain/capacites";
import { getEvaluationsTp, getMoi } from "@/features/doctorant/server/moi";
import { DoctorantAppShell } from "../doctorant-shell";
import { DoctorantFooter, EmptyState, PageHead, StatutPuce } from "../ui";

export const dynamic = "force-dynamic";

const STATUTS: Record<string, string> = {
  a_saisir: "À saisir",
  enregistre: "Enregistré",
  soumis: "Soumis",
};

export default async function DoctorantNotesPage() {
  const student = await requireStudent();
  const moi = await getMoi(student);
  const autorise = peut(moi.capacites, "notes.enregistrer", { type: "TP" });
  const evaluations = autorise ? await getEvaluationsTp(student) : [];
  return (
    <DoctorantAppShell student={student}>
      <section className="page">
        <PageHead
          titre="Notes et évaluations"
          sousTitre="Travaux pratiques uniquement — les TD ne comportent pas de notes"
        />
        <div className="page-scroll min-h-0 flex-1 overflow-y-auto px-4 pb-6 md:px-8">
          <div className="mx-auto w-full max-w-[1000px]">
            {!autorise || evaluations.length === 0 ? (
              <div className="rounded-[6px] border border-[#dde1e8] bg-white">
                <EmptyState
                  titre="Aucune évaluation de TP à saisir."
                  texte="Seuls les groupes de TP dont vous êtes chargé apparaissent ici."
                />
              </div>
            ) : (
              <ul className="overflow-hidden rounded-[6px] border border-[#dde1e8] bg-white" aria-label="Évaluations de TP">
                {evaluations.map((ev) => (
                  <li key={ev.id} className="border-b border-[#dde1e8] last:border-b-0">
                    <Link
                      href={`/doctorant/notes/${encodeURIComponent(ev.id)}`}
                      className="flex min-h-11 flex-wrap items-center justify-between gap-3 px-4 py-3 hover:bg-[#f6f8fb]"
                    >
                      <span className="min-w-0">
                        <span className="block break-words text-[15px] font-bold text-[#111827]">{ev.intitule}</span>
                        <span className="mt-0.5 block text-[13px] text-[#4b5563]">
                          <span className="mr-1.5 font-semibold text-[#1b4a8a]">{ev.ue}</span>
                          {ev.ueTitre} · Groupe {ev.groupe} · TP
                        </span>
                      </span>
                      <StatutPuce label={STATUTS[ev.statut] ?? ev.statut} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
        <DoctorantFooter />
      </section>
    </DoctorantAppShell>
  );
}
