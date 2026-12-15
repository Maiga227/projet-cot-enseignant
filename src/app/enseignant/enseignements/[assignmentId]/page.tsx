import Link from "next/link";
import { notFound } from "next/navigation";
import { requireTeacher } from "@/lib/teacher-session";
import { getTeacherAssignmentStudents } from "@/lib/teacher-assignments";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ assignmentId: string }> };

export default async function TeacherAssignmentGroupPage({ params }: PageProps) {
  const teacher = await requireTeacher();
  const { assignmentId } = await params;
  const result = await getTeacherAssignmentStudents(teacher.id, assignmentId);
  if (!result) notFound();
  const { assignment, students } = result;

  return (
    <main className="min-h-screen bg-[var(--bg-page)] px-4 py-6 text-[#16202b] sm:px-6 sm:py-8">
      <div className="mx-auto max-w-6xl">
        <Link href="/enseignant/enseignements" className="text-sm font-semibold text-[var(--brand)] hover:underline">← Retour à mes enseignements</Link>
        <div className="mt-5">
          <p className="eyebrow">Groupe pédagogique affecté</p>
          <h1 className="mt-1 text-2xl font-bold sm:text-3xl">{assignment.course.title}</h1>
          <p className="muted mt-2 text-sm">{assignment.course.code} · {assignment.groupCode} · {assignment.modality} · {assignment.academicYear} / {assignment.semester}</p>
        </div>
        <section className="card mt-6 overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] p-4 sm:p-5">
            <h2 className="font-bold">Liste des étudiants</h2>
            <span className="text-sm text-[#5f7083]">{students.length} inscrit(s)</span>
          </div>
          {students.length === 0 ? (
            <p className="p-5 text-sm text-[#5f7083]">Aucun étudiant inscrit dans ce groupe de démonstration.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-left text-sm">
                <thead className="bg-[#edf2f7] text-xs uppercase tracking-wide text-[#536579]"><tr><th className="px-4 py-3">Matricule</th><th className="px-4 py-3">Nom et prénom</th><th className="px-4 py-3">Formation</th><th className="px-4 py-3">Niveau</th></tr></thead>
                <tbody>{students.map((student) => <tr key={student.id} className="border-t border-[var(--border)] odd:bg-white even:bg-[#faf9f6]"><td className="px-4 py-3 font-medium tabular-nums">{student.studentNumber}</td><td className="px-4 py-3">{student.lastName} {student.firstName}</td><td className="px-4 py-3">{student.program}</td><td className="px-4 py-3">{student.level}</td></tr>)}</tbody>
              </table>
            </div>
          )}
        </section>
        <p className="mt-5 text-xs leading-5 text-[#7d8b99]">L’accès à cette liste est recalculé côté serveur à partir de votre session, de l’affectation et de la permission STUDENT_LIST_READ. Un identifiant d’affectation appartenant à un autre enseignant ne donne aucun accès.</p>
      </div>
    </main>
  );
}
