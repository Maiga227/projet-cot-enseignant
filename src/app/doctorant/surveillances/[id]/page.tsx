import { forbidden, notFound } from "next/navigation";
import { requireStudent } from "@/lib/session";
import { peut } from "@/features/doctorant/domain/capacites";
import {
  getIncidentStore,
  getMoi,
  getPresencesSurveillance,
  getSurveillancesMoi,
} from "@/features/doctorant/server/moi";
import { SurveillanceDetailView } from "@/features/surveillances/components/surveillances-ui";
import { DoctorantAppShell } from "../../doctorant-shell";
import { DoctorantFooter } from "../../ui";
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
  return (
    <DoctorantAppShell student={student}>
      <section className="page">
        <SurveillanceDetailView
          basePath="/doctorant/surveillances"
          surv={surv}
          enregistre={enregistre}
          etudiants={etudiants}
          incidents={incidents}
          ok={premier(sp.ok) === "1"}
          incidentOk={premier(sp.incident) === "1"}
          erreur={premier(sp.erreur)}
          presenceAction={enregistrerPresenceAction.bind(null, surv.id)}
          incidentAction={signalerIncidentAction.bind(null, surv.id)}
        />
        <DoctorantFooter />
      </section>
    </DoctorantAppShell>
  );
}
