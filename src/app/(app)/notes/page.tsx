import { redirect } from "next/navigation";
import { adapter, average } from "@/lib/adapter";
import { requireStudent } from "@/lib/session";
import { SemesterPicker } from "./semester-picker";
import { NotesView } from "./notes-view";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function NotesPage({
  searchParams,
}: {
  searchParams?: Promise<{ s?: string; y?: string }>;
}) {
  const student = await requireStudent();
  const years = await adapter.getYears(student.id);
  const params = (await searchParams) ?? {};
  const requestedYear = params.y;

  // Validation : l'année demandée doit être une année où l'étudiant était inscrit.
  let year: string;
  if (requestedYear && years.includes(requestedYear)) {
    year = requestedYear;
  } else if (requestedYear) {
    redirect("/historique");
  } else {
    year = years[0] ?? "2026/2027";
  }

  const allGrades = await adapter.getGrades(student.id, year);
  const semesters = [...new Set(allGrades.map((g) => g.semester))].sort();
  const requested = params.s;
  const semester =
    requested && semesters.includes(requested)
      ? requested
      : (semesters[0] ?? "S3");
  const grades = allGrades.filter((g) => g.semester === semester);
  const stats = average(grades);
  const courseCodes = [...new Set(grades.map((g) => g.courseCode))];
  const courseStats = await Promise.all(
    courseCodes.map((code) => adapter.getCourseStats(student.id, year, semester, code))
  );
  const statsByCourse = Object.fromEntries(courseStats.map((s) => [s.courseCode, s]));

  const isPastYear = year !== (years[0] ?? year);
  const backHref = isPastYear ? `/historique?y=${encodeURIComponent(year)}` : "/historique";

  return (
    <div className="notes-page -mx-3 -mb-8 -mt-3">
      <div id="notes-toolbar" className="notes-toolbar shrink-0 px-4 pb-2 pt-4">
        {isPastYear ? (
          <Link
            href={backHref}
            className="mb-1 inline-flex items-center text-[0.8125rem] font-semibold text-[#1B4F8F]"
            style={{ minHeight: 44 }}
          >
            ‹ Historique
          </Link>
        ) : null}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="page-title">Notes &amp; Résultats</h1>
            <p className="muted mt-0.5">
              {student.program} • {year} • Semestre {semester.replace("S", "")}
            </p>
          </div>
          <SemesterPicker value={semester} options={semesters} />
        </div>
      </div>

      {grades.length === 0 ? (
        <p className="px-4 py-6 text-[0.875rem] text-[#5f7083]">
          Aucune note publiée pour ce semestre.
        </p>
      ) : (
        <NotesView grades={grades} statsByCourse={statsByCourse} />
      )}

      <div className="notes-foot shrink-0">
        <p className="text-[0.75rem]">
          Moyenne du semestre :{" "}
          <strong className="text-[0.8125rem] text-[#16202b]">
            {stats.average === null ? "—" : stats.average.toFixed(2)}
          </strong>{" "}
          / 20
        </p>
        <p className="text-[0.6875rem] text-[#5f7083]">
          {stats.validated} / {grades.length} matières validées
        </p>
      </div>

      <p className="shrink-0 px-4 pb-4 pt-3 text-[0.625rem] leading-relaxed text-[#8d9aa8]">
        Note finale = 40 % CC + 20 % TP + 40 % examen (session la plus favorable). La note du jury
        peut valider un module par compensation. Ord. = session ordinaire · Rat. = rattrapage. Les
        données officielles restent celles de la scolarité.
      </p>

      <div className="flex-1" aria-hidden="true" />
    </div>
  );
}