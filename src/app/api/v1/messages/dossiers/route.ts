import { acteurConnecte } from "@/features/encadrement/server/auth-route";
import { getDossiers } from "@/features/encadrement/server/mail-service";
import { json, reponseErreur } from "@/features/encadrement/server/http";

export const dynamic = "force-dynamic";

/** Dossiers, libellés et compteurs (non lus, brouillons) pour le tiroir et le rail. */
export async function GET() {
  try {
    const acteur = await acteurConnecte();
    const counters = await getDossiers(acteur);
    return json(counters);
  } catch (error) {
    return reponseErreur(error);
  }
}
