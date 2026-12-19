import { requireTeacher } from "@/lib/teacher-session";
import { listThreads, getDossiers, getThread } from "@/features/encadrement/server/mail-service";
import { normaliserDossier, normaliserLibelle, normaliserFiltre } from "@/features/encadrement/domain/mail";
import { MailWorkspace } from "@/features/encadrement/components/mail-workspace";
import { TeacherAppShell } from "../../teacher-app-shell";

export const dynamic = "force-dynamic";

function premier(v: string | string[] | undefined): string {
  return Array.isArray(v) ? v[0] ?? "" : v ?? "";
}

export default async function TeacherMessageThreadPage({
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

  const acteur = { role: "enseignant" as const, id: teacher.id };
  const opts = {
    dossier: dossier ?? undefined,
    libelle: libelle ?? undefined,
    filtre: filtre ?? undefined,
    q: q || undefined,
    encadrement: encadrement ?? undefined,
  };
  const [list, counters, thread] = await Promise.all([
    listThreads(acteur, opts),
    getDossiers(acteur),
    getThread(acteur, filId, opts),
  ]);

  const selection = {
    dossier: dossier ?? (libelle ? null : "reception"),
    libelle,
    filtre,
    q,
    encadrement,
  };

  return (
    <TeacherAppShell teacher={teacher} shellClassName="conversation-shell">
      <MailWorkspace
        initialList={list}
        initialCounters={counters}
        selection={selection}
        activeId={filId}
        initialThread={thread}
        pageMode="fil"
        teacherName={`${teacher.firstName} ${teacher.lastName}`}
      />
    </TeacherAppShell>
  );
}
