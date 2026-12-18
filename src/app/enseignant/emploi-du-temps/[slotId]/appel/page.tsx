import { notFound } from "next/navigation";
import { requireTeacher } from "@/lib/teacher-session";
import { getTeacherSlotDetail } from "@/features/emploi-temps-enseignant/server/schedule-service";
import { formatCodeMatiere } from "@/features/support-cours/domain/rules";
import { TeacherAppShell } from "../../../teacher-app-shell";
import { AppelView } from "./appel-view";

export const dynamic = "force-dynamic";

const DAYS_LONG = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"];
const MONTHS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];

function slotDate(week: number, day: number): Date {
  const SEMESTER_START = new Date("2026-09-28T00:00:00");
  const d = new Date(SEMESTER_START);
  d.setDate(d.getDate() + (week - 1) * 7 + (day - 1));
  return d;
}

export default async function TeacherAppelPage({ params }: { params: Promise<{ slotId: string }> }) {
  const teacher = await requireTeacher();
  const { slotId } = await params;
  const detail = await getTeacherSlotDetail(teacher.id, slotId);
  if (!detail) notFound();
  const { slot, students, absentIds } = detail;
  const date = slotDate(slot.week, slot.day);
  const dateLabel = `${DAYS_LONG[date.getDay() === 0 ? 6 : date.getDay() - 1]} ${date.getDate()} ${MONTHS[date.getMonth()]}`;

  return (
    <TeacherAppShell teacher={teacher}>
      <AppelView
        slotId={slot.id}
        courseTitle={slot.course.title}
        courseCode={formatCodeMatiere(slot.course.code)}
        kind={slot.kind}
        dateLabel={dateLabel}
        start={slot.start}
        end={slot.end}
        students={students.map((s) => ({
          id: s.id,
          matricule: s.studentNumber,
          nom: s.lastName,
          prenom: s.firstName,
          absent: absentIds.has(s.id),
        }))}
      />
    </TeacherAppShell>
  );
}
