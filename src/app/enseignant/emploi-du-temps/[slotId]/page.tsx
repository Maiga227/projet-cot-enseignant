import { notFound } from "next/navigation";
import { requireTeacher } from "@/lib/teacher-session";
import { getTeacherSlotDetail } from "@/features/emploi-temps-enseignant/server/schedule-service";
import { formatCodeMatiere } from "@/features/support-cours/domain/rules";
import { TeacherAppShell } from "../../teacher-app-shell";
import { validateSlotAction } from "../actions";
import Link from "next/link";

export const dynamic = "force-dynamic";

const DAYS_LONG = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"];
const MONTHS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];

function slotDate(week: number, day: number): Date {
  const SEMESTER_START = new Date("2026-09-28T00:00:00");
  const d = new Date(SEMESTER_START);
  d.setDate(d.getDate() + (week - 1) * 7 + (day - 1));
  return d;
}

export default async function TeacherSlotDetailPage({ params }: { params: Promise<{ slotId: string }> }) {
  const teacher = await requireTeacher();
  const { slotId } = await params;
  const detail = await getTeacherSlotDetail(teacher.id, slotId);
  if (!detail) notFound();
  const { slot, absentIds } = detail;

  const date = slotDate(slot.week, slot.day);
  const dayIdx = date.getDay() === 0 ? 6 : date.getDay() - 1;
  const dayLabel = DAYS_LONG[dayIdx];
  const dateLabel = `${dayLabel} ${date.getDate()} ${MONTHS[date.getMonth()]}`;
  const isPastOrToday = date.getTime() <= new Date().setHours(0, 0, 0, 0);
  const absentCount = absentIds.size;

  return (
    <TeacherAppShell teacher={teacher}>
      <section className="page bg-white">
        <header className="page-head px-4 pb-2 pt-3 md:px-8">
          <Link href="/enseignant/emploi-du-temps" className="text-sm font-medium text-[#1B4F8F]">‹ Emploi du temps</Link>
          <h1 className="mt-1 text-[1.375rem] font-bold leading-tight text-[#16202b] md:text-[1.5rem]">
            {slot.course.title}
          </h1>
          <p className="muted mt-0.5 text-[13px] text-[#5f7083]">
            {formatCodeMatiere(slot.course.code)} · {badgeLabel(slot.kind)} · {isPastOrToday ? "aujourd'hui" : dateLabel}
          </p>
        </header>

        <div className="page-scroll min-h-0 flex-1 overflow-y-auto px-4 py-3 md:px-8">
          <div className="mx-auto w-full max-w-[640px]">
            <dl className="border-y border-[#D6DDE6]">
              <Row label="Date" value={dateLabel} />
              <Row label="Horaire" value={`${slot.start} – ${slot.end}`} />
              <Row label="Salle" value={slot.room} />
              <Row label="Public" value={slot.group} />
              <Row label="Statut" value={slot.validated ? "Validé" : slot.cancelled ? "Annulée" : "Programmée"} />
            </dl>

            {isPastOrToday && (
              <div className="mt-3 rounded-lg bg-[#EEF3FA] px-3 py-2 text-[12px] text-[#5f7083]">
                Le jour même, le signalement d&apos;un changement ou d&apos;une absence n&apos;est plus possible (délai de 24 h).
              </div>
            )}
            {!isPastOrToday && (
              <div className="mt-3 rounded-lg bg-[#EEF3FA] px-3 py-2 text-[12px] text-[#5f7083]">
                L&apos;appel et la validation du cours seront disponibles le jour de la séance.
              </div>
            )}

            <div className="mt-4 flex flex-col gap-2">
              {isPastOrToday && (
                <>
                  <Link
                    href={`/enseignant/emploi-du-temps/${slot.id}/appel`}
                    className="inline-flex min-h-11 items-center justify-center rounded-lg bg-[#1B4F8F] px-4 text-sm font-semibold text-white hover:opacity-90"
                  >
                    Faire l&apos;appel{absentCount > 0 ? ` (${absentCount} absent${absentCount > 1 ? "s" : ""})` : ""}
                  </Link>
                  {!slot.validated && (
                    <form action={validateSlotAction.bind(null, slot.id)}>
                      <button
                        type="submit"
                        className="inline-flex min-h-11 w-full items-center justify-center rounded-lg border border-[#1B4F8F] bg-white px-4 text-sm font-semibold text-[#1B4F8F] hover:bg-[#F5F8FC]"
                      >
                        Valider que le cours a été effectué
                      </button>
                    </form>
                  )}
                  {slot.validated && (
                    <p className="text-center text-[12px] font-semibold text-[#15803D]">Cours validé le {slot.validatedAt ? new Date(slot.validatedAt).toLocaleDateString("fr-FR") : ""}.</p>
                  )}
                </>
              )}
              {!isPastOrToday && (
                <Link
                  href={`/enseignant/emploi-du-temps/${slot.id}/signaler`}
                  className="inline-flex min-h-11 items-center justify-center rounded-lg bg-[#1B4F8F] px-4 text-sm font-semibold text-white hover:opacity-90"
                >
                  Signaler un changement ou une absence
                </Link>
              )}
              <Link
                href={`/enseignant/support-de-cours`}
                className="inline-flex min-h-11 items-center justify-center rounded-lg border border-[#1B4F8F] bg-white px-4 text-sm font-semibold text-[#1B4F8F] hover:bg-[#F5F8FC]"
              >
                Ajouter un support de cours
              </Link>
            </div>
          </div>
        </div>

        <footer className="page-foot border-t border-[var(--border)] bg-[#eef2f7] px-4 py-3 text-center sm:px-6">
          <p className="foot-note justify-center text-xs text-[#6b7b8c]">U-Connect · Espace professionnel enseignant</p>
        </footer>
      </section>
    </TeacherAppShell>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-[#D6DDE6] py-2.5 last:border-b-0">
      <dt className="text-sm text-[#68798b]">{label}</dt>
      <dd className="text-right text-sm font-semibold text-[#16202b]">{value}</dd>
    </div>
  );
}

function badgeLabel(kind: string): string {
  const k = kind.toUpperCase();
  if (k === "CM" || k === "COURS") return "Cours magistral";
  if (k === "TD") return "Chargé de TD";
  if (k === "TP") return "Chargé de TP";
  if (k === "CC") return "Contrôle continu";
  return kind;
}
