import { acteurConnecte } from "@/features/encadrement/server/auth-route";
import { uploadFichier } from "@/features/encadrement/server/messaging-service";
import { ErreurApi, json, reponseErreur } from "@/features/encadrement/server/http";

export const dynamic = "force-dynamic";

/** Téléversement d'une pièce jointe (multipart, champ « fichier »). */
export async function POST(request: Request) {
  try {
    const acteur = await acteurConnecte();
    let form: FormData;
    try {
      form = await request.formData();
    } catch {
      throw new ErreurApi(400, "CORPS_INVALIDE", "Envoi multipart attendu.");
    }
    const fichier = form.get("fichier");
    if (!fichier || typeof fichier === "string" || typeof (fichier as Blob).arrayBuffer !== "function") {
      throw new ErreurApi(422, "FICHIER_MANQUANT", "Choisissez un fichier à joindre.");
    }
    const vue = await uploadFichier(acteur, fichier as File);
    return json(vue, 201);
  } catch (error) {
    return reponseErreur(error);
  }
}
