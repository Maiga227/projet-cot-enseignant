import { notFound } from "next/navigation";
import { requireTeacher } from "@/lib/teacher-session";
import { getTeacherSlotDetail } from "@/features/emploi-temps-enseignant/server/schedule-service";
import { formatCodeMatiere } from "@/features/support-cours/domain/rules";
import { TeacherAppShell } from "../../../teacher-app-shell";
import { signalChangeAction } from "../../actions";

export const dynamic = "force-dynamic";

const DAYS_LONG = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"];
const MONTHS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];

function slotDate(week: number, day: number): Date {
  const SEMESTER_START = new Date("2026-09-28T00:00:00");
  const d = new Date(SEMESTER_START);
  d.setDate(d.getDate() + (week - 1) * 7 + (day - 1));
  return d;
}

export default async function TeacherSignalerPage({ params }: { params: Promise<{ slotId: string }> }) {
  const teacher = await requireTeacher();
  const { slotId } = await params;
  const detail = await getTeacherSlotDetail(teacher.id, slotId);
  if (!detail) notFound();
  const { slot } = detail;
  const date = slotDate(slot.week, slot.day);
  const dateLabel = `${DAYS_LONG[date.getDay() === 0 ? 6 : date.getDay() - 1]} ${date.getDate()} ${MONTHS[date.getMonth()]}`;
  const seanceLabel = `${slot.course.title} · ${dateLabel.slice(0, 3).toLowerCase()}. ${date.getDate()} ${MONTHS[date.getMonth()].slice(0, 4)}. · ${slot.start}–${slot.end}`;

  return (
    <TeacherAppShell teacher={teacher}>
      <section className="page bg-white">
        <header className="page-head px-4 pb-2 pt-3 md:px-8">
          <a href={`/enseignant/emploi-du-temps/${slotId}`} className="text-sm font-medium text-[#1B4F8F]">‹ Emploi du temps</a>
          <h1 className="mt-1 text-[1.375rem] font-bold leading-tight text-[#16202b] md:text-[1.5rem]">Signaler un changement</h1>
          <p className="muted mt-0.5 text-[13px] text-[#5f7083]">
            Envoyé à l&apos;administration, qui valide et informe les étudiants.
          </p>
        </header>

        <div className="page-scroll min-h-0 flex-1 overflow-y-auto px-4 py-3 md:px-8">
          <div className="mx-auto w-full max-w-[640px]">
            <form action={signalChangeAction} className="flex flex-col gap-4">
              <input type="hidden" name="slotId" value={slot.id} />
              <div>
                <label className="mb-1 block text-sm font-semibold text-[#1c3552]">Séance</label>
                <input
                  type="text"
                  name="seance"
                  readOnly
                  value={seanceLabel}
                  className="w-full rounded-lg border border-[#D6DDE6] bg-[#F3F6FA] px-3 py-2 text-sm text-[#16202b]"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-semibold text-[#1c3552]">Type de changement</label>
                <select
                  name="type"
                  defaultValue="Report à une autre date"
                  className="w-full rounded-lg border border-[#D6DDE6] bg-white px-3 py-2 text-sm text-[#16202b]"
                >
                  <option>Report à une autre date</option>
                  <option>Annulation</option>
                  <option>Changement de salle</option>
                  <option>Changement d&apos;horaire</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-sm font-semibold text-[#1c3552]">Motif</label>
                <textarea
                  name="motif"
                  rows={3}
                  defaultValue="Conférence scientifique à Niamey."
                  className="w-full rounded-lg border border-[#D6DDE6] bg-white px-3 py-2 text-sm text-[#16202b]"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="submit"
                  className="inline-flex min-h-11 items-center justify-center rounded-lg bg-[#1B4F8F] px-4 text-sm font-semibold text-white hover:opacity-90"
                >
                  Envoyer la demande
                </button>
                <a
                  href={`/enseignant/emploi-du-temps/${slotId}`}
                  className="inline-flex min-h-11 items-center justify-center rounded-lg border border-[#1B4F8F] bg-white px-4 text-sm font-semibold text-[#1B4F8F] hover:bg-[#F5F8FC]"
                >
                  Annuler
                </a>
              </div>
            </form>
          </div>
        </div>

        <footer className="page-foot border-t border-[var(--border)] bg-[#eef2f7] px-4 py-3 text-center sm:px-6">
          <p className="foot-note justify-center text-xs text-[#6b7b8c]">U-Connect · Espace professionnel enseignant</p>
        </footer>
      </section>
    </TeacherAppShell>
  );
}
