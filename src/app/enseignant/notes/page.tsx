import { requireTeacher } from "@/lib/teacher-session";
import { TeacherAppShell } from "../teacher-app-shell";
import { TeacherNotesTable } from "./teacher-notes";

export const dynamic = "force-dynamic";

export default async function TeacherNotesPage() {
  const teacher = await requireTeacher();

  return (
    <TeacherAppShell teacher={teacher}>
      <section className="page">
        <TeacherNotesTable />
      </section>
    </TeacherAppShell>
  );
}