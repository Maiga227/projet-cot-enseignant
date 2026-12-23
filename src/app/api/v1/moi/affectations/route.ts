import { json, reponseErreur } from "@/features/encadrement/server/http";
import { doctorantConnecteApi } from "@/features/doctorant/server/auth-route";
import { getAffectationsMoi } from "@/features/doctorant/server/moi";

export const dynamic = "force-dynamic";

/** [CENTRAL] Affectations (TD/TP) de la personne connectée. */
export async function GET(request: Request) {
  try {
    const student = await doctorantConnecteApi();
    const statut = new URL(request.url).searchParams.get("statut");
    const toutes = await getAffectationsMoi(student);
    const donnees = statut ? toutes.filter((a) => a.statut === statut) : toutes;
    return json({ donnees, pagination: { total: donnees.length, suivant: null } });
  } catch (error) {
    return reponseErreur(error);
  }
}
