import Link from "next/link";
import type { SurveillanceView } from "@/features/doctorant/domain/capacites";

export function dateFr(iso: string): string {
  const d = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}

/** Liste des surveillances — partagée entre l'Espace doctorant et l'Espace enseignant. */
export function SurveillancesListeView({
  basePath,
  titre,
  sousTitre,
  liste,
  texteVide,
}: {
  basePath: string;
  titre: string;
  sousTitre: string;
  liste: SurveillanceView[];
  texteVide: string;
}) {
  return (
    <>
      <header className="shrink-0 px-4 pt-5 pb-3 md:px-8">
        <h1 className="text-[22px] font-bold leading-tight text-[#16202b]">{titre}</h1>
        <p className="mt-1 text-sm text-[#4b5563]">{sousTitre}</p>
      </header>
      <div className="page-scroll min-h-0 flex-1 overflow-y-auto px-4 pb-6 md:px-8">
        <div className="mx-auto w-full max-w-[1000px]">
          {liste.length === 0 ? (
            <div className="rounded-[6px] border border-[#dde1e8] bg-white">
              <p className="px-4 py-6 text-center text-sm text-[#4b5563]">{texteVide}</p>
            </div>
          ) : (
            <ul className="overflow-hidden rounded-[6px] border border-[#dde1e8] bg-white" aria-label="Surveillances">
              {liste.map((s) => (
                <li key={s.id} className="border-b border-[#dde1e8] last:border-b-0">
                  <Link
                    href={`${basePath}/${encodeURIComponent(s.id)}`}
                    className="flex min-h-11 flex-wrap items-center justify-between gap-3 px-4 py-3 hover:bg-[#f6f8fb]"
                  >
                    <span className="min-w-0">
                      <span className="block break-words text-[15px] font-bold text-[#111827]">{s.intitule}</span>
                      <span className="mt-0.5 block text-[13px] text-[#4b5563]">
                        <span className="mr-1.5 font-semibold text-[#1b4a8a]">{s.ue}</span>
                        {dateFr(s.date)} · {s.debut}–{s.fin} · {s.salle}
                      </span>
                    </span>
                    <span className="shrink-0 text-sm text-[#1b4a8a] underline">Détail</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </>
  );
}

/** Détail d'une surveillance : consignes, feuille de présence, incident — partagé. */
export function SurveillanceDetailView({
  basePath,
  surv,
  enregistre,
  etudiants,
  incidents,
  ok,
  incidentOk,
  erreur,
  presenceAction,
  incidentAction,
}: {
  basePath: string;
  surv: SurveillanceView;
  enregistre: Record<string, "PRESENT" | "ABSENT">;
  etudiants: { id: string; matricule: string; nom: string }[];
  incidents: { id: string; texte: string; pieceJointeId: string | null }[];
  ok: boolean;
  incidentOk: boolean;
  erreur: string;
  presenceAction: (formData: FormData) => void | Promise<void>;
  incidentAction: (formData: FormData) => void | Promise<void>;
}) {
  return (
    <>
      <header className="shrink-0 px-4 pt-5 pb-3 md:px-8">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <h1 className="text-[22px] font-bold leading-tight text-[#16202b]">{surv.intitule}</h1>
            <p className="mt-1 text-sm text-[#4b5563]">
              {surv.ue} · {surv.ueTitre}
            </p>
          </div>
          <Link href={basePath} className="inline-flex min-h-11 items-center text-sm font-semibold text-[#1b4a8a] underline">
            Retour
          </Link>
        </div>
      </header>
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
            <form action={presenceAction}>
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
            <form action={incidentAction} className="space-y-3">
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
              <label htmlFor="incident-piece" className="block text-sm text-[#4b5563]">
                Pièce jointe (PDF ou image, 10 Mo max — facultatif)
              </label>
              <input
                id="incident-piece"
                type="file"
                name="piece"
                accept=".pdf,.png,.jpg,.jpeg"
                className="block min-h-11 w-full rounded-[12px] border border-[#8a93a6] bg-white px-3 py-2 text-base text-[#111827]"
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
                    {i.pieceJointeId ? (
                      <a
                        href={`/api/v1/fichiers/${encodeURIComponent(i.pieceJointeId)}/contenu`}
                        className="ml-2 font-semibold text-[#1b4a8a] underline"
                      >
                        Pièce jointe
                      </a>
                    ) : null}
                  </li>
                ))}
              </ul>
            ) : null}
          </section>
        </div>
      </div>
    </>
  );
}
