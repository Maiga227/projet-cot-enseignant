import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { SupportError } from "./support-service";

export function problem(
  status: number,
  code: string,
  title: string,
  detail: string,
  traceId: string,
  extra?: Record<string, unknown>,
) {
  return NextResponse.json(
    { type: "about:blank", title, status, code, detail, traceId, ...extra },
    {
      status,
      headers: {
        "Content-Type": "application/problem+json",
        "Cache-Control": "no-store",
      },
    },
  );
}

export function apiErrorResponse(error: unknown): NextResponse {
  const traceId = randomUUID();
  if (error instanceof SupportError) {
    return problem(error.status, error.code, error.title, error.detail, traceId);
  }
  return problem(
    500,
    "ERREUR_INTERNE",
    "Erreur interne",
    "L'opération n'a pas pu être terminée. Réessayez.",
    traceId,
  );
}

export async function readJsonBody(request: Request): Promise<Record<string, unknown>> {
  try {
    const body: unknown = await request.json();
    if (body && typeof body === "object" && !Array.isArray(body)) {
      return body as Record<string, unknown>;
    }
    return {};
  } catch {
    return {};
  }
}
