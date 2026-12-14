import { redirect } from "next/navigation";
import { adapter, average } from "@/lib/adapter";
import { requireStudent } from "@/lib/session";
import { db } from "@/lib/db";
import { HistoriqueView } from "./historique-view";

export const dynamic = "force-dynamic";

type SemRow = {
  semester: string;
  average: number | null;
  status: "Validé" | "Non validé" | null;
  hasNotes: boolean;
};

export default async function HistoriquePage({
  searchParams,
}: {
  searchParams?: Promise<{ y?: string }>;
}) {
  const student = await requireStudent();
  const years = await adapter.getYears(student.id);
  const pastYears = years.slice(1); // toutes sauf l'année en cours

  // Aucune année antérieure.
  if (pastYears.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <p className="text-[0.9375rem] text-[#5f7083]">
          Aucune année antérieure. Votre historique apparaîtra après votre première année.
        </p>
      </div>
    );
  }

  const params = (await searchParams) ?? {};
  let selectedYear = params.y && pastYears.includes(params.y) ? params.y : pastYears[0];

  // Semestres de l'année sélectionnée.
  const allGrades = await adapter.getGrades(student.id, selectedYear);
  const semesterSet = [...new Set(allGrades.map((g) => g.semester))].sort().reverse();
  const semesters: SemRow[] = semesterSet.map((sem) => {
    const g = allGrades.filter((x) => x.semester === sem);
    const published = g.filter((x) => x.final !== null);
    const st = published.length > 0 ? average(g) : null;
    const hasNotes = g.some((x) => x.published);
    const avg = st && published.length > 0 ? st.average : null;
    let status: "Validé" | "Non validé" | null = null;
    if (published.length > 0 && avg !== null) {
      status = avg >= 10 ? "Validé" : "Non validé";
    }
    return { semester: sem, average: avg, status, hasNotes };
  });

  // Documents délivrés cette année.
  const requests = await db.documentRequest.findMany({
    where: { studentId: student.id },
    orderBy: { createdAt: "desc" },
  });
  function docLabel(type: string) {
    if (type === "RELEVE_NOTES") return "Relevé de notes";
    if (type === "ATTESTATION_INSCRIPTION") return "Attestation d'inscription";
    if (type === "ATTESTATION_SCOLARITE") return "Attestation de scolarité";
    if (type === "CONVENTION_STAGE") return "Convention de stage";
    return type;
  }
  const docs = requests
    .filter((r) => (r.period ?? "").includes(selectedYear))
    .map((r) => {
      const label = docLabel(r.type);
      const sem = r.period.includes("—") ? r.period.split("—")[1]?.trim() : null;
      const title = sem ? `${label} ${sem}` : label;
      return {
        id: r.id,
        title,
        deliveredAt: (r.deliveredAt ?? r.processedAt ?? r.createdAt).toISOString(),
        status: r.status,
        serialNumber: r.serialNumber,
      };
    });

  const pastYearOptions = pastYears.map((y) => ({ year: y, program: student.program }));

  return (
    <HistoriqueView
      pastYears={pastYearOptions}
      selectedYear={selectedYear}
      program={student.program}
      semesters={semesters}
      documents={docs}
    />
  );
}