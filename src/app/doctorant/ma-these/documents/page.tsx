import Link from "next/link";
import { requireStudent } from "@/lib/session";
import { getMaThese } from "@/features/doctorant/server/moi";
import { DoctorantAppShell } from "../../doctorant-shell";
import { DoctorantFooter, EmptyState, InfoBanner, PageHead, StatutPuce } from "../../ui";

export const dynamic = "force-dynamic";

export default async function DoctorantDocumentsPage() {
  const student = await requireStudent();
  const these = await getMaThese(student);
  const dossiers = these?.dossiers ?? [];
  return (
    <DoctorantAppShell student={student}>
      <section className="page">
        <PageHead
          titre="Documents de la thèse"
          sousTitre={these ? `${these.niveau_label} · ${these.directeur}` : undefined}
          action={
            <Link href="/doctorant/ma-these" className="inline-flex min-h-11 items-center text-sm font-semibold text-[#1b4a8a] underline">
              Retour
            </Link>
          }
        />
        <div className="page-scroll min-h-0 flex-1 overflow-y-auto px-4 pb-6 md:px-8">
          <div className="mx-auto w-full max-w-[880px] space-y-4">
            <InfoBanner>
              Vous consultez les documents de votre thèse. La validation d&apos;un document est réservée au directeur de thèse.
            </InfoBanner>
            {dossiers.length === 0 ? (
              <div className="rounded-[6px] border border-[#dde1e8] bg-white">
                <EmptyState titre="Aucun dossier de documents." />
              </div>
            ) : (
              dossiers.map((d) => (
                <section key={d.id} className="overflow-hidden rounded-[6px] border border-[#dde1e8] bg-white">
                  <header className="flex items-center justify-between bg-[#edf0f5] px-4 py-2.5">
                    <h2 className="text-sm font-bold text-[#16202b]">{d.nom}</h2>
                    <span className="text-[12px] text-[#4b5563]">{d.documents.length} document{d.documents.length > 1 ? "s" : ""}</span>
                  </header>
                  {d.documents.length === 0 ? (
                    <p className="px-4 py-3 text-sm text-[#4b5563]">Aucun document dans ce dossier.</p>
                  ) : (
                    <ul className="divide-y divide-[#dde1e8]">
                      {d.documents.map((doc) => (
                        <li key={doc.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                          <span className="min-w-0">
                            <span className="block break-words text-sm font-semibold text-[#111827]">{doc.nom}</span>
                            <span className="text-[12px] text-[#4b5563]">
                              {doc.type} · version v{doc.version}
                            </span>
                          </span>
                          <StatutPuce label={doc.statut_label} />
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              ))
            )}
          </div>
        </div>
        <DoctorantFooter />
      </section>
    </DoctorantAppShell>
  );
}
