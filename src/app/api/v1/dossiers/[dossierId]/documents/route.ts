import { enseignantConnecte } from "@/features/encadrement/server/auth-route";
import { deposerDocument, listerDocumentsDossier } from "@/features/encadrement/server/documents-service";
import { ErreurApi, json, reponseErreur, texte } from "@/features/encadrement/server/http";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ dossierId: string }> }) {
  try {
    const teacher = await enseignantConnecte();
    const { dossierId } = await params;
    const docs = await listerDocumentsDossier(teacher.id, dossierId);
    return json({ donnees: docs });
  } catch (error) {
    return reponseErreur(error);
  }
}

/** Dépose un document (v1) ou une nouvelle version (multipart : fichier, note_de_version, document_id, nom). */
export async function POST(request: Request, { params }: { params: Promise<{ dossierId: string }> }) {
  try {
    const teacher = await enseignantConnecte();
    const { dossierId } = await params;
    let form: FormData;
    try {
      form = await request.formData();
    } catch {
      throw new ErreurApi(400, "CORPS_INVALIDE", "Envoi multipart attendu.");
    }
    const fichier = form.get("fichier");
    if (!fichier || typeof fichier === "string" || typeof (fichier as Blob).arrayBuffer !== "function") {
      throw new ErreurApi(422, "FICHIER_MANQUANT", "Choisissez un fichier à déposer.", {
        champs: { fichier: "Choisissez un fichier à déposer." },
      });
    }
    const doc = await deposerDocument(teacher.id, dossierId, {
      file: fichier as File,
      noteVersion: texte(form.get("note_de_version")),
      nom: texte(form.get("nom")),
      documentId: texte(form.get("document_id")) || null,
    });
    return json(doc, 201);
  } catch (error) {
    return reponseErreur(error);
  }
}
