import Link from "next/link";
import { notFound } from "next/navigation";
import { requireTeacher } from "@/lib/teacher-session";
import { getDossiers, getThread } from "@/features/encadrement/server/mail-service";
import { ErreurApi } from "@/features/encadrement/server/http";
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
  let introuvable = false;
  try {
    thread = await getThread(acteur, filId, opts);
  } catch (e) {
    if (e instanceof ErreurApi && e.status === 404) {
      introuvable = true;
    } else {
      notFound();
    }
  }

  if (introuvable) {
    return (
      <TeacherAppShell teacher={teacher} shellClassName="conversation-shell mail-shell">
        <div className="page bg-white">
          <div className="page-head px-4 pb-2 pt-3">
            <h1 className="page-title">Message introuvable</h1>
          </div>
          <div className="flex flex-col items-center gap-4 px-4 py-12 text-center">
            <p className="text-[15px] text-[#26313d]">
              Ce message n&apos;existe plus ou a été supprimé.
            </p>
            <Link
              href="/enseignant/messages"
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#1B4F8F] px-4 text-sm font-semibold text-white hover:bg-[#153c70]"
            >
              Retour à la messagerie
            </Link>
          </div>
        </div>
      </TeacherAppShell>
    );
  }

  const counters = await getDossiers(acteur);

  return (
    <TeacherAppShell teacher={teacher} shellClassName="conversation-shell mail-shell">
      <MailThreadScreen
        thread={thread!}
        initialCounters={counters}
        selection={{
          dossier: dossier ?? thread!.dossier,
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
