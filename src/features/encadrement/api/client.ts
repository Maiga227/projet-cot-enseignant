/**
 * Couche d'accès typée à l'API du module (/api/v1).
 * Toutes les réponses d'erreur sont au format { erreur: { code, message, details } }.
 * L'API est servie localement (mêmes routes que celles du système central) ;
 * changer API_BASE permet de brancher un central réel sans toucher aux écrans.
 */

import type {
  ConversationDetailView,
  ConversationListResponse,
  ConversationSummary,
  EncadrementDetailView,
  EncadrementDocumentsView,
  EncadrementDocumentView,
  EncadrementListResponse,
  InterlocuteursResponse,
  MessageView,
  PieceJointeView,
  ReunionView,
  TeacherNotificationView,
} from "../domain/types";

export const API_BASE = "/api/v1";

export type ApiResult<T> =
  | { ok: true; status: number; data: T }
  | { ok: false; status: number; code: string; message: string; details?: Record<string, unknown> };

type ErrBody = { erreur?: { code?: unknown; message?: unknown; details?: unknown } };

export async function appelApi<T>(path: string, init: RequestInit = {}): Promise<ApiResult<T>> {
  try {
    const headers = new Headers(init.headers);
    if (typeof init.body === "string" && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }
    const response = await fetch(`${API_BASE}${path}`, { ...init, headers, cache: "no-store" });
    let data: unknown = null;
    try {
      data = await response.json();
    } catch {
      // Corps vide ou non JSON.
    }
    if (response.ok) return { ok: true, status: response.status, data: data as T };
    const err = (data as ErrBody | null)?.erreur;
    return {
      ok: false,
      status: response.status,
      code: typeof err?.code === "string" ? err.code : "ERREUR",
      message:
        typeof err?.message === "string"
          ? err.message
          : "L'opération n'a pas pu être terminée. Réessayez.",
      details:
        err?.details && typeof err.details === "object"
          ? (err.details as Record<string, unknown>)
          : undefined,
    };
  } catch {
    return {
      ok: false,
      status: 0,
      code: "RESEAU",
      message: "La connexion a été perdue. Réessayez.",
    };
  }
}

/** Envoi multipart avec barre de progression (XHR) ; annulable en supprimant l'appelant. */
export function envoyerMultipart<T>(
  path: string,
  form: FormData,
  onProgress?: (pourcent: number) => void,
): Promise<ApiResult<T>> {
  return new Promise((resolve) => {
    try {
      const xhr = new XMLHttpRequest();
      xhr.open("POST", `${API_BASE}${path}`);
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable && event.total > 0) {
          onProgress?.(Math.min(100, Math.round((event.loaded / event.total) * 100)));
        }
      };
      xhr.onload = () => {
        let data: unknown = null;
        try {
          data = JSON.parse(xhr.responseText);
        } catch {
          // Réponse non JSON.
        }
        if (xhr.status >= 200 && xhr.status < 300) {
          onProgress?.(100);
          resolve({ ok: true, status: xhr.status, data: data as T });
          return;
        }
        const err = (data as ErrBody | null)?.erreur;
        resolve({
          ok: false,
          status: xhr.status,
          code: typeof err?.code === "string" ? err.code : "ERREUR",
          message:
            typeof err?.message === "string"
              ? err.message
              : "L'envoi a échoué. Réessayez.",
          details:
            err?.details && typeof err.details === "object"
              ? (err.details as Record<string, unknown>)
              : undefined,
        });
      };
      xhr.onerror = () => {
        resolve({
          ok: false,
          status: 0,
          code: "RESEAU",
          message: "La connexion a été perdue. Réessayez.",
        });
      };
      xhr.onabort = () => {
        resolve({ ok: false, status: 0, code: "ANNULE", message: "Envoi annulé." });
      };
      xhr.send(form);
    } catch {
      resolve({ ok: false, status: 0, code: "RESEAU", message: "L'envoi a échoué. Réessayez." });
    }
  });
}

export const api = {
  // ---- Encadrements ----
  encadrements(params: { niveau?: string; q?: string; statut?: string; page?: number; taille?: number }) {
    const p = new URLSearchParams();
    if (params.niveau && params.niveau !== "tous") p.set("niveau", params.niveau);
    if (params.q) p.set("q", params.q);
    if (params.statut) p.set("statut", params.statut);
    if (params.page) p.set("page", String(params.page));
    if (params.taille) p.set("taille", String(params.taille));
    const qs = p.toString();
    return appelApi<EncadrementListResponse>(`/enseignant/encadrements${qs ? `?${qs}` : ""}`);
  },
  encadrement(id: string) {
    return appelApi<EncadrementDetailView>(`/encadrements/${encodeURIComponent(id)}`);
  },
  creerReunion(encadrementId: string, body: Record<string, unknown>, idempotencyKey: string) {
    return appelApi<ReunionView>(`/encadrements/${encodeURIComponent(encadrementId)}/reunions`, {
      method: "POST",
      headers: { "Idempotency-Key": idempotencyKey },
      body: JSON.stringify(body),
    });
  },
  salles(date: string, debut: string, fin: string) {
    return appelApi<{ donnees: { libelle: string; type: "salle" | "visio"; disponible: boolean }[] }>(
      `/salles/disponibilites?date=${encodeURIComponent(date)}&debut=${encodeURIComponent(debut)}&fin=${encodeURIComponent(fin)}`,
    );
  },

  // ---- Messagerie ----
  conversations(params: { filtre?: string; q?: string } = {}) {
    const p = new URLSearchParams();
    if (params.filtre && params.filtre !== "tous") p.set("filtre", params.filtre);
    if (params.q) p.set("q", params.q);
    const qs = p.toString();
    return appelApi<ConversationListResponse>(`/conversations${qs ? `?${qs}` : ""}`);
  },
  creerConversation(body: { type: "encadre" | "administration"; interlocuteur_id: string }) {
    return appelApi<ConversationSummary>("/conversations", {
      method: "POST",
      body: JSON.stringify(body),
    });
  },
  conversation(id: string, params: { avant?: string; limite?: number } = {}) {
    const p = new URLSearchParams();
    if (params.avant) p.set("avant", params.avant);
    if (params.limite) p.set("limite", String(params.limite));
    const qs = p.toString();
    return appelApi<ConversationDetailView>(`/conversations/${encodeURIComponent(id)}${qs ? `?${qs}` : ""}`);
  },
  messages(id: string, avant?: string) {
    const p = new URLSearchParams();
    if (avant) p.set("avant", avant);
    p.set("limite", "30");
    return appelApi<{ donnees: MessageView[]; pagination: { avant: null; total: number; suivant: string | null } }>(
      `/conversations/${encodeURIComponent(id)}/messages?${p.toString()}`,
    );
  },
  envoyerMessage(conversationId: string, body: { texte: string; pieces_jointes: string[] }, idempotencyKey: string) {
    return appelApi<MessageView>(`/conversations/${encodeURIComponent(conversationId)}/messages`, {
      method: "POST",
      headers: { "Idempotency-Key": idempotencyKey },
      body: JSON.stringify(body),
    });
  },
  marquerLu(conversationId: string) {
    return appelApi<{ total_non_lus: number }>(`/conversations/${encodeURIComponent(conversationId)}/lu`, {
      method: "POST",
    });
  },
  televerserFichier(file: File, onProgress?: (p: number) => void) {
    const form = new FormData();
    form.set("fichier", file);
    return envoyerMultipart<PieceJointeView>("/fichiers", form, onProgress);
  },
  interlocuteurs(q?: string) {
    const qs = q ? `?q=${encodeURIComponent(q)}` : "";
    return appelApi<InterlocuteursResponse>(`/annuaire/interlocuteurs${qs}`);
  },

  // ---- Documents ----
  documentsView(encadrementId: string) {
    return appelApi<EncadrementDocumentsView>(`/encadrements/${encodeURIComponent(encadrementId)}/dossiers`);
  },
  creerDossier(encadrementId: string, nom: string) {
    return appelApi<{ id: string; nom: string }>(`/encadrements/${encodeURIComponent(encadrementId)}/dossiers`, {
      method: "POST",
      body: JSON.stringify({ nom }),
    });
  },
  deposerDocument(
    dossierId: string,
    form: FormData,
    onProgress?: (p: number) => void,
  ) {
    return envoyerMultipart<EncadrementDocumentView>(
      `/dossiers/${encodeURIComponent(dossierId)}/documents`,
      form,
      onProgress,
    );
  },
  changerStatutDocument(docId: string, statut: string) {
    return appelApi<EncadrementDocumentView>(`/documents/${encodeURIComponent(docId)}`, {
      method: "PATCH",
      body: JSON.stringify({ statut }),
    });
  },
  commenterDocument(docId: string, texte: string) {
    return appelApi<EncadrementDocumentView>(`/documents/${encodeURIComponent(docId)}/commentaires`, {
      method: "POST",
      body: JSON.stringify({ texte }),
    });
  },

  // ---- Notifications enseignant ----
  notificationsTeacher() {
    return appelApi<{
      donnees: TeacherNotificationView[];
      pagination: { total: number; non_lues: number };
    }>("/notifications");
  },
  marquerNotificationLue(id: string) {
    return appelApi<{ unread: number }>(`/notifications/${encodeURIComponent(id)}/lue`, { method: "POST" });
  },
  toutMarquerLues() {
    return appelApi<{ ids: string[]; unread: number }>("/notifications/lu", { method: "POST" });
  },
  restaurerNotifications(ids: string[]) {
    return appelApi<{ unread: number }>("/notifications/restaurer", {
      method: "POST",
      body: JSON.stringify({ ids }),
    });
  },
};
