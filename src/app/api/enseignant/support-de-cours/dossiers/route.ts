import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getCurrentTeacher } from "@/lib/teacher-session";
import { apiErrorResponse, problem, readJsonBody } from "@/features/support-cours/server/http";
import { createFolder } from "@/features/support-cours/server/support-service";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const teacher = await getCurrentTeacher();
  if (!teacher) {
    return problem(
      401,
      "NON_AUTHENTIFIE",
      "Non authentifié",
      "Vous devez être connecté pour créer un dossier.",
      randomUUID(),
    );
  }
  const body = await readJsonBody(request);
  try {
    const created = await createFolder(teacher.id, {
      courseId: typeof body.courseId === "string" ? body.courseId : "",
      parentId: typeof body.parentId === "string" && body.parentId ? body.parentId : null,
      name: typeof body.name === "string" ? body.name : "",
    });
    return NextResponse.json(created, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
