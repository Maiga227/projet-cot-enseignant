import type { ReactNode } from "react";
import type { AnnouncementCategory } from "@/lib/announcements";

/**
 * Accent discret par degré de criticité : un seul filet de couleur et des
 * mots clés colorés, sans fond coloré ni pastille. Le reste reste neutre.
 */
export type AnnonceAccent = {
  line: string;
  accent: string;
};

export const ANNONCE_ACCENT: Record<AnnouncementCategory, AnnonceAccent> = {
  URGENT: { line: "#C0392B", accent: "#B42318" },
  EXAMENS: { line: "#C27A1A", accent: "#9A5B0B" },
  INFORMATION: { line: "#9AA8B8", accent: "#4B607A" },
};

export const ANNONCE_CATEGORY_LABEL: Record<AnnouncementCategory, string> = {
  URGENT: "Urgent",
  EXAMENS: "Examens",
  INFORMATION: "Information",
};

// Mots et repères importants : urgences, obligations, fermetures, dates et heures.
const HL_RE =
  /(urgent(?:e|s|es)?|urgence|obligatoire(?:s)?|impératif|important(?:e|s|es)?|attention|annulé(?:e|s|es)?|reporté(?:e|s|es)?|fermé(?:e|s|es)?|fermeture|interdit(?:e|s)?|date limite|dernier délai|\b\d{1,2}h\d{0,2}\b|\b\d{1,2}\s+(?:janvier|février|fevrier|mars|avril|mai|juin|juillet|août|aout|septembre|octobre|novembre|décembre|decembre)(?:\s+\d{4})?\b|\b\d{1,2}\/\d{1,2}(?:\/\d{2,4})?\b)/gi;

/**
 * Corps de l'annonce : les mots clés et les dates prennent seulement la
 * couleur d'accent de la catégorie, sans surlignage.
 */
export function HighlightedBody({ text, category }: { text: string; category: AnnouncementCategory }) {
  const p = ANNONCE_ACCENT[category];
  const out: ReactNode[] = [];
  let last = 0;
  let key = 0;
  for (const m of text.matchAll(HL_RE)) {
    const i = m.index ?? 0;
    if (i > last) out.push(text.slice(last, i));
    out.push(
      <span key={key++} className="font-semibold" style={{ color: p.accent }}>
        {m[0]}
      </span>,
    );
    last = i + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return (
    <p className="whitespace-pre-line break-words text-[15px] leading-[23px] text-[#26313d]">{out}</p>
  );
}
