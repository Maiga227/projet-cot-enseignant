import Link from "next/link";
import { requireTeacher } from "@/lib/teacher-session";
import { getTeacherAssignments } from "@/lib/teacher-assignments";

export const dynamic = "force-dynamic";

export default async function TeacherAssignmentsPage() {
  const teacher = await requireTeacher();
  const assignments = await getTeacherAssignments(teacher.id);

  return (
    <main className="min-h-screen bg-[var(--bg-page)] px-4 py-6 text-[#16202b] sm:px-6 sm:py-8">
      <div className="mx-auto max-w-6xl">
        <Link href="/enseignant" className="text-sm font-semibold text-[var(--brand)] hover:underline">← Retour à l’espace enseignant</Link>
        <div className="mt-5">
          <p className="eyebrow">Espace enseignant</p>
          <h1 className="mt-1 text-2xl font-bold sm:text-3xl">Mes enseignements</h1>
          <p className="muted mt-2 text-sm">Seules les affectations actives qui vous sont attribuées sont affichées.</p>
        </div>

        {assignments.length === 0 ? (
          <section className="card mt-6 p-5 text-sm text-[#5f7083]">Aucune affectation active n’est disponible pour votre compte dans cet environnement.</section>
        ) : (
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {assignments.map((item) => (
              <article key={item.id} className="card flex flex-col p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <span className="badge badge-green">{item.modality}</span>
                  <span className="text-xs text-[#718096]">{item.academicYear} · {item.semester}</span>
                </div>
                <h2 className="mt-3 text-lg font-bold">{item.course.title}</h2>
                <p className="mt-1 text-sm text-[#5f7083]">{item.course.code} · {item.responsibility.replaceAll("_", " ")}</p>
                <div className="mt-4 grid grid-cols-2 gap-3 rounded-lg bg-[#faf9f6] p-3 text-sm">
                  <div><p className="text-xs text-[#718096]">Groupe affecté</p><p className="mt-1 font-semibold">{item.groupCode}</p></div>
                  <div><p className="text-xs text-[#718096]">Étudiants inscrits</p><p className="mt-1 font-semibold tabular-nums">{item.studentCount}</p></div>
                </div>
                <Link href={`/enseignant/enseignements/${item.id}`} className="mt-4 inline-flex min-h-11 items-center justify-center rounded-lg border border-[var(--border)] px-4 text-sm font-semibold hover:bg-[#faf9f6]">Consulter le groupe</Link>
              </article>
            ))}
          </div>
        )}
        <p className="mt-6 text-xs leading-5 text-[#7d8b99]">Données fictives de développement. Le périmètre définitif et les identifiants de groupe proviendront de la plateforme centrale.</p>
      </div>
    </main>
  );
}
