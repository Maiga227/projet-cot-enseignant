import { json, reponseErreur } from "@/features/encadrement/server/http";
import { doctorantConnecteApi } from "@/features/doctorant/server/auth-route";
import { getEvaluationsTp } from "@/features/doctorant/server/moi";

export const dynamic = "force-dynamic";

/** Évaluations de TP saisissables par le doctorant (ses UE, type TP, ses groupes). */
export async function GET(request: Request) {
  try {
    const student = await doctorantConnecteApi();
    const p = new URL(request.url).searchParams;
    const ue = p.get("ue");
    const type = p.get("type");
    const groupe = p.get("groupe");
    let evals = await getEvaluationsTp(student);
    if (ue) evals = evals.filter((e) => e.ue === ue);
    if (type) evals = evals.filter((e) => e.type === type);
    if (groupe) evals = evals.filter((e) => e.groupe === groupe);
    return json({ donnees: evals, pagination: { total: evals.length, suivant: null } });
  } catch (error) {
    return reponseErreur(error);
  }
}
