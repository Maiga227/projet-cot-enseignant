"use client";

import { useEffect, useState } from "react";
import type { CSSProperties } from "react";
import { type GradeView, type CourseStats, type StatsMetric } from "@/lib/adapter";
import { NotesScroll } from "./notes-scroll";

const STATUS: Record<string, { label: string; cls: string }> = {
  VALIDE: { label: "Validé", cls: "badge-green" },
  RATTRAPAGE: { label: "Rattrapage", cls: "badge-amber" },
  NON_VALIDE: { label: "Non validé", cls: "badge-red" },
  ATTENTE: { label: "En attente", cls: "badge-grey" },
};

const METRIC_LABEL: Record<StatsMetric, string> = {
  final: "Note finale",
  cc: "Contrôle continu",
  tp: "TP",
  value: "Ordinaire",
  retake: "Rattrapage",
};

function note(value: number | null, digits: number, published: boolean): string {
  if (value === null) return published ? "—" : "…";
  const s = value.toFixed(digits);
  const intPart = s.split(".")[0];
  if (intPart.length === 1) return "\u2007" + s;
  return s;
}

function fmt(value: number | null): string {
  return value === null ? "—" : value.toFixed(2);
}

type Anchor = { code: string; metric: StatsMetric; rect: DOMRect };

export function NotesView({
  grades,
  statsByCourse,
}: {
  grades: GradeView[];
  statsByCourse: Record<string, CourseStats>;
}) {
  const [open, setOpen] = useState<Anchor | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const openCourse = open ? statsByCourse[open.code] ?? null : null;
  const openMetric = open ? open.metric : null;
  const openStats = openCourse && openMetric ? openCourse.metrics[openMetric] : null;

  const cellClass = "cursor-pointer hover:bg-[#eef2f7]";

  const openPopover = (
    code: string,
    metric: StatsMetric,
    rect: DOMRect
  ) => {
    setOpen({ code, metric, rect });
  };

  // Fixed position: horizontally centered, raised a bit from the bottom. Not anchored to the click.
  let popoverStyle: CSSProperties = {};
  if (open && typeof window !== "undefined") {
    const width = 260;
    const left = Math.max(8, (window.innerWidth - width) / 2);
    const top = Math.max(8, Math.min(window.innerHeight * 0.35, window.innerHeight - 360));
    popoverStyle = { position: "fixed", top, left, width };
  }

  return (
    <>
      <NotesScroll>
        <table className="notes-table">
          <colgroup>
            <col style={{ width: "29%" }} />
            <col style={{ width: "9%" }} />
            <col style={{ width: "9%" }} />
            <col style={{ width: "10%" }} />
            <col style={{ width: "10%" }} />
            <col style={{ width: "10%" }} />
            <col style={{ width: "12%" }} />
            <col style={{ width: "11%" }} />
          </colgroup>
          <thead>
            <tr>
              <th className="col-module" scope="col">
                <span className="block">Code</span>
                <span className="block">Matière</span>
              </th>
              <th className="num col-cc" scope="col">CC</th>
              <th className="num col-tp" scope="col">TP</th>
              <th className="num col-exam" scope="col">Ord.</th>
              <th className="num col-retake" scope="col">Rat.</th>
              <th className="num col-jury" scope="col">Jury</th>
              <th className="col-final" scope="col">Finale</th>
              <th className="col-status" scope="col" aria-label="Décision" title="Décision">
                Déc.
              </th>
            </tr>
          </thead>
          <tbody>
            {grades.map((g) => {
              const published = g.published;
              return (
                <tr key={g.id}>
                  <td
                    className={`col-module ${!published || g.final !== null ? cellClass : ""}`}
                    onClick={(e) => {
                      if (!published || g.final !== null) openPopover(g.courseCode, "final", e.currentTarget.getBoundingClientRect());
                    }}
                    role={!published || g.final !== null ? "button" : undefined}
                    tabIndex={!published || g.final !== null ? 0 : undefined}
                    onKeyDown={(e) => {
                      if ((!published || g.final !== null) && (e.key === "Enter" || e.key === " ")) {
                        const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
                        openPopover(g.courseCode, "final", r);
                      }
                    }}
                  >
                    <span className="block text-[0.6875rem] font-bold leading-tight text-[#16202b]">
                      {g.courseCode}
                    </span>
                    <span className="course-title mt-1 block leading-snug text-[#26313d]">
                      {g.courseTitle.replace(/Thermodynamique/g, "Thermo\u00ADdynamique")}
                    </span>
                  </td>
                  <td
                    className={`num ${!published || g.cc !== null ? cellClass : ""}`}
                    onClick={(e) => {
                      if (!published || g.cc !== null) openPopover(g.courseCode, "cc", e.currentTarget.getBoundingClientRect());
                    }}
                  >
                    {note(g.cc, 1, g.published)}
                  </td>
                  <td
                    className={`num ${!published || g.tp !== null ? cellClass : ""}`}
                    onClick={(e) => {
                      if (!published || g.tp !== null) openPopover(g.courseCode, "tp", e.currentTarget.getBoundingClientRect());
                    }}
                  >
                    {note(g.tp, 1, g.published)}
                  </td>
                  <td
                    className={`num ${!published || g.value !== null ? cellClass : ""}`}
                    onClick={(e) => {
                      if (!published || g.value !== null) openPopover(g.courseCode, "value", e.currentTarget.getBoundingClientRect());
                    }}
                  >
                    {note(g.value, 1, g.published)}
                  </td>
                  <td
                    className={`num ${!published || g.retake !== null ? cellClass : ""}`}
                    onClick={(e) => {
                      if (!published || g.retake !== null) openPopover(g.courseCode, "retake", e.currentTarget.getBoundingClientRect());
                    }}
                  >
                    {note(g.retake, 1, g.published)}
                  </td>
                  <td className="num col-jury">{note(g.jury, 1, g.published)}</td>
                  <td
                    className={`col-final font-bold text-[#16202b] ${!published || g.final !== null ? cellClass : ""}`}
                    onClick={(e) => {
                      if (!published || g.final !== null) openPopover(g.courseCode, "final", e.currentTarget.getBoundingClientRect());
                    }}
                  >
                    {note(g.final, 2, g.published)}
                  </td>
                  <td className="col-status">
                    {(() => {
                      let sigle = "…";
                      let color = "#5F7083";
                      let ariaLabel = "En attente";
                      if (g.status === "VALIDE") {
                        if (g.validationCode === "VC") {
                          sigle = "VC";
                          color = "#166534";
                          ariaLabel = "Validé par compensation";
                        } else if (g.validationCode === "VR") {
                          sigle = "VRAT";
                          color = "#0E7490";
                          ariaLabel = "Validé en session de rattrapage";
                        } else {
                          sigle = "VO";
                          color = "#166534";
                          ariaLabel = "Validé en session ordinaire";
                        }
                      } else if (g.status === "RATTRAPAGE") {
                        sigle = "↻";
                        color = "#8a5600";
                        ariaLabel = "Rattrapage";
                      } else if (g.status === "NON_VALIDE") {
                        sigle = "NV";
                        color = "#B91C1C";
                        ariaLabel = "Non validé";
                      }
                      return (
                        <span
                          role="img"
                          aria-label={ariaLabel}
                          title={ariaLabel}
                          style={{
                            fontWeight: 700,
                            fontSize: "0.75rem",
                            letterSpacing: "0.02em",
                            color,
                          }}
                        >
                          {sigle}
                        </span>
                      );
                    })()}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p
          className="px-2 py-2 text-center text-[0.6875rem] text-[#5f7083]"
          aria-label="Légende des statuts"
        >
          <span style={{ color: "#166534", fontWeight: 700 }}>VO</span> = validé en session ordinaire ·{" "}
          <span style={{ color: "#0E7490", fontWeight: 700 }}>VRAT</span> = validé au rattrapage ·{" "}
          <span style={{ color: "#B91C1C", fontWeight: 700 }}>NV</span> = non validé · Ord. = session ordinaire · Rat. = rattrapage
        </p>
      </NotesScroll>

      {open && openStats && openCourse ? (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/10"
            onClick={() => setOpen(null)}
            aria-hidden="true"
          />
          <div
            className="z-50 rounded-xl border border-[#D6DDE6] bg-white p-3 shadow-lg"
            style={popoverStyle}
            role="dialog"
            aria-label="Statistiques de la promotion"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-2 flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[0.6875rem] font-semibold uppercase text-[#6b7b8c]">
                  {openCourse.courseCode}
                </p>
                <h2 className="text-[0.875rem] font-bold text-[#16202b]">
                  {openCourse.courseTitle}
                </h2>
                <p className="mt-0.5 text-[0.6875rem] text-[#5f7083]">
                  Statistiques — {METRIC_LABEL[open.metric]}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(null)}
                aria-label="Fermer"
                className="shrink-0 text-[1.125rem] leading-none text-[#5f7083]"
              >
                ×
              </button>
            </div>
            <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-[0.75rem]">
              <dt className="text-[#5f7083]">Moyenne de la promotion</dt>
              <dd className="text-right font-semibold text-[#16202b]">
                {openStats.count === 0 ? "…" : fmt(openStats.average)}
              </dd>
              <dt className="text-[#5f7083]">Plus forte note</dt>
              <dd className="text-right font-semibold text-[#16202b]">
                {openStats.count === 0 ? "…" : fmt(openStats.max)}
              </dd>
              <dt className="text-[#5f7083]">Plus faible note</dt>
              <dd className="text-right font-semibold text-[#16202b]">
                {openStats.count === 0 ? "…" : fmt(openStats.min)}
              </dd>
              <dt className="text-[#5f7083]">Médiane</dt>
              <dd className="text-right font-semibold text-[#16202b]">
                {openStats.count === 0 ? "…" : fmt(openStats.median)}
              </dd>
              <dt className="text-[#5f7083]">1er quartile (Q1)</dt>
              <dd className="text-right font-semibold text-[#16202b]">
                {openStats.count === 0 ? "…" : fmt(openStats.q1)}
              </dd>
              <dt className="text-[#5f7083]">3e quartile (Q3)</dt>
              <dd className="text-right font-semibold text-[#16202b]">
                {openStats.count === 0 ? "…" : fmt(openStats.q3)}
              </dd>
              <dt className="text-[#5f7083]">Votre note</dt>
              <dd className="text-right font-semibold text-[#16202b]">
                {openStats.count === 0 ? "…" : fmt(openStats.studentValue)}
              </dd>
              <dt className="text-[#5f7083]">Classement</dt>
              <dd className="text-right font-semibold text-[#16202b]">
                {openStats.count === 0
                  ? "… / …"
                  : openStats.rank !== null
                  ? `${openStats.rank} / ${openStats.count}`
                  : "…"}
              </dd>
              <dt className="text-[#5f7083]">Étudiants notés</dt>
              <dd className="text-right font-semibold text-[#16202b]">
                {openStats.count === 0 ? "…" : openStats.count}
              </dd>
            </dl>
          </div>
        </>
      ) : null}
    </>
  );
}