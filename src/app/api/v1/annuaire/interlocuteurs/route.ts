import { enseignantConnecte } from "@/features/encadrement/server/auth-route";
import { annuaireMail } from "@/features/encadrement/server/mail-service";
import { json, reponseErreur } from "@/features/encadrement/server/http";

export const dynamic = "force-dynamic";

/** Annuaire « À / Cc / Cci » : encadrés de l'enseignant + administration autorisée. */
export async function GET(request: Request) {
  try {
    const teacher = await enseignantConnecte();
    const q = new URL(request.url).searchParams.get("q");
    return json(await annuaireMail(teacher.id, q));
  } catch (error) {
    return reponseErreur(error);
  }
}
