import { notFound } from "next/navigation";
import { requireTeacher } from "@/lib/teacher-session";
import { getDossiers, getThread } from "@/features/encadrement/server/mail-service";
import { normaliserDossier, normaliserLibelle, normaliserFiltre } from "@/features/encadrement/domain/mail";
import { MailThreadScreen } from "@/features/encadrement/components/mail-thread-screen";
import { TeacherAppShell } from "../../../teacher-app-shell";

export const dynamic = "force-dynamic";

function premier(v: string | string[] | undefined): string {
  return Array.isArray(v) ? v[0] ?? "" : v ?? "";
}

export default async function TeacherMailThreadPage({
  params,
  searchParams,
}: {
  params: Promise<{ filId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const teacher = await requireTeacher();
  const { filId } = await params;
  const sp = await searchParams;
  const dossier = normaliserDossier(premier(sp.dossier));
  const libelle = normaliserLibelle(premier(sp.libelle));
  const filtre = normaliserFiltre(premier(sp.filtre));
  const q = premier(sp.q).trim().slice(0, 80);
  const encadrement = premier(sp.encadrement).trim() || null;
  const message = premier(sp.message).trim() || null;

  const acteur = { role: "enseignant" as const, id: teacher.id };
  const opts = {
    dossier: dossier ?? undefined,
    libelle: libelle ?? undefined,
    filtre: filtre ?? undefined,
    q: q || undefined,
    encadrement: encadrement ?? undefined,
  };

  let thread;
  try {
    thread = await getThread(acteur, filId, opts);
  } catch {
    notFound();
  }

  const counters = await getDossiers(acteur);

  return (
    <TeacherAppShell teacher={teacher} shellClassName="conversation-shell mail-shell">
      <MailThreadScreen
        thread={thread}
        initialCounters={counters}
        selection={{
          dossier: dossier ?? thread.dossier,
          libelle,
          filtre,
          q,
          encadrement,
        }}
        userId={teacher.id}
        teacherName={`${teacher.firstName} ${teacher.lastName}`}
        initialMessageId={message}
      />
    </TeacherAppShell>
  );
}
