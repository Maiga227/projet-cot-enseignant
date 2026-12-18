import Link from "next/link";
import { requireTeacher } from "@/lib/teacher-session";
import { getTeacherSupportCourses } from "@/features/support-cours/server/support-service";
import { TeacherAppShell } from "../teacher-app-shell";

export const dynamic = "force-dynamic";

export default async function TeacherSupportCoursesPage() {
  const teacher = await requireTeacher();
  const courses = await getTeacherSupportCourses(teacher.id);
  const count = courses.length;

  return (
    <TeacherAppShell teacher={teacher} shellClassName="support-shell">
      <section className="page support-page bg-white">
        <header className="page-head px-4 pb-2 pt-2 md:px-8">
          <h1 className="page-title text-[1.375rem] font-bold leading-tight text-[#16202b] md:text-[1.5rem]">
            Support de cours
          </h1>
          <p className="muted mt-0.5 text-[13px] text-[#5f7083]">
            {count} matière{count > 1 ? "s" : ""}
          </p>
        </header>

        <div className="page-scroll min-h-0 flex-1 overflow-y-auto">
          {count === 0 ? (
            <div className="px-6 py-10 text-center">
              <p className="text-sm font-semibold text-[#26313d]">Aucune matière ne vous est affectée.</p>
              <p className="muted mt-1">Les matières apparaissent dès votre affectation.</p>
            </div>
          ) : (
            <ul aria-label="Mes matières" className="border-t border-[#dbe3ed]">
              {courses.map((course) => (
                <li key={course.id} className="border-b-2 border-white">
                  <Link
                    href={`/enseignant/support-de-cours/${course.id}`}
                    className="flex min-h-[52px] items-center justify-between gap-3 bg-[#EEF1F6] px-4 py-2 transition-colors hover:bg-[#e4eaf2] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#1B4B89] md:px-8"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block break-words text-[15px] font-bold leading-tight text-[#16202b] md:text-[16px]">
                        <span className="mr-2 text-[12px] font-medium text-[#1B4B89] md:text-[13px]">{course.displayCode}</span>
                        {course.title}
                      </span>
                    </span>
                    <span className="flex max-w-[48%] shrink-0 items-center gap-2">
                      <span className="flex min-w-0 flex-col items-end gap-1">
                        {course.labels.map((label) => (
                          <span
                            key={label}
                            className="inline-flex min-h-[22px] shrink-0 items-center whitespace-nowrap rounded-full bg-[#dce8f7] px-2.5 py-0.5 text-[11px] font-medium leading-none text-[#1B4B89]"
                          >
                            {label}
                          </span>
                        ))}
                      </span>
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="#1B4B89"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                        className="shrink-0"
                      >
                        <polyline points="9 6 15 12 9 18" />
                      </svg>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        <footer className="page-foot border-t border-[var(--border)] bg-[#EEF1F6] px-4 py-2 text-center sm:px-6">
          <p className="foot-note justify-center text-[11px] text-[#6b7b8c]">
            U-Connect · Espace professionnel enseignant
          </p>
        </footer>
      </section>
    </TeacherAppShell>
  );
}
