import { notFound } from "next/navigation";
import { requireStudent } from "@/lib/session";
import { agirSurFil, getDossiers, getThread } from "@/features/encadrement/server/mail-service";
import { normaliserDossier, normaliserLibelle, normaliserFiltre, MAIL_BASE_DOCTORANT } from "@/features/encadrement/domain/mail";
import { MailThreadScreen } from "@/features/encadrement/components/mail-thread-screen";
import { DoctorantAppShell } from "../../../doctorant-shell";

export const dynamic = "force-dynamic";

function premier(v: string | string[] | undefined): string {
  return Array.isArray(v) ? v[0] ?? "" : v ?? "";
}

export default async function DoctorantMailThreadPage({
  params,
  searchParams,
}: {
  params: Promise<{ filId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const student = await requireStudent();
  const { filId } = await params;
  const sp = await searchParams;
  const dossier = normaliserDossier(premier(sp.dossier));
  const libelle = normaliserLibelle(premier(sp.libelle));
  const filtre = normaliserFiltre(premier(sp.filtre));
  const q = premier(sp.q).trim().slice(0, 80);
  const encadrement = premier(sp.encadrement).trim() || null;
  const message = premier(sp.message).trim() || null;
  const acteur = { role: "etudiant" as const, id: student.id };
  let thread;
  try {
    thread = await getThread(acteur, filId);
  } catch {
    notFound();
  }
  if (thread.non_lus > 0) {
    try {
      await agirSurFil(acteur, filId, "lu");
    } catch {
      /* la lecture reste possible */
    }
  }
  const counters = await getDossiers(acteur);
  return (
    <DoctorantAppShell student={student} shellClassName="conversation-shell mail-shell">
      <MailThreadScreen
        thread={thread}
        initialCounters={counters}
        selection={{ dossier: dossier ?? thread.dossier, libelle, filtre, q, encadrement }}
        userId={student.id}
        teacherName={`${student.firstName} ${student.lastName}`}
        basePath={MAIL_BASE_DOCTORANT}
        side="encadre"
        initialMessageId={message}
      />
    </DoctorantAppShell>
  );
}
