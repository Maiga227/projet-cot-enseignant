import { acteurConnecte } from "@/features/encadrement/server/auth-route";
import { canauxActeur } from "@/features/encadrement/server/messaging-service";
import { erreurJson } from "@/features/encadrement/server/http";
import { subscribe, type BusEvent } from "@/features/encadrement/server/events";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Flux temps réel (Server-Sent Events) de la messagerie : message.recu,
 * fil.mis_a_jour, compteur.non_lus. Reconnexion avec reprise depuis le
 * dernier identifiant reçu (Last-Event-ID). Repli : interrogation 30-60 s.
 */
export async function GET(request: Request) {
  let acteur;
  try {
    acteur = await acteurConnecte();
  } catch {
    return erreurJson(401, "NON_AUTHENTIFIE", "Session expirée. Reconnectez-vous.");
  }

  const channels = canauxActeur(acteur);
  const headerId = request.headers.get("last-event-id");
  const queryId = new URL(request.url).searchParams.get("lastEventId");
  const parsed = Number(headerId ?? queryId ?? "");
  const lastEventId = Number.isFinite(parsed) && parsed > 0 ? parsed : null;

  const encoder = new TextEncoder();
  let cleanup = () => {};
  let heartbeat: ReturnType<typeof setInterval> | null = null;

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      let closed = false;
      const enqueue = (chunk: string) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(chunk));
        } catch {
          closed = true;
        }
      };
      const send = (event: string, data: string, id?: number) => {
        enqueue(`${id !== undefined ? `id: ${id}\n` : ""}event: ${event}\ndata: ${data}\n\n`);
      };
      const onEvent = (msg: BusEvent) => send(msg.event, msg.data, msg.id);

      enqueue(`event: hello\ndata: ${JSON.stringify({ role: acteur.role })}\n\n`);
      cleanup = subscribe(channels, onEvent, lastEventId);

      heartbeat = setInterval(() => enqueue(`: ping\n\n`), 25_000);
      const fermer = () => {
        if (closed) return;
        closed = true;
        cleanup();
        if (heartbeat) clearInterval(heartbeat);
        try {
          controller.close();
        } catch {
          // Déjà fermé.
        }
      };
      request.signal.addEventListener("abort", fermer);
    },
    cancel() {
      cleanup();
      if (heartbeat) clearInterval(heartbeat);
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
