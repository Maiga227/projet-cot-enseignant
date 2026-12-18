import { requireTeacher } from "@/lib/teacher-session";
import { getTeacherScheduleSlots } from "@/features/emploi-temps-enseignant/server/schedule-service";
import { TeacherAppShell } from "../teacher-app-shell";
import { EmploiDuTempsEnseignantView } from "./emploi-du-temps-view";

export const dynamic = "force-dynamic";

export default async function TeacherSchedulePage() {
  const teacher = await requireTeacher();
  const slots = await getTeacherScheduleSlots(teacher.id);
  return (
    <TeacherAppShell teacher={teacher}>
      <EmploiDuTempsEnseignantView slots={slots} />
    </TeacherAppShell>
  );
}
