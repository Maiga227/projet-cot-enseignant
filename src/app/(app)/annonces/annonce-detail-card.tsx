import Link from "next/link";
import type { AnnouncementView } from "@/lib/announcements";

/**
 * Détail d'une annonce : texte dans un cadre, pièce jointe téléchargeable en
 * bas du cadre, puis action éventuelle. L'en-tête (titre, catégorie, date)
 * reste hors du cadre, au-dessus.
 */
export function AnnonceDetailCard({ a, downloadHref }: { a: AnnouncementView; downloadHref: string }) {
  return (
    <article className="overflow-hidden rounded-[14px] border border-[#D6DDE6] bg-white shadow-[0_1px_3px_rgba(27,79,143,0.06)]">
      <div className="px-4 py-4">
        <p className="whitespace-pre-line break-words text-[15px] leading-[22px] text-[#26313d]">{a.body}</p>
      </div>

      {a.attachment && (
        <div className="flex items-center gap-3 border-t border-[#E5EAF1] bg-[#F7FAFD] px-4 py-3">
          <span
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[9px] bg-[#E6EEF8] text-[#1B4F8F]"
            aria-hidden="true"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M6 3h8l5 5v13H6z" />
              <path d="M14 3v5h5" />
            </svg>
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13px] font-semibold text-[#16202b]">{a.attachment.name}</span>
            <span className="block text-[12px] text-[#5f7083]">
              PDF{a.attachment.sizeKb ? ` · ${a.attachment.sizeKb} Ko` : ""}
            </span>
          </span>
          <a
            href={downloadHref}
            download
            aria-label={`Télécharger ${a.attachment.name}`}
            title="Télécharger"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#1B4F8F] text-white"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 3v12" />
              <path d="M7 11l5 5 5-5" />
              <path d="M5 21h14" />
            </svg>
          </a>
        </div>
      )}

      {a.action && (
        <div className="border-t border-[#E5EAF1] px-4 py-3">
          <Link href={a.action.url} className="inline-flex items-center gap-1 text-[14px] font-semibold text-[#1B4F8F]">
            {a.action.label} <span aria-hidden="true">›</span>
          </Link>
        </div>
      )}
    </article>
  );
}
