import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getCurrentTeacher } from "@/lib/teacher-session";
import { apiErrorResponse, problem, readJsonBody } from "@/features/support-cours/server/http";
import { deleteFile, renameFile } from "@/features/support-cours/server/support-service";

export const dynamic = "force-dynamic";

export async function PATCH(request: Request, { params }: { params: Promise<{ fileId: string }> }) {
  const teacher = await getCurrentTeacher();
  if (!teacher) {
    return problem(
      401,
      "NON_AUTHENTIFIE",
      "Non authentifié",
      "Vous devez être connecté pour renommer un fichier.",
      randomUUID(),
    );
  }
  const { fileId } = await params;
  const body = await readJsonBody(request);
  try {
    const updated = await renameFile(teacher.id, fileId, typeof body.name === "string" ? body.name : "");
    return NextResponse.json(updated, { status: 200, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ fileId: string }> }) {
  const teacher = await getCurrentTeacher();
  if (!teacher) {
    return problem(
      401,
      "NON_AUTHENTIFIE",
      "Non authentifié",
      "Vous devez être connecté pour supprimer un fichier.",
      randomUUID(),
    );
  }
  const { fileId } = await params;
  try {
    const result = await deleteFile(teacher.id, fileId);
    return NextResponse.json(result, { status: 200, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
