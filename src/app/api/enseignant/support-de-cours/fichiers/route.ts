import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getCurrentTeacher } from "@/lib/teacher-session";
import { apiErrorResponse, problem } from "@/features/support-cours/server/http";
import { SupportError, uploadFile } from "@/features/support-cours/server/support-service";
import { SUPPORT_MAX_UPLOAD_BYTES, formatTailleFichier } from "@/features/support-cours/domain/rules";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const teacher = await getCurrentTeacher();
  if (!teacher) {
    return problem(
      401,
      "NON_AUTHENTIFIE",
      "Non authentifié",
      "Vous devez être connecté pour ajouter un fichier.",
      randomUUID(),
    );
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return problem(
      400,
      "REQUETE_INVALIDE",
      "Requête invalide",
      "Le fichier n'a pas pu être reçu.",
      randomUUID(),
    );
  }

  const courseId = typeof form.get("courseId") === "string" ? (form.get("courseId") as string) : "";
  const parentIdValue = form.get("parentId");
  const parentId = typeof parentIdValue === "string" && parentIdValue ? parentIdValue : null;
  const fichier = form.get("fichier");

  if (!fichier || typeof fichier === "string") {
    return problem(
      400,
      "FICHIER_ABSENT",
      "Fichier absent",
      "Aucun fichier n'a été envoyé.",
      randomUUID(),
    );
  }
  if (fichier.size > SUPPORT_MAX_UPLOAD_BYTES) {
    return apiErrorResponse(
      new SupportError(
        413,
        "FICHIER_TROP_LOURD",
        "Fichier trop lourd",
        `Le fichier dépasse ${formatTailleFichier(SUPPORT_MAX_UPLOAD_BYTES)}.`,
      ),
    );
  }

  try {
    const content = new Uint8Array(await fichier.arrayBuffer());
    const created = await uploadFile(teacher.id, {
      courseId,
      parentId,
      fileName: fichier.name,
      mimeType: fichier.type,
      content,
    });
    return NextResponse.json(created, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
