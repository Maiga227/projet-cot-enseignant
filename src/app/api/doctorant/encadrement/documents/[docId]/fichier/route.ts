import { getCurrentStudent } from "@/lib/session";
import { getVersionCouranteFichierEtudiant } from "@/features/encadrement/server/documents-service";
import { ErreurApi, reponseErreur } from "@/features/encadrement/server/http";

export const dynamic = "force-dynamic";

function mimeDepuisType(type: string): string {
  const t = type.toUpperCase();
  if (t === "PDF") return "application/pdf";
  if (t === "PNG") return "image/png";
  if (t === "JPG" || t === "JPEG") return "image/jpeg";
  if (t === "GIF") return "image/gif";
  if (t === "WEBP") return "image/webp";
  if (t === "SVG") return "image/svg+xml";
  if (t === "BMP") return "image/bmp";
  if (t === "AVIF") return "image/avif";
  if (t === "TXT") return "text/plain; charset=utf-8";
  if (t === "CSV") return "text/csv; charset=utf-8";
  if (t === "ZIP") return "application/zip";
  if (t === "DOCX") return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  if (t === "XLSX") return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
  if (t === "PPTX") return "application/vnd.openxmlformats-officedocument.presentationml.presentation";
  return "application/octet-stream";
}

/** Télécharge la version courante d'un document de la thèse du doctorant connecté. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ docId: string }> },
) {
  try {
    const student = await getCurrentStudent();
    if (!student) throw new ErreurApi(401, "NON_AUTHENTIFIE", "Session expirée. Reconnectez-vous.");
    const { docId } = await params;
    const fichier = await getVersionCouranteFichierEtudiant(student.id, docId);
    const body = fichier.content ? new Uint8Array(fichier.content) : new Uint8Array();
    return new Response(body, {
      status: 200,
      headers: {
        "Content-Type": mimeDepuisType(fichier.type),
        "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(fichier.nomFichier)}`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    return reponseErreur(error);
  }
}
