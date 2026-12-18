"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { formatCodeMatiere } from "@/features/support-cours/domain/rules";
import type { TeacherSlot } from "@/features/emploi-temps-enseignant/server/schedule-service";

const DAYS_SHORT = ["Lun.", "Mar.", "Mer.", "Jeu.", "Ven.", "Sam.", "Dim."];
const DAYS_LONG = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"];
const MONTHS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
const MONTHS_SHORT = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];

const SEMESTER_START = new Date("2026-09-28T00:00:00");
const WEEKS_COUNT = 14;

function addDays(d: Date, n: number): Date {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

function weekStart(week: number): Date {
  return addDays(SEMESTER_START, (week - 1) * 7);
}

function weekRange(week: number): string {
  const s = weekStart(week);
  const e = addDays(s, 5);
  const nbsp = "\u00A0";
  if (s.getMonth() === e.getMonth()) {
    return `${s.getDate()}${nbsp}–${nbsp}${e.getDate()} ${MONTHS_SHORT[s.getMonth()]}`;
  }
  return `${s.getDate()} ${MONTHS_SHORT[s.getMonth()]}${nbsp}–${nbsp}${e.getDate()} ${MONTHS_SHORT[e.getMonth()]}`;
}

const WEEKS = Array.from({ length: WEEKS_COUNT }, (_, i) => {
  const w = i + 1;
  return { value: w, label: `Semaine ${w}`, range: weekRange(w) };
});

function dateFor(week: number, day: number): Date {
  return addDays(weekStart(week), day - 1);
}

function formatLong(d: Date): string {
  return `${DAYS_LONG[d.getDay() === 0 ? 6 : d.getDay() - 1]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

function formatShort(d: Date): string {
  const idx = d.getDay() === 0 ? 6 : d.getDay() - 1;
  return `${DAYS_SHORT[idx].replace(".", "")} ${d.getDate()}`;
}

// default week/day from today
function defaultSelection(slots: TeacherSlot[]): { week: number; day: number } {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diff = Math.floor((today.getTime() - SEMESTER_START.getTime()) / (7 * 24 * 3600 * 1000));
  let week = diff + 1;
  if (week < 1) week = 1;
  if (week > WEEKS_COUNT) week = WEEKS_COUNT;
  const ws = weekStart(week);
  let day = Math.floor((today.getTime() - ws.getTime()) / (24 * 3600 * 1000)) + 1;
  if (day < 1) day = 1;
  if (day > 6) day = 6;
  // Pour la semaine de démonstration (12), on se cale sur le jeudi (jour 4)
  // comme dans la maquette, afin que la vue par défaut soit parlante.
  if (week === 12) {
    day = 4;
  }
  const daysWithSessions = new Set(slots.filter((s) => s.week === week).map((s) => s.day));
  if (daysWithSessions.size > 0 && !daysWithSessions.has(day)) {
    const first = [...daysWithSessions].sort((a, b) => a - b)[0];
    if (first) day = first;
  }
  if (daysWithSessions.size === 0) {
    week = 12;
    day = 4;
  }
  return { week, day };
}

function badgeLabel(kind: string): string {
  const k = kind.toUpperCase();
  if (k === "CM" || k === "COURS") return "Cours magistral";
  if (k === "TD") return "Chargé de TD";
  if (k === "TP") return "Chargé de TP";
  if (k === "CC") return "Contrôle continu";
  return kind;
}

export function EmploiDuTempsEnseignantView({ slots }: { slots: TeacherSlot[] }) {
  const init = defaultSelection(slots);
  const [selectedWeek, setSelectedWeek] = useState<number>(init.week);
  const [selectedDay, setSelectedDay] = useState<number>(init.day);
  const [weekMenuOpen, setWeekMenuOpen] = useState(false);

  const weekSlots = useMemo(
    () => slots.filter((s) => s.week === selectedWeek),
    [slots, selectedWeek],
  );

  const todayDate = dateFor(selectedWeek, selectedDay);
  const tomorrowDate = dateFor(selectedWeek, selectedDay >= 6 ? selectedDay : selectedDay + 1);
  // if selectedDay is Saturday (6), tomorrow rolls to next week Monday — keep simple: clamp
  const tomorrowWeek = selectedDay >= 6 ? selectedWeek + 1 : selectedWeek;
  const tomorrowDay = selectedDay >= 6 ? 1 : selectedDay + 1;
  const tomorrowDate2 = dateFor(tomorrowWeek, tomorrowDay);

  const todaySessions = weekSlots
    .filter((s) => s.day === selectedDay)
    .slice()
    .sort((a, b) => a.start.localeCompare(b.start));
  const tomorrowSessions = slots
    .filter((s) => s.week === tomorrowWeek && s.day === tomorrowDay)
    .slice()
    .sort((a, b) => a.start.localeCompare(b.start));

  const selectedWeekObj = WEEKS.find((w) => w.value === selectedWeek);

  return (
    <section className="page bg-white">
      <header className="page-head px-4 pb-2 pt-3 md:px-8">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h1 className="page-title text-[1.375rem] font-bold leading-tight text-[#16202b] md:text-[1.5rem]">
              Emploi du temps
            </h1>
            <p className="muted mt-0.5 text-[13px] text-[#5f7083]">Semaine</p>
          </div>
          <div className="relative">
            <button
              type="button"
              onClick={() => setWeekMenuOpen((o) => !o)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#D6DDE6] bg-white px-3 py-1.5 text-[0.75rem] font-semibold text-[#26313d]"
            >
              Semaine {selectedWeek} • {selectedWeekObj?.range}
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#26313d" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ transform: weekMenuOpen ? "rotate(180deg)" : "rotate(0deg)", transition: "transform 120ms" }}>
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </button>
            {weekMenuOpen && (
              <>
                <div className="fixed inset-0" style={{ zIndex: 40 }} onClick={() => setWeekMenuOpen(false)} aria-hidden="true" />
                <ul className="absolute right-0 mt-1 max-h-60 w-48 overflow-y-auto rounded-lg border border-[#D6DDE6] bg-white shadow-lg" style={{ zIndex: 50 }}>
                  {WEEKS.map((w) => (
                    <li key={w.value}>
                      <button
                        type="button"
                        onClick={() => { setSelectedWeek(w.value); setWeekMenuOpen(false); }}
                        className={`block w-full px-3 py-2 text-left text-sm ${w.value === selectedWeek ? "bg-[#EEF3FA] font-semibold text-[#1B4F8F]" : "text-[#26313d] hover:bg-[#F5F8FC]"}`}
                      >
                        Semaine {w.value} • {w.range}
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Date strip */}
      <div className="px-4 md:px-8">
        <div className="flex gap-2 overflow-x-auto pb-2 pt-1" style={{ scrollbarWidth: "none" }}>
          {Array.from({ length: 6 }, (_, i) => i + 1).map((day) => {
            const d = dateFor(selectedWeek, day);
            const sel = day === selectedDay;
            return (
              <button
                key={day}
                type="button"
                onClick={() => setSelectedDay(day)}
                className={`flex min-w-[52px] flex-col items-center rounded-lg px-2 py-2 text-sm ${sel ? "bg-[#1B4F8F] text-white" : "bg-[#EEF1F6] text-[#26313d]"}`}
              >
                <span className="text-[11px] font-medium">{DAYS_SHORT[day - 1].replace(".", "")}</span>
                <span className="text-[15px] font-bold">{d.getDate()}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="page-scroll min-h-0 flex-1 overflow-y-auto px-4 py-3 md:px-8">
        {/* Aujourd'hui */}
        <section className="mb-4">
          <h2 className="mb-2 text-[13px] font-bold text-[#1c3552]">
            Aujourd&apos;hui • {formatLong(todayDate)}
          </h2>
          {todaySessions.length === 0 ? (
            <p className="text-sm text-[#5f7083]">Aucune séance.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {todaySessions.map((s) => (
                <li key={s.id}>
                  <Link
                    href={`/enseignant/emploi-du-temps/${s.id}`}
                    className="flex items-center gap-3 rounded-lg border border-[#D6DDE6] bg-white px-3 py-2.5 transition-colors hover:bg-[#F5F8FC]"
                  >
                    <span className="shrink-0 text-[15px] font-bold text-[#1B4F8F] tabular-nums">{s.start}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[11px] font-medium text-[#1B4F8F]">{formatCodeMatiere(s.courseCode)}</span>
                      <span className="block text-[14px] font-bold text-[#16202b]">{s.courseTitle}</span>
                    </span>
                    <span className="shrink-0 rounded-full bg-[#dce8f7] px-2.5 py-0.5 text-[11px] font-medium text-[#1B4F8F]">
                      {badgeLabel(s.kind)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Demain */}
        <section className="mb-4">
          <h2 className="mb-2 text-[13px] font-bold text-[#1c3552]">
            Demain • {formatLong(tomorrowDate2)}
          </h2>
          {tomorrowSessions.length === 0 ? (
            <p className="text-sm text-[#5f7083]">Aucune séance.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {tomorrowSessions.map((s) => (
                <li key={s.id}>
                  <Link
                    href={`/enseignant/emploi-du-temps/${s.id}`}
                    className="flex items-center gap-3 rounded-lg border border-[#D6DDE6] bg-white px-3 py-2.5 transition-colors hover:bg-[#F5F8FC]"
                  >
                    <span className="shrink-0 text-[15px] font-bold text-[#1B4F8F] tabular-nums">{s.start}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[11px] font-medium text-[#1B4F8F]">{formatCodeMatiere(s.courseCode)}</span>
                      <span className="block text-[14px] font-bold text-[#16202b]">{s.courseTitle}</span>
                    </span>
                    <span className="shrink-0 rounded-full bg-[#dce8f7] px-2.5 py-0.5 text-[11px] font-medium text-[#1B4F8F]">
                      {badgeLabel(s.kind)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <p className="mt-2 text-center text-[12px] text-[#5f7083]">Touchez une séance pour ses détails.</p>
      </div>

      <footer className="page-foot border-t border-[var(--border)] bg-[#eef2f7] px-4 py-3 text-center sm:px-6">
        <p className="foot-note justify-center text-xs text-[#6b7b8c]">U-Connect · Espace professionnel enseignant</p>
      </footer>
    </section>
  );
}


