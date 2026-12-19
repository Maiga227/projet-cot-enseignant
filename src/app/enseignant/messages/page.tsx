import { requireTeacher } from "@/lib/teacher-session";
import { listThreads, getDossiers } from "@/features/encadrement/server/mail-service";
import { normaliserDossier, normaliserLibelle, normaliserFiltre } from "@/features/encadrement/domain/mail";
import { MailWorkspace } from "@/features/encadrement/components/mail-workspace";
import { TeacherAppShell } from "../teacher-app-shell";

export const dynamic = "force-dynamic";

function premier(v: string | string[] | undefined): string {
  return Array.isArray(v) ? v[0] ?? "" : v ?? "";
}

export default async function TeacherMessagesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const teacher = await requireTeacher();
  const sp = await searchParams;
  const dossier = normaliserDossier(premier(sp.dossier));
  const libelle = normaliserLibelle(premier(sp.libelle));
  const filtre = normaliserFiltre(premier(sp.filtre));
  const q = premier(sp.q).trim().slice(0, 80);
  const encadrement = premier(sp.encadrement).trim() || null;

  const acteur = { role: "enseignant" as const, id: teacher.id };
  const list = await listThreads(acteur, {
    dossier: dossier ?? undefined,
    libelle: libelle ?? undefined,
    filtre: filtre ?? undefined,
    q: q || undefined,
    encadrement: encadrement ?? undefined,
  });
  const counters = await getDossiers(acteur);

  const selection = {
    dossier: dossier ?? (libelle ? null : "reception"),
    libelle,
    filtre,
    q,
    encadrement,
  };

  const titre = `${teacher.firstName} ${teacher.lastName}`;

  return (
    <TeacherAppShell teacher={teacher} shellClassName="conversation-shell">
      <MailWorkspace
        initialList={list}
        initialCounters={counters}
        selection={selection}
        activeId={null}
        initialThread={null}
        pageMode="liste"
        teacherName={titre}
      />
    </TeacherAppShell>
  );
}
