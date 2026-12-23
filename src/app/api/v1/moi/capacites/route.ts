import { json, reponseErreur } from "@/features/encadrement/server/http";
import { capacitesEnseignant } from "@/features/doctorant/domain/capacites";
import { acteurConnecteApi } from "@/features/doctorant/server/auth-route";
import { estDoctorant, getMoi } from "@/features/doctorant/server/moi";

export const dynamic = "force-dynamic";

/** [CENTRAL] Capacités effectives avec périmètre. */
export async function GET() {
  try {
    const acteur = await acteurConnecteApi();
    if (acteur.type === "enseignant") {
      return json({ espace: "enseignant", capacites: capacitesEnseignant() });
    }
    if (!estDoctorant(acteur.student)) {
      return json({ espace: "etudiant", capacites: [] });
    }
    const moi = await getMoi(acteur.student);
    return json({ espace: moi.espace, capacites: moi.capacites });
  } catch (error) {
    return reponseErreur(error);
  }
}
