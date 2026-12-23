import { getCurrentStudent } from "@/lib/session";
import {
  creerDocumentEtudiant,
  deposerVersionEtudiant,
  getDocumentsViewEtudiant,
} from "@/features/encadrement/server/documents-service";
import { ErreurApi, erreurJson, json, reponseErreur, texte } from "@/features/encadrement/server/http";

export const dynamic = "force-dynamic";

async function etudiantConnecte() {
  const student = await getCurrentStudent();
  if (!student) throw new ErreurApi(401, "NON_AUTHENTIFIE", "Session expirée. Reconnectez-vous.");
  return student;
}

/** Dossiers et documents de la thèse du doctorant connecté. */
export async function GET(request: Request) {
  try {
    const student = await etudiantConnecte();
    const url = new URL(request.url);
    const dossierId = (url.searchParams.get("dossier") ?? "").trim() || null;
    const view = await getDocumentsViewEtudiant(student.id, dossierId);
    if (!view) return erreurJson(404, "ENCADREMENT_INTROUVABLE", "Aucune thèse n'est associée à ce compte.");
    return json(view);
  } catch (error) {
    return reponseErreur(error);
  }
}

/** Ajoute un document dans un dossier, ou dépose une nouvelle version d'un document. */
export async function POST(request: Request) {
  try {
    const student = await etudiantConnecte();
    const form = await request.formData();
    const fichier = form.get("fichier");
    if (!(fichier instanceof File) || fichier.size <= 0) {
      throw new ErreurApi(422, "FICHIER_VIDE", "Choisissez un fichier à déposer.");
    }
    const dossierId = texte(form.get("dossier_id")).trim();
    const documentId = texte(form.get("document_id")).trim() || null;
    const nom = texte(form.get("nom")).trim();
    const noteVersion = texte(form.get("note_de_version")).trim();

    if (documentId) {
      const vue = await deposerVersionEtudiant(student, documentId, { file: fichier, noteVersion });
      return json(vue, 201);
    }
    if (!dossierId) {
      throw new ErreurApi(422, "VALIDATION", "Choisissez un dossier de destination.");
    }
    const vue = await creerDocumentEtudiant(student, dossierId, {
      nom: nom || fichier.name,
      file: fichier,
      noteVersion,
    });
    return json({ ...vue, owned: true }, 201);
  } catch (error) {
    return reponseErreur(error);
  }
}
