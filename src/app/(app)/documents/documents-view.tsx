"use client";

import { useEffect, useState } from "react";
import { requestDocumentAction } from "@/app/actions";
import { TableScroller } from "@/components/table-scroller";
import {
  DOCUMENT_TYPES,
  DOCUMENT_TYPE_LABELS,
  type DocumentRow,
} from "@/lib/documents";

// Statuts en lettres colorées, sans fond.
// Couleurs des statuts : lettres colorées, sans fond.
const STATUS_COLOR: Record<DocumentRow["status"], string> = {
  EN_ATTENTE: "#92400E",
  DELIVRE: "#166534",
  REFUSE: "#B91C1C",
};

export function DocumentsView({
  program,
  year,
  semester,
  years,
  semesters,
  initialRows,
}: {
  program: string;
  year: string;
  semester: string;
  years: string[];
  semesters: string[];
  initialRows: DocumentRow[];
}) {
  const [rows, setRows] = useState<DocumentRow[]>(initialRows);
  const [open, setOpen] = useState(false);
  const [visible, setVisible] = useState(false);
  const [type, setType] = useState("ATTESTATION_INSCRIPTION");
  const [period, setPeriod] = useState(semester);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Périodes proposées pour un relevé de notes (année en cours).
  const periods = [
    ...semesters.map((sem) => ({
      value: sem,
      label: `Année ${year} — semestre ${sem.replace(/^S/, "")}`,
    })),
    ...years
      .filter((y) => y !== year)
      .slice(0, 1)
      .map((y) => ({ value: `ANNEE:${y}`, label: `Année entière ${y}` })),
  ];

  useEffect(() => {
    if (open) {
      const t = setTimeout(() => setVisible(true), 10);
      return () => clearTimeout(t);
    }
  }, [open]);

  const openPopup = () => {
    setError(null);
    setOpen(true);
  };

  const closePopup = () => {
    setVisible(false);
    setTimeout(() => {
      setOpen(false);
      setError(null);
    }, 280);
  };

  const pending = rows.filter((r) => r.status === "EN_ATTENTE").length;

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    const fd = new FormData();
    fd.set("type", type);
    fd.set("academicYear", period.startsWith("ANNEE:") ? period.slice(6) : year);
    fd.set("scope", period.startsWith("ANNEE:") ? "ANNEE" : "SEMESTRE");
    fd.set("semesterCode", period.startsWith("ANNEE:") ? "" : period);
    const res = await requestDocumentAction(fd);
    setSubmitting(false);
    if (!res.success || !res.request) {
      setError(res.error ?? "Erreur lors de la demande.");
      return;
    }
    setRows((prev) => [res.request as DocumentRow, ...prev]);
    closePopup();
  };

  return (
    <div className="page bg-white">
      <div className="page-head px-4 pb-2 pt-3">
        <div className="flex items-center justify-between gap-3">
          <h1
            className="whitespace-nowrap font-bold text-[#16202b]"
            style={{ fontSize: 24 }}
          >
            Documents
          </h1>
          <button
            type="button"
            onClick={openPopup}
            className="flex shrink-0 items-center justify-center gap-1.5 rounded-[10px] bg-[#1B4F8F] px-3 text-[14px] font-semibold text-white"
            style={{ height: 40, minWidth: 44 }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            Demander
          </button>
        </div>
        <p className="mt-1 truncate text-[13px] text-[#4B5563]">
          {program} • {year} • Semestre {semester.replace(/^S/, "")}
        </p>
      </div>

      <section className="mt-1 flex min-h-0 flex-1 flex-col overflow-hidden px-4">
        <TableScroller
          cols={["42%", "16%", "18%", "24%"]}
          tableClassName="notes-table docs-table"
          ariaLabel="Demandes de documents"
          className="border-y border-[var(--border)]"
          style={{ flex: "1 1 auto" }}
          minHeight={112}
          head={
            <tr>
              <th scope="col">Document</th>
              <th scope="col">Statut</th>
              <th scope="col">Date</th>
              <th scope="col">Action</th>
            </tr>
          }
        >
          {rows.length === 0 && (
            <tr>
              <td colSpan={4} className="py-6 text-center text-[#5f7083]" style={{ whiteSpace: "normal" }}>
                Aucune demande.
              </td>
            </tr>
          )}
          {rows.map((r) => (
            <tr key={r.id}>
              <td style={{ textAlign: "left", verticalAlign: "middle" }}>
                <span className="doc-name block">{r.name}</span>
                {r.detail ? <span className="doc-detail block">{r.detail}</span> : null}
                <span className={r.motif ? "doc-motif block" : "doc-ref block"}>
                  {r.motif ?? r.referenceLine}
                </span>
              </td>
              <td style={{ verticalAlign: "middle" }}>
                <span className="doc-status" style={{ color: STATUS_COLOR[r.status] }}>
                  {r.statusLabel}
                </span>
              </td>
              <td style={{ verticalAlign: "middle" }}>
                <span className="doc-date block">{r.dateShort}</span>
                <span className="doc-legend block">{r.dateLegend}</span>
              </td>
              <td style={{ verticalAlign: "middle" }}>
                {r.canDownload ? (
                  <a
                    href={`/api/documents/${r.id}/pdf`}
                    aria-label={`Télécharger ${r.name}, ${r.detail}`}
                    className="doc-pdf relative inline-flex items-center justify-center gap-1 rounded-[8px] border-[1.5px] border-[#1B4F8F] bg-white px-1.5 font-semibold text-[#1B4F8F]"
                    style={{ height: 32, minWidth: 44, fontSize: 12.5, margin: "0 auto" }}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                      <polyline points="7 10 12 15 17 10" />
                      <line x1="12" y1="15" x2="12" y2="3" />
                    </svg>
                    PDF
                  </a>
                ) : (
                  <span aria-label="Pas encore disponible" style={{ color: "#6B7280" }}>
                    —
                  </span>
                )}
              </td>
            </tr>
          ))}
        </TableScroller>
      </section>

      <div className="page-foot px-4 pt-2">
        <div className="flex min-h-[44px] items-center border-y border-[var(--border)] bg-[#EAF0F7] px-3 py-2">
          <p className="text-[12px] text-[#26313d]">
            Total : <strong>{rows.length} demande{rows.length > 1 ? "s" : ""}</strong>
            {pending > 0 ? ` • ${pending} en attente` : ""}
          </p>
        </div>
        <p className="mt-1 pb-1 text-[11px] leading-relaxed text-[#5F6B7A]">
          Les documents délivrés restent téléchargeables à tout moment. La date de
          délivrance est celle de l&apos;émission d&apos;origine et ne change jamais. Les
          données officielles restent celles de la scolarité.
        </p>
      </div>

      {open && (
        <>
          <div
            className={`fixed transition-opacity duration-300 ${visible ? "opacity-100" : "opacity-0"}`}
            style={{
              zIndex: "var(--z-popup-backdrop)",
              top: "calc(56px + env(safe-area-inset-top, 0px))",
              bottom: 0,
              left: "50%",
              transform: "translateX(-50%)",
              width: "100%",
              maxWidth: "430px",
              backgroundColor: "rgba(243,246,250,0.72)",
            }}
            onClick={closePopup}
            aria-hidden="true"
          />
          <div
            className="fixed left-0 right-0 mx-auto w-full max-w-[430px] transition-transform duration-[280ms] ease-out"
            style={{
              zIndex: "var(--z-popup)",
              top: "calc(56px + env(safe-area-inset-top, 0px))",
              transform: visible ? "translateY(0)" : "translateY(-100%)",
            }}
          >
            <div className="rounded-b-[20px] bg-white px-[16px] pb-[14px] pt-[8px] shadow-[0_14px_30px_rgba(27,79,143,0.28)]">
              <div className="flex items-center justify-between">
                <h2 className="text-[20px] font-bold text-[#111827]">Nouvelle demande</h2>
                <button
                  type="button"
                  onClick={closePopup}
                  aria-label="Fermer"
                  className="flex h-[44px] w-[44px] items-center justify-center text-[20px] text-[#4B5563]"
                >
                  ×
                </button>
              </div>

              <form onSubmit={onSubmit} className="mt-2 space-y-3">
                <div>
                  <label className="mb-1 block text-[13px] font-semibold text-[#26313d]">
                    Type de document
                  </label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value)}
                    className="h-[48px] w-full rounded-[10px] border-[1.5px] border-[#C5CFDC] bg-white px-3 text-[14px] text-[#111827]"
                  >
                    {DOCUMENT_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {DOCUMENT_TYPE_LABELS[t]}
                      </option>
                    ))}
                  </select>
                </div>

                {type === "RELEVE_NOTES" && (
                  <div>
                    <label className="mb-1 block text-[13px] font-semibold text-[#26313d]">
                      Période
                    </label>
                    <select
                      value={period}
                      onChange={(e) => setPeriod(e.target.value)}
                      className="h-[48px] w-full rounded-[10px] border-[1.5px] border-[#C5CFDC] bg-white px-3 text-[14px] text-[#111827]"
                    >
                      {periods.map((p) => (
                        <option key={p.value} value={p.value}>
                          {p.label}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {error && (
                  <p className="rounded-lg bg-[#FCE8E6] px-3 py-2 text-[13px] text-[#9B221A]">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="h-[48px] w-full rounded-[10px] bg-[#1B4F8F] text-[16px] font-semibold text-white disabled:opacity-65"
                >
                  {submitting ? "Envoi…" : "Demander"}
                </button>
              </form>

              <p className="mt-2 text-[13px] text-[#4B5563]">
                L&apos;attestation d&apos;inscription est générée automatiquement pour un
                étudiant inscrit. Les autres demandes sont traitées par la scolarité.
              </p>

              <div className="mt-3 flex justify-center">
                <span className="h-[4px] w-[40px] rounded-full bg-[#C5CFDC]" />
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
