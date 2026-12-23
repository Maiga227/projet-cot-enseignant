import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getCurrentStudent } from "@/lib/session";
import { estDoctorant } from "@/features/doctorant/server/moi";
import { apiErrorResponse, problem } from "@/features/support-cours/server/http";
import { contentDispositionAttachment, getFileForDoctorantDownload } from "@/features/support-cours/server/support-service";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ fileId: string }> }) {
  const student = await getCurrentStudent();
  if (!student || !estDoctorant(student)) {
    return problem(401, "NON_AUTHENTIFIE", "Non authentifié", "Vous devez être connecté pour télécharger ce fichier.", randomUUID());
  }
  const { fileId } = await params;
  try {
    const file = await getFileForDoctorantDownload(student.id, fileId);
    const body = new Uint8Array(file.content as Uint8Array);
    return new NextResponse(body, {
      status: 200,
      headers: {
        "Content-Type": file.mimeType || "application/octet-stream",
        "Content-Disposition": contentDispositionAttachment(file.name),
        "Content-Length": String(body.byteLength),
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
