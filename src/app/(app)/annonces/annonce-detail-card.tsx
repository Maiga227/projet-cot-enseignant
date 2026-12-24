import Link from "next/link";
import type { AnnouncementView } from "@/lib/announcements";
import { ANNONCE_PALETTE, HighlightedBody } from "./annonce-style";

/**
 * Détail d'une annonce : cadre arrondi teinté selon la criticité
 * (rouge doux = urgent, ambre = examens, bleu doux = information), liseré
 * coloré à gauche, texte avec mots clés en couleur, pièce jointe
 * téléchargeable en bas du cadre, puis action éventuelle.
 */
export function AnnonceDetailCard({ a, downloadHref }: { a: AnnouncementView; downloadHref: string }) {
  const p = ANNONCE_PALETTE[a.category];
  return (
    <article
      className="relative overflow-hidden rounded-[18px] border shadow-[0_2px_10px_rgba(27,79,143,0.07)]"
      style={{ backgroundColor: p.surface, borderColor: p.border }}
    >
      <span aria-hidden="true" className="absolute inset-y-0 left-0 w-[4px]" style={{ backgroundColor: p.line }} />

      <div className="px-5 py-5">
        <HighlightedBody text={a.body} category={a.category} />
      </div>

      {a.attachment && (
        <div
          className="mx-3 mb-3 flex items-center gap-3 rounded-[12px] border bg-white/80 px-3 py-3"
          style={{ borderColor: p.border }}
        >
          <span
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px]"
            style={{ backgroundColor: p.chipBg, color: p.chipText }}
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
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] text-white shadow-[0_2px_6px_rgba(0,0,0,0.12)]"
            style={{ backgroundColor: p.accent }}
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
        <div className="border-t px-5 py-3" style={{ borderColor: p.border }}>
          <Link href={a.action.url} className="inline-flex items-center gap-1 text-[14px] font-semibold" style={{ color: p.accent }}>
            {a.action.label} <span aria-hidden="true">›</span>
          </Link>
        </div>
      )}
    </article>
  );
}
