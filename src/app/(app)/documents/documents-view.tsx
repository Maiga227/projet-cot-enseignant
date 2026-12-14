"use client";

import { useEffect, useState } from "react";
import { requestDocumentAction } from "@/app/actions";
import { DOC_LABELS, STATUS_LABELS, STATUS_STYLES, formatDateTime } from "@/lib/format";

type DocRequest = {
  id: string;
  reference: string | null;
  type: string;
  period: string;
  status: string;
  serialNumber: string | null;
  createdAt: string;
};

const PERIODS = (year: string) => [
  { value: `${year} — S3`, label: `Année ${year} — semestre 3` },
  { value: `${year} — S2`, label: `Année ${year} — semestre 2` },
];

const TYPES = [
  { value: "ATTESTATION_INSCRIPTION", label: "Attestation d'inscription" },
  { value: "ATTESTATION_SCOLARITE", label: "Attestation de scolarité" },
  { value: "RELEVE_NOTES", label: "Relevé de notes" },
  { value: "CONVENTION_STAGE", label: "Convention de stage" },
];

export function DocumentsView({
  studentId,
  program,
  semester,
  year,
  initialRequests,
}: {
  studentId: string;
  program: string;
  semester: string;
  year: string;
  initialRequests: DocRequest[];
}) {
  const [requests, setRequests] = useState<DocRequest[]>(initialRequests);
  const [open, setOpen] = useState(false);
  const [visible, setVisible] = useState(false);
  const [type, setType] = useState("ATTESTATION_INSCRIPTION");
  const [period, setPeriod] = useState(`${year} — S3`);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const periods = PERIODS(year);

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

  const pending = requests.filter((r) => r.status === "EN_ATTENTE").length;

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    const fd = new FormData();
    fd.set("studentId", studentId);
    fd.set("type", type);
    fd.set("period", period);
    const res = await requestDocumentAction(fd);
    setSubmitting(false);
    if (!res.success || !res.request) {
      setError(res.error ?? "Erreur lors de la demande.");
      return;
    }
    setRequests((prev) => [res.request as DocRequest, ...prev]);
    closePopup();
  };

  return (
    <div className="flex flex-col h-[calc(100svh-56px-env(safe-area-inset-top,0px))] -mx-3 -mb-8 -mt-3 bg-[#F3F6FA]">
      <div className="shrink-0 px-4 pt-4 pb-2">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-[24px] font-bold text-[#111827]">Documents</h1>
            <p className="mt-0.5 text-[13px] text-[#4B5563]">
              {program} • Semestre {semester.replace("S", "S")}
            </p>
          </div>
          <button
            type="button"
            onClick={openPopup}
            className="flex h-[44px] shrink-0 items-center gap-1 rounded-[10px] bg-[#1B4F8F] px-3 text-[14px] font-semibold text-white"
          >
            <span aria-hidden="true">+</span> Demander
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 pb-2">
        <div className="space-y-[10px]">
          {requests.length === 0 && (
            <p className="py-6 text-center text-[14px] text-[#4B5563]">
              Aucune demande.
            </p>
          )}
          {requests.map((r) => {
            const ready = r.status === "DISPONIBLE";
            const ref = r.reference ?? `DOC-${r.id.slice(-3).toUpperCase()}`;
            return (
              <div
                key={r.id}
                className="rounded-[14px] border border-[#D9E0EA] bg-white p-[14px_16px]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12px] font-semibold tracking-wide text-[#4B5563]">
                    {ref}
                  </span>
                  <span
                    className={`inline-flex rounded-full border px-2 py-0.5 text-[12px] font-semibold ${STATUS_STYLES[r.status] ?? "border-[#D9E0EA] bg-[#F3F6FA] text-[#4B5563]"}`}
                  >
                    {STATUS_LABELS[r.status] ?? r.status}
                  </span>
                </div>
                <p className="mt-1 text-[16px] font-semibold text-[#111827]">
                  {DOC_LABELS[r.type] ?? r.type}
                </p>
                <div className="mt-1 flex items-center justify-between gap-2">
                  <span className="text-[13px] text-[#4B5563]">
                    Demandé le {formatDateTime(r.createdAt)}
                    {r.serialNumber ? ` · N° ${r.serialNumber}` : ""}
                  </span>
                  {ready ? (
                    <a
                      href={`/api/documents/${r.id}/pdf`}
                      className="flex h-[44px] shrink-0 items-center gap-1 rounded-[10px] border-[1.5px] border-[#1B4F8F] bg-white px-3 text-[14px] font-semibold text-[#1B4F8F]"
                    >
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                        <polyline points="7 10 12 15 17 10" />
                        <line x1="12" y1="15" x2="12" y2="3" />
                      </svg>
                      Télécharger le PDF
                    </a>
                  ) : (
                    <span className="text-[13px] text-[#4B5563]">
                      Pas encore disponible
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="shrink-0 flex h-[56px] items-center gap-2 border-t border-[#D9E0EA] bg-white px-4">
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#4B5563"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="16" x2="12" y2="12" />
          <line x1="12" y1="8" x2="12.01" y2="8" />
        </svg>
        <p className="text-[13px] text-[#4B5563]">
          <strong>Total :</strong> {requests.length} demandes · {pending} en attente
        </p>
      </div>

      {open && (
        <>
          <div
            className={`fixed z-40 transition-opacity duration-300 ${visible ? "opacity-100" : "opacity-0"}`}
            style={{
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
            className="fixed left-0 right-0 z-50 mx-auto w-full max-w-[430px] transition-transform duration-[280ms] ease-out"
            style={{
              top: "calc(56px + env(safe-area-inset-top, 0px))",
              transform: visible ? "translateY(0)" : "translateY(-100%)",
            }}
          >
            <div className="rounded-b-[20px] bg-white px-[16px] pb-[14px] pt-[8px] shadow-[0_14px_30px_rgba(27,79,143,0.28)]">
              <div className="flex items-center justify-between">
                <h2 className="text-[20px] font-bold text-[#111827]">
                  Nouvelle demande
                </h2>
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
                    {TYPES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>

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
                L'attestation d'inscription est générée automatiquement pour un
                étudiant inscrit. Les autres demandes sont traitées par la
                scolarité.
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
