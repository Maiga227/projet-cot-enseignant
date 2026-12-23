import { enseignantConnecte } from "@/features/encadrement/server/auth-route";
import { getVersionFichier } from "@/features/encadrement/server/documents-service";
import { reponseErreur } from "@/features/encadrement/server/http";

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
  return "application/octet-stream";
}

export async function GET(_request: Request, { params }: { params: Promise<{ docId: string; n: string }> }) {
  try {
    const teacher = await enseignantConnecte();
    const { docId, n } = await params;
    const numero = Number(n);
    if (!Number.isInteger(numero) || numero < 1) {
      return Response.json({ erreur: { code: "VALIDATION", message: "Version invalide." } }, { status: 422 });
    }
    const fichier = await getVersionFichier(teacher.id, docId, numero);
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
