import { adapter } from "@/lib/adapter";
import { requireStudent } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function CoursesPage() {
  const student = await requireStudent();
  const years = await adapter.getYears(student.id);
  const year = years[0] ?? "2025-2026";
  const courses = await adapter.getCourses(student.id, year);

  return (
    <div className="page bg-white">
      <div className="page-head px-4 pb-2 pt-3">
        <h1 className="page-title">Mes cours</h1>
        <p className="muted mt-0.5">
          {year} · semestre 3 · {courses.length} cours
        </p>
      </div>

      <div className="page-scroll px-4 pb-2">
        <div className="space-y-3">
          {courses.map((course) => (
            <section key={course.id} className="rounded-2xl border border-slate-200 bg-white p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-[var(--brand)]">{course.code}</p>
                  <h2 className="mt-0.5 text-base font-semibold text-slate-900">{course.title}</h2>
                  <p className="mt-1 text-xs text-slate-500">
                    {course.teacher} · {course.credits} crédits · {course.semester}
                  </p>
                </div>
                <span className="rounded-full bg-slate-50 px-2 py-1 text-[11px] text-slate-600">
                  {course.resources.length} support(s)
                </span>
              </div>

              <p className="mt-2 text-sm leading-relaxed text-slate-600">{course.description}</p>

              <ul className="mt-3 space-y-2">
                {course.resources.map((r) => (
                  <li
                    key={r.id}
                    className="flex items-center justify-between rounded-xl border border-slate-100 px-3 py-2"
                  >
                    <span className="flex items-center gap-2 text-sm text-slate-800">
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                        {r.kind}
                      </span>
                      {r.title}
                    </span>
                    <span className="text-xs text-slate-400">Phase 2</span>
                  </li>
                ))}
                {course.resources.length === 0 && (
                  <li className="text-xs text-slate-400">Aucun support déposé.</li>
                )}
              </ul>
            </section>
          ))}
        </div>
      </div>

      <p className="page-foot px-4 pb-2 text-xs leading-relaxed text-slate-500">
        Les supports viendront de la plateforme de gestion de l&apos;université en phase 2. Les liens
        sont désactivés dans cette version de démonstration.
      </p>
    </div>
  );
}
