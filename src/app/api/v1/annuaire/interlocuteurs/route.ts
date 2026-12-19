import { enseignantConnecte } from "@/features/encadrement/server/auth-route";
import { listInterlocuteurs } from "@/features/encadrement/server/messaging-service";
import { json, reponseErreur } from "@/features/encadrement/server/http";

export const dynamic = "force-dynamic";

/** Annuaire « Nouveau message » : encadrés de l'enseignant + administration autorisée. */
export async function GET(request: Request) {
  try {
    const teacher = await enseignantConnecte();
    const q = new URL(request.url).searchParams.get("q");
    return json(await listInterlocuteurs(teacher.id, q));
  } catch (error) {
    return reponseErreur(error);
  }
}
