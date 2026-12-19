import { enseignantConnecte } from "@/features/encadrement/server/auth-route";
import {
  chargerBrouillon,
  enregistrerBrouillon,
  supprimerBrouillon,
} from "@/features/encadrement/server/mail-service";
import { ErreurApi, json, lireCorps, reponseErreur } from "@/features/encadrement/server/http";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

/** Contenu d'un brouillon (rouverture de la composition). */
export async function GET(_request: Request, { params }: Params) {
  try {
    const teacher = await enseignantConnecte();
    const { id } = await params;
    const brouillon = await chargerBrouillon(teacher.id, id);
    if (!brouillon) throw new ErreurApi(404, "BROUILLON_INTROUVABLE", "Ce brouillon n'existe plus.");
    return json(brouillon);
  } catch (error) {
    return reponseErreur(error);
  }
}

/** Enregistrement automatique (upsert) d'un brouillon. */
export async function PUT(request: Request, { params }: Params) {
  try {
    const teacher = await enseignantConnecte();
    const { id } = await params;
    const body = await lireCorps(request);
    return json(await enregistrerBrouillon(teacher.id, id, body));
  } catch (error) {
    return reponseErreur(error);
  }
}

/** Suppression d'un brouillon. */
export async function DELETE(_request: Request, { params }: Params) {
  try {
    const teacher = await enseignantConnecte();
    const { id } = await params;
    return json(await supprimerBrouillon(teacher.id, id));
  } catch (error) {
    return reponseErreur(error);
  }
}
