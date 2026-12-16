import { requireTeacher } from "@/lib/teacher-session";
import { TeacherAppShell } from "../teacher-app-shell";
import { TableScroller } from "@/components/table-scroller";

export const dynamic = "force-dynamic";

/**
 * Jeu de présentation ENS-06.1.
 * Ces lignes sont volontairement fictives : elles servent uniquement à valider
 * la structure visuelle et ne proviennent ni de Prisma ni de la plateforme M07.
 * Aucune action d'écriture n'est exposée dans cette première étape.
 */
const DEMO_EVALUATIONS = [
  {
    id: "demo-eval-01",
    code: "MAT3011",
    course: "Analyse numérique",
    evaluation: "Contrôle continu — exemple",
    modality: "TD",
    group: "MPI-2",
    period: "Semestre 1 · 2026/2027",
    students: 8,
  },
  {
    id: "demo-eval-02",
    code: "MAT3012",
    course: "Algèbre linéaire",
    evaluation: "Travail pratique — exemple",
    modality: "CM",
    group: "MPI-2",
    period: "Semestre 1 · 2026/2027",
    students: 8,
  },
  {
    id: "demo-eval-03",
    code: "PHY3011",
    course: "Mécanique générale",
    evaluation: "Évaluation de démonstration",
    modality: "TD",
    group: "MPI-2B",
    period: "Semestre 1 · 2026/2027",
    students: 1,
  },
] as const;

const DEMO_STUDENTS = [
  { number: "ETU-DEMO-001", name: "Étudiant de démonstration 01" },
  { number: "ETU-DEMO-002", name: "Étudiant de démonstration 02" },
  { number: "ETU-DEMO-003", name: "Étudiant de démonstration 03" },
  { number: "ETU-DEMO-004", name: "Étudiant de démonstration 04" },
];

export default async function TeacherNotesPage() {
  const teacher = await requireTeacher();

  return (
    <TeacherAppShell teacher={teacher}>
      <section className="page">
        <header className="page-head border-b border-[var(--border)] bg-white px-4 py-3 sm:px-6">
          <p className="eyebrow">Espace enseignant</p>
          <h1 className="page-title mt-1 text-xl font-bold">Notes et évaluations</h1>
          <p className="muted mt-1 text-sm">
            Consultation des évaluations et aperçu des feuilles de notes.
          </p>
        </header>

        <div className="page-scroll min-h-0 flex-1 px-4 py-4 sm:px-6">
          <div className="mx-auto w-full max-w-[1200px]">
            <div
              role="note"
              className="mb-5 border border-[#D6A84B] bg-[#FFF8E8] px-3 py-3 text-sm text-[#684B12]"
            >
              <p className="font-bold">Données fictives de démonstration — non officielles</p>
              <p className="mt-1 leading-relaxed">
                Cet aperçu sert à valider l’interface ENS-06.1. Il n’est connecté ni aux
                données institutionnelles ni à la plateforme centrale. Aucune note n’est
                enregistrée ou transmise.
              </p>
            </div>

            <section aria-labelledby="evaluations-title">
              <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
                <div>
                  <h2 id="evaluations-title" className="text-base font-bold text-[#1c3552]">
                    Évaluations
                  </h2>
                  <p className="muted mt-1 text-sm">
                    Exemples fictifs associés à des enseignements de démonstration.
                  </p>
                </div>
                <span className="text-xs font-semibold text-[#5f7083]">
                  {DEMO_EVALUATIONS.length} exemples
                </span>
              </div>

              <TableScroller
                cols={["16%", "27%", "20%", "13%", "24%"]}
                ariaLabel="Évaluations fictives de démonstration"
                tableClassName="notes-table"
                className="border-y border-[var(--border)]"
                head={
                  <tr>
                    <th scope="col">Code</th>
                    <th scope="col" className="col-module">Évaluation</th>
                    <th scope="col" className="col-module">Matière</th>
                    <th scope="col">Modalité</th>
                    <th scope="col">Groupe</th>
                  </tr>
                }
              >
                {DEMO_EVALUATIONS.map((item) => (
                  <tr key={item.id}>
                    <td className="text-center text-xs font-semibold">{item.code}</td>
                    <td className="col-module">
                      <span className="block font-semibold">{item.evaluation}</span>
                      <span className="mt-1 block text-xs text-[#6b7b8c]">{item.period}</span>
                    </td>
                    <td className="col-module">{item.course}</td>
                    <td className="text-center">{item.modality}</td>
                    <td className="text-center">{item.group}</td>
                  </tr>
                ))}
              </TableScroller>
            </section>

            <section aria-labelledby="sheet-title" className="mt-7">
              <div className="mb-3">
                <h2 id="sheet-title" className="text-base font-bold text-[#1c3552]">
                  Aperçu d’une feuille de notes
                </h2>
                <p className="muted mt-1 text-sm">
                  Liste anonymisée fictive — aucune valeur de note n’est préremplie.
                </p>
              </div>

              <div className="mb-3 grid grid-cols-1 gap-x-6 gap-y-2 border-y border-[var(--border)] py-3 text-sm sm:grid-cols-2">
                <p><span className="text-[#68798b]">Évaluation :</span> <strong>Contrôle continu — exemple</strong></p>
                <p><span className="text-[#68798b]">Matière :</span> <strong>MAT3011 · Analyse numérique</strong></p>
                <p><span className="text-[#68798b]">Groupe :</span> <strong>MPI-2</strong></p>
                <p><span className="text-[#68798b]">Effectif d’exemple :</span> <strong>{DEMO_STUDENTS.length}</strong></p>
              </div>

              <TableScroller
                cols={["24%", "51%", "25%"]}
                ariaLabel="Feuille de notes fictive en lecture seule"
                tableClassName="notes-table"
                className="border-y border-[var(--border)]"
                head={
                  <tr>
                    <th scope="col">Matricule fictif</th>
                    <th scope="col" className="col-module">Étudiant</th>
                    <th scope="col">Valeur</th>
                  </tr>
                }
              >
                {DEMO_STUDENTS.map((student) => (
                  <tr key={student.number}>
                    <td className="text-center text-xs">{student.number}</td>
                    <td className="col-module">{student.name}</td>
                    <td className="text-center text-[#68798b]">—</td>
                  </tr>
                ))}
              </TableScroller>
              <p className="mt-2 text-xs leading-relaxed text-[#6b7b8c]">
                La valeur « — » signifie qu’aucune note n’est fournie dans cet aperçu.
                Elle ne représente ni zéro, ni une absence, ni un statut de note.
              </p>
            </section>

            <div className="mt-6 border-t border-[var(--border)] pt-3 text-xs leading-relaxed text-[#6b7b8c]">
              Consultation de démonstration uniquement. Les droits, évaluations, effectifs,
              barèmes et statuts officiels devront provenir de la plateforme centrale M07.
            </div>
          </div>
        </div>

        <footer className="page-foot border-t border-[var(--border)] bg-[#eef2f7] px-4 py-3 text-center sm:px-6">
          <p className="foot-note justify-center text-xs text-[#6b7b8c]">
            ENS-06.1 · Aperçu fictif en lecture seule · Aucune écriture
          </p>
        </footer>
      </section>
    </TeacherAppShell>
  );
}
