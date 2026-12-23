import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { buildErrorReportCsv } from "@/lib/notes-error-report";
import { importAnalysisStore } from "@/lib/notes-import-store";
import { getCurrentStudent } from "@/lib/session";
import { getEvaluationTp } from "@/features/doctorant/server/moi";

function problem(
  status: number,
  code: string,
  title: string,
  detail: string,
  traceId: string,
) {
  return NextResponse.json(
    { type: "about:blank", title, status, code, detail, traceId },
    {
      status,
      headers: { "Content-Type": "application/problem+json", "Cache-Control": "no-store" },
    },
  );
}

type RouteContext = { params: Promise<{ evaluationId: string; analysisId: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const traceId = randomUUID();
  const student = await getCurrentStudent();
  if (!student) {
    return problem(
      404,
      "RAPPORT_INTROUVABLE",
      "Rapport introuvable",
      "Le rapport demandé n'existe pas ou n'est plus disponible.",
      traceId,
    );
  }

  const { evaluationId, analysisId } = await context.params;
  const evaluation = await getEvaluationTp(student, evaluationId);
  if (!evaluation) {
    return problem(
      404,
      "RAPPORT_INTROUVABLE",
      "Rapport introuvable",
      "Le rapport demandé n'existe pas ou n'est plus disponible.",
      traceId,
    );
  }

  const lookup = importAnalysisStore.get(analysisId, student.id, evaluationId);
  if (lookup.status === "not-found") {
    return problem(
      404,
      "RAPPORT_INTROUVABLE",
      "Rapport introuvable",
      "Le rapport demandé n'existe pas ou n'est plus disponible.",
      traceId,
    );
  }
  if (lookup.status === "expired") {
    return problem(
      410,
      "RAPPORT_EXPIRE",
      "Rapport expiré",
      "Le rapport n'est plus disponible. Importez à nouveau le fichier.",
      traceId,
    );
  }

  const csv = buildErrorReportCsv(lookup.analysis.rejected);
  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${lookup.analysis.reportFileName}"`,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
