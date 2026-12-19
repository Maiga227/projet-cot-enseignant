import { getCurrentTeacher } from "@/lib/teacher-session";
import { getCurrentStudent } from "@/lib/session";
import { latestGrilleVersion } from "@/lib/horaires-grille-server";

export const dynamic = "force-dynamic";

/**
 * Flux d'événements (SSE) : émet « grille.mise_a_jour » dès qu'une version
 * de grille horaire change. Le client recharge alors la grille puis les
 * séances, sans recharger la page.
 */
export async function GET(request: Request) {
  const teacher = await getCurrentTeacher();
  if (!teacher) {
    const student = await getCurrentStudent();
    if (!student) return new Response("Non authentifié.", { status: 401 });
  }

  const encoder = new TextEncoder();
  let closed = false;
  let timer: ReturnType<typeof setInterval> | null = null;

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (chunk: string) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(chunk));
        } catch {
          /* flux fermé */
        }
      };

      send(": connecté\n\n");
      let lastVersion = await latestGrilleVersion().catch(() => null);

      const close = () => {
        if (closed) return;
        closed = true;
        if (timer) clearInterval(timer);
        try {
          controller.close();
        } catch {
          /* déjà fermé */
        }
      };

      request.signal.addEventListener("abort", close);

      timer = setInterval(async () => {
        if (closed) return;
        try {
          const current = await latestGrilleVersion();
          if (current && current !== lastVersion) {
            lastVersion = current;
            send(`event: grille.mise_a_jour\ndata: ${JSON.stringify({ version: current })}\n\n`);
          } else {
            send(": ping\n\n");
          }
        } catch {
          /* nouvelle tentative au prochain cycle */
        }
      }, 3000);
    },
    cancel() {
      closed = true;
      if (timer) clearInterval(timer);
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
