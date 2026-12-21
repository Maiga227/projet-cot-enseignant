import Link from "next/link";
import { requireStudent } from "@/lib/session";
import { getMaThese } from "@/features/doctorant/server/moi";
import { getDocumentsEtudiant } from "@/features/encadrement/server/documents-service";
import { DoctorantAppShell } from "../../doctorant-shell";
import { DoctorantFooter, EmptyState, InfoBanner, PageHead, StatutPuce, dateFr } from "../../ui";
import { deposerVersionAction } from "../../actions";

export const dynamic = "force-dynamic";

function premier(v: string | string[] | undefined): string {
  return Array.isArray(v) ? v[0] ?? "" : v ?? "";
}

export default async function DoctorantDocumentsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const student = await requireStudent();
  const sp = await searchParams;
  const [these, docs] = await Promise.all([getMaThese(student), getDocumentsEtudiant(student.id)]);
  const dossiers = docs?.dossiers ?? [];
  const ok = premier(sp.ok) === "1";
  const erreur = premier(sp.erreur);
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
              Vous pouvez déposer une nouvelle version d&apos;un document. La validation est réservée au directeur de thèse ; les commentaires restent en lecture seule.
            </InfoBanner>
            {ok ? (
              <p role="status" className="rounded-[6px] bg-[#dfe8f7] px-4 py-2.5 text-sm font-medium text-[#1b4a8a]">
                Nouvelle version déposée. Statut remis à « À relire ».
              </p>
            ) : null}
            {erreur ? (
              <p role="alert" className="rounded-[6px] bg-[#fdecea] px-4 py-2.5 text-sm font-medium text-[#c62828]">
                {erreur}
              </p>
            ) : null}
            {dossiers.length === 0 ? (
              <div className="rounded-[6px] border border-[#dde1e8] bg-white">
                <EmptyState titre="Aucun dossier de documents." />
              </div>
            ) : (
              dossiers.map((d) => (
                <section key={d.id} className="overflow-hidden rounded-[6px] border border-[#dde1e8] bg-white">
                  <header className="flex items-center justify-between bg-[#edf0f5] px-4 py-2.5">
                    <h2 className="text-sm font-bold text-[#16202b]">{d.nom}</h2>
                    <span className="text-[12px] text-[#4b5563]">
                      {d.documents.length} document{d.documents.length > 1 ? "s" : ""}
                    </span>
                  </header>
                  {d.documents.length === 0 ? (
                    <p className="px-4 py-3 text-sm text-[#4b5563]">Aucun document dans ce dossier.</p>
                  ) : (
                    <ul className="divide-y divide-[#dde1e8]">
                      {d.documents.map((doc) => (
                        <li key={doc.id} className="px-4 py-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="min-w-0">
                              <span className="block break-words text-sm font-semibold text-[#111827]">{doc.nom}</span>
                              <span className="text-[12px] text-[#4b5563]">
                                {doc.type} · version v{doc.version_courante}
                                {doc.note_version ? ` · ${doc.note_version}` : ""}
                              </span>
                            </span>
                            <StatutPuce label={doc.statut_label} />
                          </div>
                          {doc.versions.length > 0 ? (
                            <details className="mt-2">
                              <summary className="cursor-pointer text-[13px] font-semibold text-[#1b4a8a]">
                                Historique des versions ({doc.versions.length})
                              </summary>
                              <ul className="mt-1.5 space-y-1">
                                {doc.versions.map((v) => (
                                  <li key={v.id} className="text-[13px] text-[#4b5563]">
                                    <span className="font-semibold text-[#374151]">{v.libelle}</span> — {v.nom_fichier} · {v.date_label}
                                    {v.note_version ? ` · ${v.note_version}` : ""}
                                  </li>
                                ))}
                              </ul>
                            </details>
                          ) : null}
                          {doc.commentaires.length > 0 ? (
                            <div className="mt-2 rounded-[6px] bg-[#f6f8fb] px-3 py-2">
                              <p className="text-[12px] font-bold text-[#16202b]">Commentaires</p>
                              <ul className="mt-1 space-y-1">
                                {doc.commentaires.map((c) => (
                                  <li key={c.id} className="text-[13px] text-[#374151]">
                                    <span className="font-semibold">{c.auteur}</span> · {dateFr(c.cree_le.slice(0, 10))} — {c.texte}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          ) : null}
                          <details className="mt-2">
                            <summary className="cursor-pointer text-[13px] font-semibold text-[#1b4a8a]">
                              Déposer une nouvelle version
                            </summary>
                            <form action={deposerVersionAction.bind(null, doc.id)} className="mt-2 flex flex-col gap-2">
                              <label className="flex flex-col gap-1 text-[13px] text-[#4b5563]">
                                Note de version
                                <input
                                  type="text"
                                  name="note"
                                  maxLength={300}
                                  className="h-11 rounded-[12px] border border-[#8a93a6] bg-white px-3 text-base text-[#111827]"
                                  placeholder="Ex. : corrections du chapitre 2"
                                />
                              </label>
                              <label className="flex flex-col gap-1 text-[13px] text-[#4b5563]">
                                Fichier (PDF, DOCX, XLSX, PPTX, PNG, JPG — 50 Mo max)
                                <input
                                  type="file"
                                  name="fichier"
                                  required
                                  accept=".pdf,.docx,.xlsx,.pptx,.png,.jpg,.jpeg"
                                  className="min-h-11 rounded-[12px] border border-[#8a93a6] bg-white px-3 py-2 text-base text-[#111827]"
                                />
                              </label>
                              <button
                                type="submit"
                                className="inline-flex min-h-11 items-center justify-center self-start rounded-[12px] bg-[#1b4a8a] px-5 text-base font-semibold text-white hover:opacity-90"
                              >
                                Déposer la version v{doc.version_courante + 1}
                              </button>
                            </form>
                          </details>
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
