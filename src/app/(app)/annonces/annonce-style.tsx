import type { ReactNode } from "react";
import type { AnnouncementCategory } from "@/lib/announcements";

/**
 * Palette d'annonce selon le degré de criticité :
 * URGENT = rouge doux (critique), EXAMENS = ambre (important),
 * INFORMATION = bleu doux (normal). Teintes légères, jamais vives.
 */
export type AnnoncePalette = {
  line: string;
  accent: string;
  surface: string;
  border: string;
  chipBg: string;
  chipText: string;
  markBg: string;
};

export const ANNONCE_PALETTE: Record<AnnouncementCategory, AnnoncePalette> = {
  URGENT: {
    line: "#DC2626",
    accent: "#B42318",
    surface: "#FEF6F6",
    border: "#F1D4D4",
    chipBg: "#FDE8E8",
    chipText: "#991B1B",
    markBg: "#FADCDC",
  },
  EXAMENS: {
    line: "#D97706",
    accent: "#B45309",
    surface: "#FFFBF2",
    border: "#F0E2C4",
    chipBg: "#FDF0D5",
    chipText: "#92400E",
    markBg: "#FBE7C0",
  },
  INFORMATION: {
    line: "#4B82C0",
    accent: "#1B4F8F",
    surface: "#F7FAFE",
    border: "#DAE6F3",
    chipBg: "#E8F0FA",
    chipText: "#1B4F8F",
    markBg: "#DCE9F8",
  },
};

export const ANNONCE_CATEGORY_LABEL: Record<AnnouncementCategory, string> = {
  URGENT: "Urgent",
  EXAMENS: "Examens",
  INFORMATION: "Information",
};

/** Pastille de catégorie, teintée selon la criticité. */
export function CategoryPill({ category }: { category: AnnouncementCategory }) {
  const p = ANNONCE_PALETTE[category];
  return (
    <span
      className="inline-flex items-center rounded-full px-2 py-[1px] text-[11px] font-bold leading-[16px]"
      style={{ backgroundColor: p.chipBg, color: p.chipText }}
    >
      {ANNONCE_CATEGORY_LABEL[category]}
    </span>
  );
}

// Mots et repères importants : urgences, obligations, fermetures, dates et heures.
const HL_RE =
  /(urgent(?:e|s|es)?|urgence|obligatoire(?:s)?|impératif|important(?:e|s|es)?|attention|annulé(?:e|s|es)?|reporté(?:e|s|es)?|fermé(?:e|s|es)?|fermeture|interdit(?:e|s)?|date limite|dernier délai|\b\d{1,2}h\d{0,2}\b|\b\d{1,2}\s+(?:janvier|février|fevrier|mars|avril|mai|juin|juillet|août|aout|septembre|octobre|novembre|décembre|decembre)(?:\s+\d{4})?\b|\b\d{1,2}\/\d{1,2}(?:\/\d{2,4})?\b)/gi;

/**
 * Corps de l'annonce : les mots clés et les dates sont mis en couleur
 * (accent de la catégorie) avec un léger surlignage.
 */
export function HighlightedBody({ text, category }: { text: string; category: AnnouncementCategory }) {
  const p = ANNONCE_PALETTE[category];
  const out: ReactNode[] = [];
  let last = 0;
  let key = 0;
  for (const m of text.matchAll(HL_RE)) {
    const i = m.index ?? 0;
    if (i > last) out.push(text.slice(last, i));
    out.push(
      <mark
        key={key++}
        className="rounded-[4px] px-[3px] font-semibold"
        style={{ backgroundColor: p.markBg, color: p.accent }}
      >
        {m[0]}
      </mark>,
    );
    last = i + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return (
    <p className="whitespace-pre-line break-words text-[15px] leading-[23px] text-[#26313d]">{out}</p>
  );
}
