import Link from "next/link";
import { notFound } from "next/navigation";
import { requireTeacher } from "@/lib/teacher-session";
import { getTeacherAdapter } from "@/lib/teacher-adapter";
import { TeacherAppShell } from "../../teacher-app-shell";
import { TeacherGroupStudentsTable } from "../teacher-tables";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ assignmentId: string }> };

export default async function TeacherAssignmentGroupPage({ params }: PageProps) {
  const teacher = await requireTeacher();
  const { assignmentId } = await params;
  const adapter = getTeacherAdapter();
  const result = await adapter.getStudentsForAssignment(teacher.id, assignmentId);
  if (!result) notFound();
  const { assignment, students } = result;

  return (
    <TeacherAppShell teacher={teacher}>
      <section className="page">
        <header className="page-head border-b border-[var(--border)] bg-white px-4 py-3 sm:px-6">
          <Link href="/enseignant/enseignements" className="inline-flex min-h-11 items-center text-xs font-semibold text-[var(--brand)] underline underline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--brand)]">← Mes enseignements</Link>
          <p className="eyebrow mt-1">Groupe pédagogique affecté</p>
          <h1 className="page-title mt-1 text-xl font-bold">{assignment.course.title}</h1>
          <p className="muted mt-1 text-sm">{assignment.course.code} · {assignment.groupCode} · {assignment.modality} · {assignment.academicYear} / {assignment.semester}</p>
        </header>
        <TeacherGroupStudentsTable students={students} />
      </section>
    </TeacherAppShell>
  );
}
