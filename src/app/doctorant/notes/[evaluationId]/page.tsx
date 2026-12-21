import Link from "next/link";
import { forbidden, notFound } from "next/navigation";
import { requireStudent } from "@/lib/session";
import { getEvaluationTp, getMoi } from "@/features/doctorant/server/moi";
import { peut } from "@/features/doctorant/domain/capacites";
import { DoctorantAppShell } from "../../doctorant-shell";
import { DoctorantFooter, PageHead, StatutPuce } from "../../ui";
import { enregistrerNotesAction } from "../../actions";

export const dynamic = "force-dynamic";

function premier(v: string | string[] | undefined): string {
  return Array.isArray(v) ? v[0] ?? "" : v ?? "";
}

export default async function DoctorantNoteSheetPage({
  params,
  searchParams,
}: {
  params: Promise<{ evaluationId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const student = await requireStudent();
  const { evaluationId } = await params;
  const sp = await searchParams;
  const moi = await getMoi(student);
  const ok = premier(sp.ok) === "1";
  const erreur = premier(sp.erreur);
  if (!peut(moi.capacites, "notes.enregistrer", { type: "TP" })) forbidden();
  const ev = await getEvaluationTp(student, evaluationId);
  if (!ev) notFound();

  const enregistreLe = ev.enregistre_le
    ? new Date(ev.enregistre_le).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })
    : null;

  return (
    <DoctorantAppShell student={student}>
      <section className="page">
        <PageHead
          titre={ev.intitule}
          sousTitre={`${ev.ue} · ${ev.ueTitre} · Groupe ${ev.groupe} · TP`}
          action={
            <Link href="/doctorant/notes" className="inline-flex min-h-11 items-center text-sm font-semibold text-[#1b4a8a] underline">
              Retour
            </Link>
          }
        />
        <div className="page-scroll min-h-0 flex-1 overflow-y-auto px-4 pb-6 md:px-8">
          <div className="mx-auto w-full max-w-[880px]">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <StatutPuce label={ev.statut === "soumis" ? "Soumis" : ev.statut === "enregistre" ? "Enregistré" : "À saisir"} />
              {enregistreLe ? (
                <span className="text-[13px] text-[#4b5563]">Dernière transmission au central : {enregistreLe}</span>
              ) : null}
            </div>

            {ok ? (
              <p role="status" className="mb-3 rounded-[6px] bg-[#dfe8f7] px-4 py-2.5 text-sm font-medium text-[#1b4a8a]">
                Notes enregistrées et transmises à l&apos;administration.
              </p>
            ) : null}
            {erreur ? (
              <p role="alert" className="mb-3 rounded-[6px] bg-[#fdecea] px-4 py-2.5 text-sm font-medium text-[#c62828]">
                {erreur}
              </p>
            ) : null}

            <form action={enregistrerNotesAction.bind(null, ev.id)}>
              <div className="overflow-x-auto rounded-[6px] border border-[#dde1e8] bg-white">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="bg-[#edf0f5] text-[13px] text-[#374151]">
                      <th scope="col" className="px-4 py-2.5 font-semibold">Étudiant</th>
                      <th scope="col" className="w-32 px-4 py-2.5 font-semibold">Note / 20</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ev.etudiants.map((etu) => (
                      <tr key={etu.id} className="border-t border-[#dde1e8]">
                        <td className="px-4 py-2.5">
                          <span className="block font-semibold text-[#111827]">{etu.nom}</span>
                          <span className="text-[12px] text-[#6b7280]">{etu.matricule}</span>
                        </td>
                        <td className="px-4 py-2.5">
                          <input
                            type="number"
                            inputMode="decimal"
                            min={0}
                            max={20}
                            step={0.01}
                            name={`note_${etu.id}`}
                            defaultValue={ev.notes[etu.id] ?? ""}
                            aria-label={`Note de ${etu.nom}`}
                            className="h-11 w-full rounded-[12px] border border-[#8a93a6] bg-white px-3 text-base text-[#111827] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1b4a8a]"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  className="inline-flex min-h-11 items-center justify-center rounded-[12px] bg-[#1b4a8a] px-5 text-base font-semibold text-white underline-offset-2 hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1b4a8a]"
                >
                  Enregistrer
                </button>
                <p className="text-[13px] text-[#4b5563]">
                  Les notes sont transmises immédiatement. La soumission définitive revient à l&apos;enseignant.
                </p>
              </div>
            </form>
          </div>
        </div>
        <DoctorantFooter />
      </section>
    </DoctorantAppShell>
  );
}
