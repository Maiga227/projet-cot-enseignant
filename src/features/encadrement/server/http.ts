import { NextResponse } from "next/server";

export class ErreurApi extends Error {
  status: number;
  code: string;
  details?: Record<string, unknown>;

  constructor(status: number, code: string, message: string, details?: Record<string, unknown>) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

/** Réponse d'erreur normalisée : { erreur: { code, message, details } }. */
export function erreurJson(
  status: number,
  code: string,
  message: string,
  details?: Record<string, unknown>,
): NextResponse {
  return NextResponse.json(
    { erreur: { code, message, ...(details ? { details } : {}) } },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

export function reponseErreur(error: unknown): NextResponse {
  if (error instanceof ErreurApi) {
    return erreurJson(error.status, error.code, error.message, error.details);
  }
  console.error("[encadrement] erreur interne", error);
  return erreurJson(500, "ERREUR_INTERNE", "L'opération n'a pas pu être terminée. Réessayez.");
}

export function json(data: unknown, status = 200): NextResponse {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

/** Réponse sans contenu (204) pour les suppressions et restaurations. */
export function reponseVide(): NextResponse {
  return new NextResponse(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}

export async function lireCorps(request: Request): Promise<Record<string, unknown>> {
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

export function texte(v: unknown): string {
  return typeof v === "string" ? v : "";
}

export function cleIdempotence(request: Request): string | null {
  const raw = request.headers.get("Idempotency-Key");
  const val = raw?.trim();
  return val ? val.slice(0, 120) : null;
}
