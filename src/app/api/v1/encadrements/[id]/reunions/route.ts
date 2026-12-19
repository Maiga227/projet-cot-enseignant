import { enseignantConnecte } from "@/features/encadrement/server/auth-route";
import { createReunion, listerReunions } from "@/features/encadrement/server/encadrement-service";
import { cleIdempotence, json, lireCorps, reponseErreur } from "@/features/encadrement/server/http";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const teacher = await enseignantConnecte();
    const { id } = await params;
    const reunions = await listerReunions(teacher.id, id);
    return json({ donnees: reunions });
  } catch (error) {
    return reponseErreur(error);
  }
}

/** S3 — Crée et envoie l'invitation (201, 409 CONFLIT_HORAIRE, 422 validation). */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const teacher = await enseignantConnecte();
    const { id } = await params;
    const body = await lireCorps(request);
    const reunion = await createReunion(teacher.id, id, body, cleIdempotence(request));
    return json(reunion, 201);
  } catch (error) {
    return reponseErreur(error);
  }
}
