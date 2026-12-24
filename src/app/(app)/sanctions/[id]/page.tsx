import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStudent } from "@/lib/session";
import { getBrand } from "@/lib/brand";
import { adapter } from "@/lib/adapter";
import { formatYearLabel } from "@/lib/format";
import { DisciplineDetailCard } from "../discipline-detail-card";
import { StudentFooter } from "@/components/student-footer";

export const dynamic = "force-dynamic";

export default async function DisciplineDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const student = await requireStudent();
  const brand = await getBrand();
  const years = await adapter.getYears(student.id);
  const academicYear = formatYearLabel(years[0] ?? "2026/2027");
  const { id } = await params;

  const events = await adapter.getDisciplineEvents(student.id);
  const e = events.find((x) => x.id === id);
  if (!e) notFound();

  const d = new Date(e.date);
  const dd = String(d.getUTCDate()).padStart(2, "0");
  const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
  const date = `${dd}/${mm}/${d.getUTCFullYear()}`;

  const downloadHref =
    e.kind === "CONVOCATION"
      ? `/api/convocations/${e.id}/pdf`
      : `/api/sanctions/${e.id}/pdf`;

  return (
    <div className="page bg-white">
      <header className="page-head pl-3 pr-4 pb-2 pt-3 md:px-8">
        <Link href="/sanctions" className="text-[13px] font-semibold text-[#1B4F8F]">
          ‹ Retour à Sanctions &amp; Convocations
        </Link>
        <h1 className="page-title mt-2 text-[1.375rem] font-bold leading-tight text-[#16202b] md:text-[1.5rem]">
          {e.titre}
        </h1>
        <p className="muted mt-0.5 text-[13px] text-[#5f7083]">
          {e.kind === "CONVOCATION" ? "Convocation" : "Sanction"} · {e.statut} · {date} · {brand.schoolName} • {academicYear}
        </p>
      </header>

      <div className="page-scroll min-h-0 flex-1 overflow-y-auto px-3 py-3 md:px-8">
        <DisciplineDetailCard e={e} downloadHref={downloadHref} />
      </div>

      <StudentFooter text={`${brand.appName} · Espace étudiant`} />
    </div>
  );
}
