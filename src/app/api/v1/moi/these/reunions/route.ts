import { ErreurApi, json, reponseErreur } from "@/features/encadrement/server/http";
import { doctorantConnecteApi } from "@/features/doctorant/server/auth-route";
import { getMaThese } from "@/features/doctorant/server/moi";

export const dynamic = "force-dynamic";

/** [CENTRAL] Réunions de thèse proposées / confirmées. */
export async function GET() {
  try {
    const student = await doctorantConnecteApi();
    const these = await getMaThese(student);
    if (!these) throw new ErreurApi(404, "THESE_INTROUVABLE", "Aucune thèse n'est associée à ce compte.");
    return json({ donnees: these.reunions, pagination: { total: these.reunions.length, suivant: null } });
  } catch (error) {
    return reponseErreur(error);
  }
}
