import { acteurConnecte } from "@/features/encadrement/server/auth-route";
import { getThread } from "@/features/encadrement/server/mail-service";
import { json, reponseErreur } from "@/features/encadrement/server/http";

export const dynamic = "force-dynamic";

/** Fil complet (messages ordonnés, pièces jointes, navigation précédent/suivant). */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const acteur = await acteurConnecte();
    const { id } = await params;
    const p = new URL(request.url).searchParams;
    const data = await getThread(acteur, id, {
      dossier: p.get("dossier"),
      libelle: p.get("libelle"),
      filtre: p.get("filtre"),
      q: p.get("q"),
      encadrement: p.get("encadrement"),
    });
    return json(data);
  } catch (error) {
    return reponseErreur(error);
  }
}
