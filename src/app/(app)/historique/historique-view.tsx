"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { TableScroller } from "@/components/table-scroller";

type PastYear = { year: string; program: string };

type SemRow = {
  semester: string;
  average: number | null;
  status: "Validé" | "Non validé" | null;
  hasNotes: boolean;
};

type DocRow = {
  id: string;
  title: string;
  deliveredAt: string;
  status: string;
  serialNumber: string | null;
};

const STATUS_COLOR: Record<string, string> = {
  Délivré: "#166534",
  DISPONIBLE: "#166534",
  REFUSEE: "#B91C1C",
  ANNULEE: "#6B7280",
};

function statusLabel(status: string): string {
  if (status === "DISPONIBLE") return "Délivré";
  if (status === "REFUSEE") return "Refusé";
  if (status === "ANNULEE" || status === "ANNULE") return "Annulé";
  return status;
}

export function HistoriqueView({
  pastYears,
  selectedYear,
  program,
  semesters,
  documents,
}: {
  pastYears: PastYear[];
  selectedYear: string;
  program: string;
  semesters: SemRow[];
  documents: DocRow[];
}) {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onDoc = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  const onChangeYear = (y: string) => {
    setMenuOpen(false);
    router.push(`/historique?y=${encodeURIComponent(y)}`);
    if (typeof window !== "undefined") window.scrollTo(0, 0);
  };

  const fmtDate = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", year: "2-digit" });
  };

  return (
    <div className="page bg-white">
      {/* En-tête */}
      <div className="page-head px-4 pb-2 pt-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="page-title">Historique</h1>
          </div>
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-haspopup="listbox"
              aria-expanded={menuOpen}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[var(--border)] bg-white px-3 py-1 text-[0.75rem] font-semibold text-[#26313d]"
              style={{ minHeight: 32 }}
            >
              {selectedYear}
              <svg width="10" height="10" viewBox="0 0 12 12" aria-hidden="true">
                <path d="M3 4.5l3 3 3-3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            {menuOpen && (
              <div
                className="absolute right-0 mt-1 w-[180px] sm:w-[220px] overflow-hidden rounded-lg border border-[var(--border)] bg-white shadow-lg" style={{ zIndex: "var(--z-popover)" }}
                role="listbox"
              >
                <div className="max-h-[60vh] overflow-y-auto py-1">
                  {pastYears.map((py) => {
                    const active = py.year === selectedYear;
                    return (
                      <button
                        key={py.year}
                        type="button"
                        role="option"
                        aria-selected={active}
                        onClick={() => onChangeYear(py.year)}
                        className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-[0.8125rem] ${active ? "bg-[#EEF3FA] font-bold text-[var(--brand)]" : "text-[#26313d]"}`}
                      >
                        <span className="flex flex-col">
                          <span className="text-[0.875rem]">{py.year}</span>
                          <span className="text-[0.75rem] text-[#5F7083]">{py.program}</span>
                        </span>
                        {active && (
                          <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
                            <path d="M3 8.5l3.5 3.5L13 5" fill="none" stroke="#1B4F8F" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
        <p className="muted mt-0.5 whitespace-nowrap text-[0.8125rem]">
          {program} • Années antérieures
        </p>
      </div>

      {/* Section Semestres précédents : hauteur naturelle, limitée à ~40 % */}
      <section
        className="flex min-h-0 flex-col px-4 pt-2"
        style={{ flex: "0 1 auto", maxHeight: "40%" }}
      >
        <h2 className="mb-1.5 shrink-0 text-[1rem] font-semibold text-[#16202b]">Semestres précédents</h2>
        <TableScroller
          cols={["38%", "20%", "20%", "22%"]}
          tableClassName="notes-table"
          ariaLabel="Semestres précédents"
          className="border-y border-[var(--border)]"
          head={
            <tr>
              <th scope="col" className="text-left">Semestre</th>
              <th scope="col">Moyenne</th>
              <th scope="col">Statut</th>
              <th scope="col">Action</th>
            </tr>
          }
        >
              {semesters.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-4 text-center text-[#5f7083]">
                    Aucun semestre.
                  </td>
                </tr>
              )}
              {semesters.map((s) => {
                const href = `/notes?y=${encodeURIComponent(selectedYear)}&s=${encodeURIComponent(s.semester)}`;
                return (
                  <tr key={s.semester}>
                    <td className="col-module text-left font-semibold text-[#16202b]">
                      {s.semester} • {selectedYear}
                    </td>
                    <td className="num">
                      {s.average === null ? "—" : s.average.toFixed(2)}
                    </td>
                    <td>
                      {s.status ? (
                        <span
                          className="font-bold text-[0.75rem]"
                          style={{ color: s.status === "Validé" ? "#166534" : "#B91C1C" }}
                        >
                          {s.status}
                        </span>
                      ) : (
                        <span className="text-[#5f7083]">—</span>
                      )}
                    </td>
                    <td>
                      {s.hasNotes ? (
                        <Link
                          href={href}
                          className="inline-flex items-center justify-center rounded-[8px] border-[1.5px] border-[#1B4F8F] bg-white px-2 py-1 text-[0.78125rem] font-semibold text-[#1B4F8F]"
                          style={{ minHeight: 32, minWidth: 44 }}
                        >
                          Notes
                        </Link>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setToast("Aucune note disponible pour ce semestre.")}
                          className="inline-flex items-center justify-center rounded-[8px] border-[1.5px] border-[#1B4F8F] bg-white px-2 py-1 text-[0.78125rem] font-semibold text-[#1B4F8F]"
                          style={{ minHeight: 32, minWidth: 44 }}
                        >
                          Notes
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
        </TableScroller>
      </section>

      {/* Section Documents : prend la place restante, défile à l'intérieur */}
      <section className="mt-2 flex min-h-0 flex-1 flex-col px-4">
        <h2 className="mb-1.5 shrink-0 text-[1rem] font-semibold text-[#16202b]">Documents &amp; demandes passées</h2>
        <TableScroller
          cols={["34%", "19%", "21%", "26%"]}
          tableClassName="notes-table"
          ariaLabel="Documents et demandes passées"
          className="border-y border-[var(--border)]"
          style={{ flex: "1 1 0" }}
          head={
            <tr>
              <th scope="col" className="text-left">Document</th>
              <th scope="col">Délivré le</th>
              <th scope="col">Statut</th>
              <th scope="col">Action</th>
            </tr>
          }
        >
              {documents.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-4 text-center text-[#5f7083]">
                    Aucun document pour cette année.
                  </td>
                </tr>
              )}
              {documents.map((d) => {
                const delivered = d.status === "DISPONIBLE";
                const label = statusLabel(d.status);
                const color = STATUS_COLOR[d.status] ?? "#5f7083";
                return (
                  <tr key={d.id}>
                    <td className="col-module text-left text-[#16202b]">{d.title}</td>
                    <td className="num">{fmtDate(d.deliveredAt)}</td>
                    <td>
                      <span className="font-bold text-[0.75rem]" style={{ color }}>
                        {label}
                      </span>
                    </td>
                    <td>
                      {delivered ? (
                        <a
                          href={`/api/documents/${d.id}/pdf`}
                          aria-label={`Télécharger ${d.title}`}
                          className="inline-flex items-center justify-center gap-1 rounded-[8px] border-[1.5px] border-[#1B4F8F] bg-white px-2 py-1 text-[0.78125rem] font-semibold text-[#1B4F8F]"
                          style={{ minHeight: 32, minWidth: 44 }}
                        >
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                            <polyline points="7 10 12 15 17 10" />
                            <line x1="12" y1="15" x2="12" y2="3" />
                          </svg>
                          PDF
                        </a>
                      ) : (
                        <span className="text-[#8d9aa8]">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
        </TableScroller>
      </section>

      {/* Barre d'information du bas */}
      <div className="page-foot mt-2 px-4">
        <div className="flex min-h-[48px] items-center gap-2 border-t border-b border-[var(--border)] bg-[#EAF0F7] px-3 py-2">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#4B5563" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="16" x2="12" y2="12" />
            <line x1="12" y1="8" x2="12.01" y2="8" />
          </svg>
          <p className="text-[0.8125rem] font-semibold text-[#26313d]">
            Documents délivrés : téléchargeables à tout moment
          </p>
        </div>
        <p className="mt-1.5 pb-1 text-[0.625rem] leading-relaxed text-[#8d9aa8]">
          La date de délivrance est celle de l&apos;émission d&apos;origine et ne change jamais. Seules les
          années où vous étiez inscrit(e) apparaissent ici. Les données officielles restent celles de la
          scolarité.
        </p>
      </div>

      {toast && (
        <div
          className="fixed left-1/2 -translate-x-1/2 rounded-lg bg-[#16202b] px-4 py-2 text-[0.8125rem] text-white shadow-lg"
          style={{ zIndex: "var(--z-toast)", bottom: "calc(var(--bottom-clear) + 56px)" }}
        >
          {toast}
        </div>
      )}
    </div>
  );
}