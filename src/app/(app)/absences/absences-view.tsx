"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { justifyAbsenceAction } from "@/app/actions";
import type { AbsenceView, ConvocationView } from "@/lib/adapter";
import { ABSENCES_RULES, absenceLevel } from "@/lib/absences-rules";
import { NotesScroll } from "@/app/(app)/notes/notes-scroll";

type Filter = "ALL" | "NON_JUSTIFIEE" | "EN_ATTENTE" | "JUSTIFIEE";

const FILTER_LABELS: Record<Filter, string> = {
  ALL: "Toutes",
  NON_JUSTIFIEE: "Non justifiées",
  EN_ATTENTE: "En attente",
  JUSTIFIEE: "Justifiées",
};

const STATUS_LABEL: Record<AbsenceView["status"], string> = {
  NON_JUSTIFIEE: "Non justifiée",
  EN_ATTENTE: "En attente",
  JUSTIFIEE: "Justifiée",
};

const STATUS_COLOR: Record<AbsenceView["status"], string> = {
  NON_JUSTIFIEE: "#B91C1C",
  EN_ATTENTE: "#92400E",
  JUSTIFIEE: "#166534",
};

const MOTIFS = [
  "Maladie",
  "Rendez-vous médical",
  "Raisons familiales",
  "Convocation administrative",
  "Autre",
];

function shortDate(iso: string): string {
  const d = new Date(iso);
  const dd = String(d.getUTCDate()).padStart(2, "0");
  const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
  return `${dd}/${mm}`;
}

function formatHours(mins: number): string {
  if (mins % 60 === 0) return `${mins / 60}h`;
  return `${Math.floor(mins / 60)}h${String(mins % 60).padStart(2, "0")}`;
}

function durationMinutes(start: string, end: string): number {
  const [sh, sm] = start.split(":").map(Number);
  const [eh, em] = end.split(":").map(Number);
  return Math.max(0, eh * 60 + em - (sh * 60 + sm));
}

type Toast = { message: string; id: number };

export function AbsencesView({
  studentId,
  program,
  year,
  semester,
  absences: initialAbsences,
  convocation,
}: {
  studentId: string;
  program: string;
  year: string;
  semester: string;
  absences: AbsenceView[];
  convocation: ConvocationView | null;
}) {
  const [absences, setAbsences] = useState<AbsenceView[]>(initialAbsences);
  const [filter, setFilter] = useState<Filter>("ALL");
  const [menuOpen, setMenuOpen] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState(0);
  const [showTopFade, setShowTopFade] = useState(false);
  const [showBottomFade, setShowBottomFade] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  // Justify modal
  const [justifyTarget, setJustifyTarget] = useState<AbsenceView | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [motif, setMotif] = useState(MOTIFS[0]);
  const [comment, setComment] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  // Toast
  const [toast, setToast] = useState<Toast | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!toast) return;
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 6000);
    return () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, [toast]);

  useEffect(() => {
    if (!justifyTarget) return;
    const t = setTimeout(() => setModalVisible(true), 10);
    return () => clearTimeout(t);
  }, [justifyTarget]);

  const closeMenu = () => setMenuOpen(false);

  // Close filter menu on outside click / Escape.
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  // Center active option when menu opens.
  useEffect(() => {
    if (!menuOpen) return;
    const list = listRef.current;
    if (!list) return;
    const idx = (["ALL", "NON_JUSTIFIEE", "EN_ATTENTE", "JUSTIFIEE"] as Filter[]).indexOf(filter);
    const option = list.children[idx] as HTMLElement | undefined;
    if (option) {
      const top = option.offsetTop - (list.clientHeight - option.clientHeight) / 2;
      list.scrollTop = Math.max(0, top);
    }
    setFocusedIndex(idx >= 0 ? idx : 0);
  }, [menuOpen, filter]);

  useEffect(() => {
    if (!menuOpen) return;
    const list = listRef.current;
    if (!list) return;
    const update = () => {
      setShowTopFade(list.scrollTop > 2);
      setShowBottomFade(list.scrollTop + list.clientHeight < list.scrollHeight - 2);
    };
    update();
    list.addEventListener("scroll", update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(list);
    return () => {
      list.removeEventListener("scroll", update);
      ro.disconnect();
    };
  }, [menuOpen]);

  const filterOptions: Filter[] = ["ALL", "NON_JUSTIFIEE", "EN_ATTENTE", "JUSTIFIEE"];

  const onMenuKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setFocusedIndex((i) => Math.min(filterOptions.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setFocusedIndex((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      setFilter(filterOptions[focusedIndex]);
      setMenuOpen(false);
    } else if (e.key === "Escape") {
      setMenuOpen(false);
    }
  };

  const filtered = useMemo(() => {
    if (filter === "ALL") return absences;
    return absences.filter((a) => a.status === filter);
  }, [absences, filter]);

  const nonJustifiedCount = absences.filter((a) => a.status === "NON_JUSTIFIEE").length;
  const pendingCount = absences.filter((a) => a.status === "EN_ATTENTE").length;
  const totalSessions = absences.length;
  const totalMinutes = absences.reduce((acc, a) => acc + durationMinutes(a.start, a.end), 0);

  const level = absenceLevel(nonJustifiedCount);
  const { yellow, orange, red } = ABSENCES_RULES.levels;
  const moduleThreshold = ABSENCES_RULES.moduleThreshold;

  const levelStyle: Record<typeof level, { bg: string; text: string }> = {
    green: { bg: "#E8F5EC", text: "#14532D" },
    yellow: { bg: "#FEF6DC", text: "#7A4A00" },
    orange: { bg: "#FDEBDD", text: "#9A3412" },
    red: { bg: "#FDE8E8", text: "#991B1B" },
  };

  const alertMessage = (() => {
    const n = nonJustifiedCount;
    if (level === "green") {
      if (n === 0) return "✓ Assiduité correcte : aucune absence non justifiée.";
      return `✓ Assiduité correcte : ${n} absence${n > 1 ? "s" : ""} non justifiée${n > 1 ? "s" : ""}.`;
    }
    if (level === "yellow") {
      return `⚠ Attention : ${n} absences non justifiées sur ${red}. Au-delà, vous serez convoqué(e) au conseil de discipline.`;
    }
    if (level === "orange") {
      return `⚠ Alerte : ${n} absences non justifiées. Plus que ${red - n} avant la convocation au conseil de discipline.`;
    }
    return `⛔ Seuil atteint : ${n} absences non justifiées. Vous êtes convoqué(e) au conseil de discipline.`;
  })();

  const pendingMention =
    pendingCount > 0 && !ABSENCES_RULES.pendingCounts
      ? ` (+${pendingCount} en attente de validation)`
      : "";

  const openJustify = (a: AbsenceView) => {
    setMotif(MOTIFS[0]);
    setComment("");
    setFile(null);
    setModalError(null);
    setJustifyTarget(a);
  };

  const closeJustify = () => {
    setModalVisible(false);
    setTimeout(() => {
      setJustifyTarget(null);
      setModalError(null);
    }, 280);
  };

  const onSubmitJustify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!justifyTarget) return;
    setSubmitting(true);
    setModalError(null);
    const fd = new FormData();
    fd.set("studentId", studentId);
    fd.set("absenceId", justifyTarget.id);
    fd.set("motif", motif);
    fd.set("comment", comment);
    const res = await justifyAbsenceAction(fd);
    setSubmitting(false);
    if (!res.success) {
      setModalError(res.error ?? "Erreur lors de l'envoi.");
      return;
    }
    setAbsences((prev) =>
      prev.map((a) =>
        a.id === justifyTarget.id ? { ...a, status: "EN_ATTENTE" as const } : a
      )
    );
    closeJustify();
    setToast({ message: "Justificatif envoyé.", id: Date.now() });
  };

  const IconForLevel = () => {
    if (level === "green")
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M5 13l4 4L19 7" stroke={levelStyle.green.text} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    if (level === "yellow" || level === "orange")
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M12 9v4M12 17h.01" stroke={levelStyle[level].text} strokeWidth="2.5" strokeLinecap="round" />
          <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" stroke={levelStyle[level].text} strokeWidth="1.7" />
        </svg>
      );
    return (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="9" stroke={levelStyle.red.text} strokeWidth="1.7" />
        <path d="M12 8v5M12 16h.01" stroke={levelStyle.red.text} strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    );
  };

  return (
    <div className="notes-page -mx-3 -mb-8 -mt-3">
      {/* En-tête */}
      <div className="notes-toolbar shrink-0 px-4 pb-2 pt-4">
        <div className="edt-head">
          <div className="edt-head-row">
            <h1 className="page-title whitespace-nowrap">Absences</h1>
            <div className="relative shrink-0">
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                aria-haspopup="listbox"
                aria-expanded={menuOpen}
                aria-label="Filtrer les absences"
                className="flex min-h-[44px] items-center justify-center"
              >
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-white px-3 py-1 text-[0.75rem] font-semibold text-[#26313d]">
                  {FILTER_LABELS[filter]}
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#26313d"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                    style={{
                      transition: "transform 120ms ease",
                      transform: menuOpen ? "rotate(180deg)" : "rotate(0deg)",
                      flexShrink: 0,
                    }}
                  >
                    <polyline points="6 9 12 15 18 9" />
                  </svg>
                </span>
              </button>

              {menuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setMenuOpen(false)}
                    aria-hidden="true"
                  />
                  <div
                    className="edt-week-menu absolute z-50 overflow-hidden rounded-[12px] border border-[#D6DDE6] bg-white shadow-[0_10px_24px_rgba(27,79,143,0.18)]"
                    style={{
                      top: "calc(100% + 6px)",
                      right: 0,
                      minWidth: "180px",
                      maxWidth: "220px",
                      width: "max-content",
                    }}
                  >
                    <ul
                      ref={listRef}
                      role="listbox"
                      aria-label="Filtrer les absences"
                      tabIndex={0}
                      onKeyDown={onMenuKeyDown}
                      className="edt-week-menu-list w-full overflow-y-auto"
                      style={{
                        maxHeight: "min(288px, 50svh)",
                        scrollbarWidth: "none",
                      }}
                    >
                      {filterOptions.map((opt, idx) => {
                        const selected = opt === filter;
                        const focused = idx === focusedIndex;
                        return (
                          <li
                            key={opt}
                            role="option"
                            aria-selected={selected}
                            onClick={() => {
                              setFilter(opt);
                              setMenuOpen(false);
                            }}
                            onMouseEnter={() => setFocusedIndex(idx)}
                            className="edt-week-option grid cursor-pointer grid-cols-[20px_1fr] items-center border-b border-[#EDF1F6] last:border-b-0"
                            style={{
                              height: "44px",
                              padding: "0 14px",
                              backgroundColor: selected
                                ? "#EEF3FA"
                                : focused
                                ? "#F5F8FC"
                                : "#fff",
                            }}
                          >
                            <span className="text-[14px] font-bold text-[#1B4F8F]">
                              {selected ? "✓" : ""}
                            </span>
                            <span
                              style={{
                                fontSize: "14px",
                                fontWeight: selected ? 700 : 400,
                                color: "#26313d",
                              }}
                            >
                              {FILTER_LABELS[opt]}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                    {showTopFade && (
                      <div className="edt-menu-fade edt-menu-fade-top" aria-hidden="true" />
                    )}
                    {showBottomFade && (
                      <div className="edt-menu-fade edt-menu-fade-bottom" aria-hidden="true" />
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
          <p className="muted edt-sub mt-0.5">
            {program} • {year} • Semestre {semester.replace("S", "")}
          </p>
        </div>
      </div>

      {/* Tableau */}
      {absences.length === 0 ? (
        <div ref={scrollRef} className="notes-scroll">
          <p className="py-10 text-center text-[14px] text-[#4B5563]">
            Aucune absence enregistrée ce semestre.
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div ref={scrollRef} className="notes-scroll">
          <p className="py-10 text-center text-[14px] text-[#4B5563]">
            Aucune absence pour ce filtre.
          </p>
        </div>
      ) : (
        <div ref={scrollRef} className="notes-scroll">
          <table className="notes-table abs-sched" style={{ fontSize: "clamp(0.6875rem, 3vw, 0.8125rem)" }}>
            <colgroup>
              <col style={{ width: "34%" }} />
              <col style={{ width: "11%" }} />
              <col style={{ width: "20%" }} />
              <col style={{ width: "10%" }} />
              <col style={{ width: "25%" }} />
            </colgroup>
            <thead>
              <tr>
                <th className="col-module" scope="col" style={{ textAlign: "left" }}>
                  Date &amp; Matière
                </th>
                <th scope="col">Type</th>
                <th scope="col">Statut</th>
                <th scope="col" aria-label="Nombre d'absences cumulées dans la matière">
                  Cumul
                </th>
                <th scope="col">Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((a) => {
                const statusColor = STATUS_COLOR[a.status];
                const cumulRed = a.cumul >= moduleThreshold;
                return (
                  <tr key={a.id}>
                    <td className="col-module" style={{ textAlign: "left", verticalAlign: "middle" }}>
                      <span className="block font-bold text-[#16202b] tabular-nums">
                        {shortDate(a.date)}
                      </span>
                      <span className="course-title mt-1 block leading-snug text-[#26313d]">
                        {a.courseTitle}
                      </span>
                    </td>
                    <td style={{ textAlign: "center", verticalAlign: "middle" }}>
                      {a.kind}
                    </td>
                    <td style={{ textAlign: "center", verticalAlign: "middle" }}>
                      <span
                        style={{
                          fontWeight: 700,
                          fontSize: "0.75rem",
                          color: statusColor,
                          whiteSpace: "normal",
                          display: "inline-block",
                          lineHeight: 1.2,
                        }}
                      >
                        {STATUS_LABEL[a.status]}
                      </span>
                    </td>
                    <td style={{ textAlign: "center", verticalAlign: "middle" }}>
                      <span
                        className="tabular-nums"
                        style={{
                          fontSize: "0.8125rem",
                          fontWeight: cumulRed ? 700 : 400,
                          color: cumulRed ? "#B91C1C" : "#26313d",
                        }}
                      >
                        {a.cumul}
                      </span>
                    </td>
                    <td style={{ textAlign: "center", verticalAlign: "middle" }}>
                      {a.status === "NON_JUSTIFIEE" ? (
                        <button
                          type="button"
                          onClick={() => openJustify(a)}
                          className="inline-flex items-center justify-center rounded-[8px] border-[1.5px] border-[#1B4F8F] bg-white px-2 text-[0.78125rem] font-semibold text-[#1B4F8F]"
                          style={{ height: "32px", margin: "6px 0", lineHeight: 1 }}
                          aria-label={`Justifier l'absence du ${shortDate(a.date)}`}
                        >
                          Justifier
                        </button>
                      ) : (
                        <span className="text-[#8d9aa8]">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Barre de résumé */}
      <div className="notes-foot shrink-0 flex items-baseline justify-between gap-3 flex-wrap">
        <p className="text-[0.75rem]">
          Total :{" "}
          <strong className="text-[0.8125rem] text-[#16202b]">
            {totalSessions} séance{totalSessions > 1 ? "s" : ""}
          </strong>{" "}
          • {formatHours(totalMinutes)} d'absence
        </p>
        {nonJustifiedCount > 0 && (
          <p className="text-[0.6875rem] font-semibold text-[#B91C1C]">
            {nonJustifiedCount} non justifiée{nonJustifiedCount > 1 ? "s" : ""}
          </p>
        )}
      </div>

      {/* Bande d'alerte */}
      <div
        role="status"
        aria-live="polite"
        className="shrink-0 flex items-center gap-2 px-4 py-3"
        style={{
          backgroundColor: levelStyle[level].bg,
          color: levelStyle[level].text,
          minHeight: "48px",
        }}
      >
        <span className="shrink-0">
          <IconForLevel />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[0.8125rem] font-semibold leading-snug">
            {alertMessage}
            {pendingMention && (
              <span className="font-normal"> {pendingMention.trim()}</span>
            )}
          </p>
          {level === "red" && (
            <p className="mt-0.5 text-[0.75rem] leading-snug">
              {convocation
                ? `Convocation : ${new Date(convocation.date).toLocaleDateString("fr-FR", {
                    day: "2-digit",
                    month: "2-digit",
                    year: "numeric",
                    timeZone: "UTC",
                  })} à ${new Date(convocation.date).toLocaleTimeString("fr-FR", {
                    hour: "2-digit",
                    minute: "2-digit",
                    timeZone: "UTC",
                  })} — ${convocation.location}`
                : "La date vous sera communiquée par la scolarité."}
            </p>
          )}
        </div>
        <span className="shrink-0 text-[0.75rem] font-bold tabular-nums">
          {nonJustifiedCount} / {red}
        </span>
      </div>

      <p className="shrink-0 px-4 pb-4 pt-3 text-[0.625rem] leading-relaxed text-[#8d9aa8]">
        Le cumul compte les absences par matière depuis le début du semestre. Les absences justifiées
        ne comptent pas pour le conseil de discipline (à confirmer avec le règlement). Les données
        officielles restent celles de la scolarité.
      </p>

      <div className="flex-1" aria-hidden="true" />

      {/* Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-[calc(env(safe-area-inset-bottom,0px)+12px)] left-1/2 z-50 flex w-[calc(100%-24px)] max-w-[406px] -translate-x-1/2 items-center justify-between gap-2 rounded-[12px] border border-[#D6DDE6] bg-white px-3 py-2 shadow-md"
        >
          <span className="text-[13px] text-[#111827]">{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Fermer"
            className="shrink-0 text-[16px] text-[#4B5563]"
          >
            ×
          </button>
        </div>
      )}

      {/* Modale de justification (voile clair, s'ouvre par-dessus) */}
      {justifyTarget && (
        <>
          <div
            className={`fixed z-40 transition-opacity duration-300 ${modalVisible ? "opacity-100" : "opacity-0"}`}
            style={{
              top: "calc(56px + env(safe-area-inset-top, 0px))",
              bottom: 0,
              left: "50%",
              transform: "translateX(-50%)",
              width: "100%",
              maxWidth: "430px",
              backgroundColor: "rgba(243,246,250,0.72)",
            }}
            onClick={closeJustify}
            aria-hidden="true"
          />
          <div
            className="fixed left-0 right-0 z-50 mx-auto w-full max-w-[430px] transition-transform duration-[280ms] ease-out"
            style={{
              top: "calc(56px + env(safe-area-inset-top, 0px))",
              transform: modalVisible ? "translateY(0)" : "translateY(-100%)",
            }}
          >
            <div className="rounded-b-[20px] bg-white px-[16px] pb-[14px] pt-[8px] shadow-[0_14px_30px_rgba(27,79,143,0.28)]">
              <div className="flex items-center justify-between">
                <h2 className="text-[20px] font-bold text-[#111827]">Justifier l'absence</h2>
                <button
                  type="button"
                  onClick={closeJustify}
                  aria-label="Fermer"
                  className="flex h-[44px] w-[44px] items-center justify-center text-[20px] text-[#4B5563]"
                >
                  ×
                </button>
              </div>

              <p className="mt-1 text-[13px] text-[#4B5563]">
                {justifyTarget.courseTitle} · {shortDate(justifyTarget.date)}
              </p>

              <form onSubmit={onSubmitJustify} className="mt-2 space-y-3">
                <div>
                  <label className="mb-1 block text-[13px] font-semibold text-[#26313d]">
                    Motif
                  </label>
                  <select
                    value={motif}
                    onChange={(e) => setMotif(e.target.value)}
                    className="h-[48px] w-full rounded-[10px] border-[1.5px] border-[#C5CFDC] bg-white px-3 text-[14px] text-[#111827]"
                  >
                    {MOTIFS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[13px] font-semibold text-[#26313d]">
                    Commentaire (facultatif)
                  </label>
                  <textarea
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    rows={3}
                    className="w-full rounded-[10px] border-[1.5px] border-[#C5CFDC] bg-white px-3 py-2 text-[14px] text-[#111827]"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[13px] font-semibold text-[#26313d]">
                    Pièce justificative (photo ou PDF)
                  </label>
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                    className="w-full text-[13px] text-[#4B5563]"
                  />
                  {file && (
                    <p className="mt-1 text-[12px] text-[#4B5563]">{file.name}</p>
                  )}
                </div>

                {modalError && (
                  <p className="rounded-lg bg-[#FCE8E6] px-3 py-2 text-[13px] text-[#9B221A]">
                    {modalError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="h-[48px] w-full rounded-[10px] bg-[#1B4F8F] text-[16px] font-semibold text-white disabled:opacity-65"
                >
                  {submitting ? "Envoi…" : "Envoyer"}
                </button>
              </form>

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