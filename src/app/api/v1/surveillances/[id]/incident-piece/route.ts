import { acteurConnecte } from "@/features/encadrement/server/auth-route";
import { ErreurApi, json, reponseErreur } from "@/features/encadrement/server/http";
import { getCurrentStudent } from "@/lib/session";
import { getSurveillancesMoi } from "@/features/doctorant/server/moi";
import {
  enregistrerPieceIncident,
  getSurveillancesEnseignant,
} from "@/features/surveillances/server/surveillances";

export const dynamic = "force-dynamic";

/** Téléversement de la pièce jointe d'un incident (multipart, champ « fichier »). */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id: surveillanceId } = await params;
    const acteur = await acteurConnecte();

    if (acteur.role === "enseignant") {
      const liste = await getSurveillancesEnseignant(acteur.id);
      if (!liste.some((s) => s.id === surveillanceId)) {
        throw new ErreurApi(403, "ACCES_REFUSE", "Vous n'êtes pas affecté à cette surveillance.");
      }
    } else {
      const student = await getCurrentStudent();
      if (!student) {
        throw new ErreurApi(401, "NON_AUTHENTIFIE", "Session expirée. Reconnectez-vous.");
      }
      const liste = await getSurveillancesMoi(student);
      if (!liste.some((s) => s.id === surveillanceId)) {
        throw new ErreurApi(403, "ACCES_REFUSE", "Vous n'êtes pas affecté à cette surveillance.");
      }
    }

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
    const file = fichier as File;
    const role = acteur.role === "enseignant" ? "enseignant" : "etudiant";
    const pieceId = await enregistrerPieceIncident(acteur.id, file, role);
    return json({ id: pieceId, nom: file.name, taille: file.size }, 201);
  } catch (error) {
    return reponseErreur(error);
  }
}
