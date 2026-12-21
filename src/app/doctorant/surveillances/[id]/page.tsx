import Link from "next/link";
import { forbidden, notFound } from "next/navigation";
import { requireStudent } from "@/lib/session";
import { peut } from "@/features/doctorant/domain/capacites";
import {
  getIncidentStore,
  getMoi,
  getPresencesSurveillance,
  getSurveillancesMoi,
} from "@/features/doctorant/server/moi";
import { DoctorantAppShell } from "../../doctorant-shell";
import { DoctorantFooter, PageHead, dateFr } from "../../ui";
import { enregistrerPresenceAction, signalerIncidentAction } from "../../actions";

export const dynamic = "force-dynamic";

function premier(v: string | string[] | undefined): string {
  return Array.isArray(v) ? v[0] ?? "" : v ?? "";
}

export default async function DoctorantSurveillanceDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const student = await requireStudent();
  const { id } = await params;
  const sp = await searchParams;
  const moi = await getMoi(student);
  if (!peut(moi.capacites, "examens.surveiller", {}, { portee: "surveillance" })) forbidden();
  const surv = (await getSurveillancesMoi(student)).find((s) => s.id === id) ?? null;
  if (!surv) notFound();
  const { enregistre, etudiants } = await getPresencesSurveillance(student, surv.id);
  const incidents = (await getIncidentStore(student)).filter((i) => i.surveillanceId === surv.id);
  const ok = premier(sp.ok) === "1";
  const incidentOk = premier(sp.incident) === "1";
  const erreur = premier(sp.erreur);

  return (
    <DoctorantAppShell student={student}>
      <section className="page">
        <PageHead
          titre={surv.intitule}
          sousTitre={`${surv.ue} · ${surv.ueTitre}`}
          action={
            <Link href="/doctorant/surveillances" className="inline-flex min-h-11 items-center text-sm font-semibold text-[#1b4a8a] underline">
              Retour
            </Link>
          }
        />
        <div className="page-scroll min-h-0 flex-1 overflow-y-auto px-4 pb-6 md:px-8">
          <div className="mx-auto w-full max-w-[880px] space-y-5">
            {ok ? (
              <p role="status" className="rounded-[6px] bg-[#dfe8f7] px-4 py-2.5 text-sm font-medium text-[#1b4a8a]">
                Feuille de présence enregistrée.
              </p>
            ) : null}
            {incidentOk ? (
              <p role="status" className="rounded-[6px] bg-[#dfe8f7] px-4 py-2.5 text-sm font-medium text-[#1b4a8a]">
                Incident signalé à l&apos;administration.
              </p>
            ) : null}
            {erreur ? (
              <p role="alert" className="rounded-[6px] bg-[#fdecea] px-4 py-2.5 text-sm font-medium text-[#c62828]">
                {erreur}
              </p>
            ) : null}

            <dl className="divide-y divide-[#dde1e8] rounded-[6px] border border-[#dde1e8] bg-white px-4">
              {[
                ["Date", dateFr(surv.date)],
                ["Horaire", `${surv.debut} – ${surv.fin}`],
                ["Salle", surv.salle],
                ["Effectif attendu", `${surv.effectif} étudiants`],
                ["Surveillants", surv.surveillants.join(", ")],
              ].map(([k, v]) => (
                <div key={k} className="flex min-w-0 justify-between gap-4 py-3">
                  <dt className="text-sm text-[#4b5563]">{k}</dt>
                  <dd className="break-words text-right text-sm font-semibold text-[#111827]">{v}</dd>
                </div>
              ))}
            </dl>

            <div className="rounded-[6px] bg-[#edf0f5] px-4 py-3">
              <h2 className="text-sm font-bold text-[#16202b]">Consignes</h2>
              <p className="mt-1 text-sm text-[#4b5563]">{surv.consignes}</p>
            </div>

            <section>
              <h2 className="mb-2 text-[15px] font-bold text-[#16202b]">Feuille de présence</h2>
              <form action={enregistrerPresenceAction.bind(null, surv.id)}>
                <div className="overflow-hidden rounded-[6px] border border-[#dde1e8] bg-white">
                  {etudiants.map((e) => {
                    const valeur = enregistre[e.id] ?? "PRESENT";
                    return (
                      <div key={e.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-[#dde1e8] px-4 py-3 last:border-b-0">
                        <span className="min-w-0">
                          <span className="block text-sm font-semibold text-[#111827]">{e.nom}</span>
                          <span className="text-[12px] text-[#6b7280]">{e.matricule}</span>
                        </span>
                        <label className="flex min-h-11 items-center gap-2 text-sm text-[#374151]">
                          <span className="sr-only">Présence de {e.nom}</span>
                          <select
                            name={`presence_${e.id}`}
                            defaultValue={valeur}
                            className="h-11 rounded-[12px] border border-[#8a93a6] bg-white px-3 text-base text-[#111827]"
                          >
                            <option value="PRESENT">Présent</option>
                            <option value="ABSENT">Absent</option>
                          </select>
                        </label>
                      </div>
                    );
                  })}
                </div>
                <button
                  type="submit"
                  className="mt-3 inline-flex min-h-11 items-center justify-center rounded-[12px] bg-[#1b4a8a] px-5 text-base font-semibold text-white hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1b4a8a]"
                >
                  Enregistrer la présence
                </button>
              </form>
            </section>

            <section>
              <h2 className="mb-2 text-[15px] font-bold text-[#16202b]">Signaler un incident</h2>
              <form action={signalerIncidentAction.bind(null, surv.id)} className="space-y-3">
                <label htmlFor="incident-texte" className="block text-sm text-[#4b5563]">
                  Description de l&apos;incident
                </label>
                <textarea
                  id="incident-texte"
                  name="texte"
                  rows={3}
                  required
                  className="w-full rounded-[12px] border border-[#8a93a6] bg-white px-3 py-2 text-base text-[#111827] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1b4a8a]"
                />
                <button
                  type="submit"
                  className="inline-flex min-h-11 items-center justify-center rounded-[12px] border border-[#8a93a6] bg-white px-5 text-base font-semibold text-[#1b4a8a] hover:bg-[#f6f8fb] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1b4a8a]"
                >
                  Signaler
                </button>
              </form>
              {incidents.length > 0 ? (
                <ul className="mt-3 space-y-2" aria-label="Incidents signalés">
                  {incidents.map((i) => (
                    <li key={i.id} className="rounded-[6px] border border-[#dde1e8] bg-white px-4 py-2.5 text-sm text-[#374151]">
                      {i.texte}
                    </li>
                  ))}
                </ul>
              ) : null}
            </section>
          </div>
        </div>
        <DoctorantFooter />
      </section>
    </DoctorantAppShell>
  );
}
