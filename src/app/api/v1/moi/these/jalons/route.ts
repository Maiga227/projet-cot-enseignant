import { ErreurApi, json, reponseErreur } from "@/features/encadrement/server/http";
import { doctorantConnecteApi } from "@/features/doctorant/server/auth-route";
import { getMaThese } from "@/features/doctorant/server/moi";

export const dynamic = "force-dynamic";

/** [CENTRAL] Jalons de la thèse (lecture seule). */
export async function GET() {
  try {
    const student = await doctorantConnecteApi();
    const these = await getMaThese(student);
    if (!these) throw new ErreurApi(404, "THESE_INTROUVABLE", "Aucune thèse n'est associée à ce compte.");
    return json({ donnees: these.jalons, pagination: { total: these.jalons.length, suivant: null } });
  } catch (error) {
    return reponseErreur(error);
  }
}
