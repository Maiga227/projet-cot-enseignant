/**
 * Filtres et paramètres d'URL de la messagerie (module partagé serveur/client).
 */

export const FILTRES_MESSAGERIE: { id: string; label: string }[] = [
  { id: "tous", label: "Tous" },
  { id: "non_lus", label: "Non lus" },
  { id: "encadres", label: "Encadrés" },
  { id: "administration", label: "Administration" },
];

export function normaliserFiltreMessagerie(v: string | null | undefined): string {
  return FILTRES_MESSAGERIE.some((f) => f.id === v) ? (v as string) : "tous";
}

export function construireQsMessagerie(filtre: string, query: string): string {
  const p = new URLSearchParams();
  if (filtre !== "tous") p.set("filtre", filtre);
  if (query) p.set("q", query);
  const s = p.toString();
  return s ? `?${s}` : "";
}
