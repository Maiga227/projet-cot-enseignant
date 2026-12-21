import { requireStudent } from "@/lib/session";
import { getMaThese, getMoi, getSeancesMoi } from "@/features/doctorant/server/moi";
import { DoctorantAppShell } from "../doctorant-shell";
import { DoctorantFooter, EmptyState, PageHead, RoleChip, StatutPuce, dateFr } from "../ui";

export const dynamic = "force-dynamic";

export default async function DoctorantSchedulePage() {
  const student = await requireStudent();
  const moi = await getMoi(student);
  const seances = await getSeancesMoi(student);
  const these = await getMaThese(student);
  const reunions = (these?.reunions ?? []).filter((r) => r.statut !== "annulee" && r.statut !== "refusee");
  return (
    <DoctorantAppShell student={student}>
      <section className="page">
        <PageHead titre="Emploi du temps" sousTitre="Vos séances affectées, surveillances et réunions de thèse" />
        <div className="page-scroll min-h-0 flex-1 overflow-y-auto px-4 pb-6 md:px-8">
          <div className="mx-auto w-full max-w-[1000px]">
            <h2 className="mb-2 text-sm font-bold text-[#16202b]">Séances affectées</h2>
            {seances.length === 0 ? (
              <div className="rounded-[6px] border border-[#dde1e8] bg-white">
                <EmptyState titre="Aucune séance affectée." />
              </div>
            ) : (
              <ul className="overflow-hidden rounded-[6px] border border-[#dde1e8] bg-white" aria-label="Séances">
                {seances.map((s) => (
                  <li key={s.id} className="flex flex-wrap items-start justify-between gap-3 border-b border-[#dde1e8] px-4 py-3 last:border-b-0">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#111827]">
                        {s.jour} · {s.debut}–{s.fin}
                      </p>
                      <p className="mt-0.5 break-words text-sm text-[#4b5563]">
                        <span className="mr-1.5 font-semibold text-[#1b4a8a]">{s.ue}</span>
                        {s.ueTitre} · {s.salle}
                        {s.groupe ? ` · Groupe ${s.groupe}` : ""}
                      </p>
                    </div>
                    <RoleChip role={s.role} />
                  </li>
                ))}
              </ul>
            )}

            {reunions.length > 0 ? (
              <>
                <h2 className="mb-2 mt-6 text-sm font-bold text-[#16202b]">Réunions de thèse</h2>
                <ul className="overflow-hidden rounded-[6px] border border-[#dde1e8] bg-white" aria-label="Réunions de thèse">
                  {reunions.map((r) => (
                    <li key={r.id} className="flex flex-wrap items-start justify-between gap-3 border-b border-[#dde1e8] px-4 py-3 last:border-b-0">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#111827]">
                          {dateFr(r.date)} · {r.debut}–{r.fin}
                        </p>
                        <p className="mt-0.5 break-words text-sm text-[#4b5563]">
                          {r.lieu} · {r.ordre_du_jour || "Réunion de thèse"}
                        </p>
                      </div>
                      <StatutPuce label={r.statut_label} />
                    </li>
                  ))}
                </ul>
              </>
            ) : null}
          </div>
        </div>
        <DoctorantFooter />
      </section>
    </DoctorantAppShell>
  );
}
