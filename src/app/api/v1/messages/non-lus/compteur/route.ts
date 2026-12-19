import { acteurConnecte } from "@/features/encadrement/server/auth-route";
import { getUnreadCounter } from "@/features/encadrement/server/messaging-service";
import { json, reponseErreur } from "@/features/encadrement/server/http";

export const dynamic = "force-dynamic";

/** Total de messages non lus de l'utilisateur connecté (pastille du menu). */
export async function GET() {
  try {
    const acteur = await acteurConnecte();
    const total = await getUnreadCounter(acteur);
    return json({ total });
  } catch (error) {
    return reponseErreur(error);
  }
}
