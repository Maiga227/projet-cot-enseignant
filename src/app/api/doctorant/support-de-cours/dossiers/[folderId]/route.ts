import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getCurrentStudent } from "@/lib/session";
import { estDoctorant } from "@/features/doctorant/server/moi";
import { apiErrorResponse, problem, readJsonBody } from "@/features/support-cours/server/http";
import { deleteFolderDoctorant, renameFolderDoctorant } from "@/features/support-cours/server/support-service";

export const dynamic = "force-dynamic";

export async function PATCH(request: Request, { params }: { params: Promise<{ folderId: string }> }) {
  const student = await getCurrentStudent();
  if (!student || !estDoctorant(student)) {
    return problem(401, "NON_AUTHENTIFIE", "Non authentifié", "Vous devez être connecté pour renommer un dossier.", randomUUID());
  }
  const { folderId } = await params;
  const body = await readJsonBody(request);
  try {
    const updated = await renameFolderDoctorant(student.id, folderId, typeof body.name === "string" ? body.name : "");
    return NextResponse.json(updated, { status: 200, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ folderId: string }> }) {
  const student = await getCurrentStudent();
  if (!student || !estDoctorant(student)) {
    return problem(401, "NON_AUTHENTIFIE", "Non authentifié", "Vous devez être connecté pour supprimer un dossier.", randomUUID());
  }
  const { folderId } = await params;
  try {
    const result = await deleteFolderDoctorant(student.id, folderId);
    return NextResponse.json(result, { status: 200, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
