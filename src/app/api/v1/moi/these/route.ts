import { ErreurApi, json, reponseErreur } from "@/features/encadrement/server/http";
import { doctorantConnecteApi } from "@/features/doctorant/server/auth-route";
import { getMaThese } from "@/features/doctorant/server/moi";

export const dynamic = "force-dynamic";

/** [CENTRAL] Ma thèse : sujet, directeur, co-encadrants, école doctorale, statut. */
export async function GET() {
  try {
    const student = await doctorantConnecteApi();
    const these = await getMaThese(student);
    if (!these) throw new ErreurApi(404, "THESE_INTROUVABLE", "Aucune thèse n'est associée à ce compte.");
    return json({
      id: these.id,
      sujet: these.sujet,
      niveau: these.niveau,
      niveau_label: these.niveau_label,
      directeur: these.directeur,
      co_encadrants: these.co_encadrants,
      ecole_doctorale: these.ecole_doctorale,
      statut: these.statut,
      statut_label: these.statut_label,
      prochaine_reunion: these.prochaine_reunion,
    });
  } catch (error) {
    return reponseErreur(error);
  }
}
