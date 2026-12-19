import { enseignantConnecte } from "@/features/encadrement/server/auth-route";
import { programmerEnvoi } from "@/features/encadrement/server/mail-service";
import { json, lireCorps, reponseErreur } from "@/features/encadrement/server/http";

export const dynamic = "force-dynamic";

/** Programmer l'envoi d'un message (ou d'une réponse) à une date future. */
export async function POST(request: Request) {
  try {
    const teacher = await enseignantConnecte();
    const body = await lireCorps(request);
    return json(await programmerEnvoi(teacher, body), 201);
  } catch (error) {
    return reponseErreur(error);
  }
}
