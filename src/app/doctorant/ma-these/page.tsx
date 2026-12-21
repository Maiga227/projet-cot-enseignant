import Link from "next/link";
import { requireStudent } from "@/lib/session";
import { getMaThese } from "@/features/doctorant/server/moi";
import { DoctorantAppShell } from "../doctorant-shell";
import { DoctorantFooter, EmptyState, InfoBanner, PageHead, StatutPuce } from "../ui";

export const dynamic = "force-dynamic";

export default async function DoctorantThesePage() {
  const student = await requireStudent();
  const these = await getMaThese(student);
  return (
    <DoctorantAppShell student={student}>
      <section className="page">
        <PageHead
          titre="Ma thèse"
          sousTitre={`${student.studentNumber}${these ? ` · ${these.niveau_label}` : ""}`}
          action={
            <Link href="/doctorant" className="inline-flex min-h-11 items-center text-sm font-semibold text-[#1b4a8a] underline">
              Retour
            </Link>
          }
        />
        <div className="page-scroll min-h-0 flex-1 overflow-y-auto px-4 pb-6 md:px-8">
          <div className="mx-auto w-full max-w-[880px] space-y-4">
            {!these ? (
              <div className="rounded-[6px] border border-[#dde1e8] bg-white">
                <EmptyState titre="Aucune thèse n'est associée à ce compte." />
              </div>
            ) : (
              <>
                <dl className="divide-y divide-[#dde1e8] rounded-[6px] border border-[#dde1e8] bg-white px-4">
                  {[
                    ["Niveau", these.niveau_label],
                    ["Thèse", these.sujet],
                    ["Directeur de thèse", these.directeur],
                    ["Co-encadrants", these.co_encadrants.length ? these.co_encadrants.join(", ") : "Aucun"],
                    ["École doctorale", these.ecole_doctorale],
                    ["Statut", these.statut_label],
                    [
                      "Prochaine réunion",
                      these.prochaine_reunion
                        ? `${these.prochaine_reunion.date} à ${these.prochaine_reunion.debut} — ${these.prochaine_reunion.lieu}`
                        : "Aucune réunion programmée",
                    ],
                  ].map(([k, v]) => (
                    <div key={k} className="flex min-w-0 flex-col gap-1 py-3 sm:flex-row sm:justify-between sm:gap-4">
                      <dt className="shrink-0 text-sm text-[#4b5563]">{k}</dt>
                      <dd className="break-words text-sm font-semibold text-[#111827] sm:text-right">{v}</dd>
                    </div>
                  ))}
                </dl>

                <InfoBanner>
                  Documents, jalons et réunions : accessibles au directeur, aux co-encadrants et à l&apos;encadré. Messages : visibles uniquement par leurs destinataires.
                </InfoBanner>

                <section className="rounded-[6px] border border-[#dde1e8] bg-white p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-[15px] font-bold text-[#16202b]">Prochains jalons</h2>
                    <Link href="/doctorant/ma-these/reunions" className="text-sm font-semibold text-[#1b4a8a] underline">
                      Réunions
                    </Link>
                  </div>
                  {these.jalons.length === 0 ? (
                    <p className="mt-2 text-sm text-[#4b5563]">Aucun jalon défini.</p>
                  ) : (
                    <ul className="mt-2 divide-y divide-[#dde1e8]">
                      {these.jalons.map((j) => (
                        <li key={j.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                          <span className="text-sm font-medium text-[#111827]">{j.intitule}</span>
                          <span className="flex shrink-0 items-center gap-2">
                            <span className="text-[13px] text-[#4b5563]">{j.date_label}</span>
                            <StatutPuce label={j.fait ? "Terminé" : "À venir"} />
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>

                <div className="flex flex-wrap gap-3">
                  <Link
                    href="/doctorant/ma-these/documents"
                    className="inline-flex min-h-11 items-center justify-center rounded-[12px] border border-[#8a93a6] bg-white px-5 text-base font-semibold text-[#1b4a8a] hover:bg-[#f6f8fb]"
                  >
                    Documents
                  </Link>
                  <Link
                    href="/doctorant/messages"
                    className="inline-flex min-h-11 items-center justify-center rounded-[12px] bg-[#1b4a8a] px-5 text-base font-semibold text-white hover:opacity-90"
                  >
                    Messages
                  </Link>
                </div>
              </>
            )}
          </div>
        </div>
        <DoctorantFooter />
      </section>
    </DoctorantAppShell>
  );
}
