import { requireTeacher } from "@/lib/teacher-session";
import { listConversations } from "@/features/encadrement/server/messaging-service";
import { ListeConversations } from "@/features/encadrement/components/messagerie-shared";
import { normaliserFiltreMessagerie } from "@/features/encadrement/domain/messagerie";
import { OfflineBanner } from "@/features/encadrement/components/ui";
import styles from "@/app/enseignant/encadrement/encadrement.module.css";
import { TeacherAppShell } from "../teacher-app-shell";

export const dynamic = "force-dynamic";

export default async function TeacherMessagesPage({
  searchParams,
}: {
  searchParams: Promise<{ filtre?: string | string[]; q?: string | string[] }>;
}) {
  const teacher = await requireTeacher();
  const sp = await searchParams;
  const filtre = normaliserFiltreMessagerie(Array.isArray(sp.filtre) ? sp.filtre[0] : sp.filtre);
  const q = (Array.isArray(sp.q) ? sp.q[0] ?? "" : sp.q ?? "").trim().slice(0, 80);

  const list = await listConversations(
    { role: "enseignant", id: teacher.id },
    { filtre: filtre === "tous" ? null : filtre, q: q || null },
  );

  return (
    <TeacherAppShell teacher={teacher} shellClassName="support-shell">
      <section className={`page ${styles.root} ${styles.messagerieRoot}`}>
        <OfflineBanner />
        <div className={styles.listPane}>
          <ListeConversations initial={list} initialFiltre={filtre} initialQ={q} activeId={null} />
        </div>
        <div className={styles.chatPane}>
          <div className={styles.chatPlaceholder}>Sélectionnez une conversation</div>
        </div>
      </section>
    </TeacherAppShell>
  );
}
