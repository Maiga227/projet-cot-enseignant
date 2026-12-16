"use client";

import { useRouter } from "next/navigation";
import { TableScroller } from "@/components/table-scroller";
import { DEMO_EVALUATIONS } from "./demo-data";

export function TeacherNotesTable() {
  const router = useRouter();

  return (
    <>
      <header className="page-head border-b border-[var(--border)] bg-white px-4 py-3 sm:px-6">
        <p className="eyebrow">Espace enseignant</p>
        <h1 className="page-title mt-1 text-xl font-bold">Notes et évaluations</h1>
        <p className="muted mt-1 text-sm">
          Consultation des évaluations et aperçu des feuilles de notes.
        </p>
      </header>

      <div className="page-scroll min-h-0 flex-1 px-4 py-4 sm:px-6">
        <div className="mx-auto w-full max-w-[1200px]">
          <div className="mb-3 grid grid-cols-1 gap-x-6 gap-y-2 border-y border-[var(--border)] py-3 text-sm sm:grid-cols-2">
            <p><span className="text-[#68798b]">Année :</span> <strong>2026/2027</strong></p>
            <p><span className="text-[#68798b]">Semestre :</span> <strong>Semestre 1</strong></p>
          </div>

          <TableScroller
            cols={["18%", "24%", "22%", "18%", "18%"]}
            ariaLabel="Évaluations"
            tableClassName="notes-table teacher-notes"
            className="border-y border-[var(--border)] -mx-4 sm:-mx-6 !w-[calc(100%+2rem)] sm:!w-[calc(100%+3rem)]"
            head={
              <tr>
                <th scope="col">Code</th>
                <th scope="col" className="col-module">Évaluation</th>
                <th scope="col" className="col-module">Matière</th>
                <th scope="col">Session</th>
                <th scope="col">Cohorte</th>
              </tr>
            }
          >
            {DEMO_EVALUATIONS.map((item) => (
              <tr
                key={item.id}
                role="button"
                tabIndex={0}
                onClick={() => router.push(`/enseignant/notes/${item.id}`)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    router.push(`/enseignant/notes/${item.id}`);
                  }
                }}
                className="cursor-pointer hover:bg-[#eef2f7]"
              >
                <td className="text-center text-xs font-semibold">{item.code}</td>
                <td className="col-module font-semibold">{item.evaluation}</td>
                <td className="col-module">{item.course}</td>
                <td className="text-center !whitespace-normal">{item.session}</td>
                <td className="text-center">{item.group}</td>
              </tr>
            ))}
          </TableScroller>
        </div>
      </div>
    </>
  );
}