import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStudent } from "@/lib/session";
import { getBrand } from "@/lib/brand";
import { adapter } from "@/lib/adapter";
import { formatYearLabel } from "@/lib/format";
import { getStudentAnnouncements, markAnnouncementRead } from "@/lib/announcements";

export const dynamic = "force-dynamic";

export default async function AnnonceDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const student = await requireStudent();
  const brand = await getBrand();
  const years = await adapter.getYears(student.id);
  const academicYear = formatYearLabel(years[0] ?? "2026/2027");
  const { id } = await params;

  const items = await getStudentAnnouncements(student);
  const a = items.find((x) => x.id === id);
  if (!a) notFound();

  await markAnnouncementRead(student, a.id);

  const CATEGORY_LABEL: Record<string, string> = {
    URGENT: "Urgent",
    EXAMENS: "Examens",
    INFORMATION: "Information",
  };
  const CATEGORY_COLOR: Record<string, string> = {
    URGENT: "#B91C1C",
    EXAMENS: "#92400E",
    INFORMATION: "#4B5563",
  };

  function shortDateTime(iso: string): string {
    const d = new Date(iso);
    const dd = String(d.getUTCDate()).padStart(2, "0");
    const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
    return `${dd}/${mm}/${d.getUTCFullYear()}`;
  }

  return (
    <div className="page bg-white">
      <header className="page-head px-4 pb-2 pt-3 md:px-8">
        <Link href="/annonces" className="text-[13px] font-semibold text-[#1B4F8F]">
          ‹ Retour aux annonces
        </Link>
        <h1 className="page-title mt-2 text-[1.375rem] font-bold leading-tight text-[#16202b] md:text-[1.5rem]">
          {a.title}
        </h1>
        <p className="muted mt-0.5 text-[13px] text-[#5f7083]">
          {CATEGORY_LABEL[a.category]} · {shortDateTime(a.publishedAt)} · {brand.schoolName} • {academicYear}
        </p>
      </header>

      <div className="page-scroll min-h-0 flex-1 overflow-y-auto px-4 py-4 md:px-8">
        <p className="whitespace-pre-line text-[15px] leading-[22px] text-[#26313d]">{a.body}</p>

        {a.attachment && (
          <div className="mt-4 flex items-center gap-3 rounded-[10px] border border-[#D6DDE6] bg-white px-3 py-2">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#1B4F8F" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
              <path d="M6 3h8l5 5v13H6z" />
              <path d="M14 3v5h5" />
            </svg>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-semibold text-[#16202b]">{a.attachment.name}</span>
              <span className="block text-[12px] text-[#5f7083]">PDF{a.attachment.sizeKb ? ` · ${a.attachment.sizeKb} Ko` : ""}</span>
            </span>
            {a.attachment.url ? (
              <a href={a.attachment.url} download className="inline-flex h-[36px] shrink-0 items-center rounded-[8px] bg-[#1B4F8F] px-3 text-[13px] font-semibold text-white">
                Télécharger
              </a>
            ) : (
              <span className="inline-flex h-[36px] shrink-0 items-center rounded-[8px] bg-[#1B4F8F] px-3 text-[13px] font-semibold text-white">PDF</span>
            )}
          </div>
        )}

        {a.action && (
          <Link href={a.action.url} className="mt-4 inline-flex items-center gap-1 text-[14px] font-semibold text-[#1B4F8F]">
            {a.action.label} <span aria-hidden="true">›</span>
          </Link>
        )}
      </div>
    </div>
  );
}