import Link from "next/link";
import { requireTeacher } from "@/lib/teacher-session";
import { ErreurApi } from "@/features/encadrement/server/http";
import { getConversation, listConversations } from "@/features/encadrement/server/messaging-service";
import { ConversationView } from "@/features/encadrement/components/conversation-view";
import {
  construireQsMessagerie,
  normaliserFiltreMessagerie,
} from "@/features/encadrement/domain/messagerie";
import { EmptyState } from "@/features/encadrement/components/ui";
import styles from "@/app/enseignant/encadrement/encadrement.module.css";
import { TeacherAppShell } from "../../teacher-app-shell";

export const dynamic = "force-dynamic";

export default async function TeacherConversationPage({
  params,
  searchParams,
}: {
  params: Promise<{ conversationId: string }>;
  searchParams: Promise<{ filtre?: string | string[]; q?: string | string[] }>;
}) {
  const teacher = await requireTeacher();
  const { conversationId } = await params;
  const sp = await searchParams;
  const filtre = normaliserFiltreMessagerie(Array.isArray(sp.filtre) ? sp.filtre[0] : sp.filtre);
  const q = (Array.isArray(sp.q) ? sp.q[0] ?? "" : sp.q ?? "").trim().slice(0, 80);
  const filtersQs = construireQsMessagerie(filtre, q);
  const acteur = { role: "enseignant" as const, id: teacher.id };

  let detail;
  try {
    detail = await getConversation(acteur, conversationId, { limite: 30 });
  } catch (error) {
    const message =
      error instanceof ErreurApi
        ? error.status === 403
          ? "Vous n'avez pas accès à cette conversation."
          : "Cette conversation n'existe pas ou plus."
        : "Impossible de charger la conversation.";
    return (
      <TeacherAppShell teacher={teacher} shellClassName="support-shell">
        <section className={`page ${styles.root}`}>
          <div className={styles.errorState} role="alert">
            <strong>{message}</strong>
            <Link href={`/enseignant/messages${filtersQs}`} className={styles.btnSecondary}>
              ‹ Retour aux messages
            </Link>
          </div>
        </section>
      </TeacherAppShell>
    );
  }

  const list = await listConversations(acteur, {
    filtre: filtre === "tous" ? null : filtre,
    q: q || null,
  });

  if (!detail) {
    return (
      <TeacherAppShell teacher={teacher} shellClassName="support-shell">
        <section className={`page ${styles.root}`}>
          <EmptyState title="Conversation introuvable.">
            <Link href={`/enseignant/messages${filtersQs}`} className={styles.btnSecondary}>
              ‹ Retour aux messages
            </Link>
          </EmptyState>
        </section>
      </TeacherAppShell>
    );
  }

  return (
    <TeacherAppShell teacher={teacher} shellClassName="conversation-shell">
      <ConversationView
        key={conversationId}
        initial={detail}
        conversationId={conversationId}
        listInitial={list}
        listFiltre={filtre}
        listQ={q}
        filtersQs={filtersQs}
      />
    </TeacherAppShell>
  );
}
