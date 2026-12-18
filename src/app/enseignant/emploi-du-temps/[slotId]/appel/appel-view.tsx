"use client";

import { useState } from "react";
import Link from "next/link";
import { saveAttendanceAction } from "../../actions";

type StudentRow = {
  id: string;
  matricule: string;
  nom: string;
  prenom: string;
  absent: boolean;
};

export function AppelView({
  slotId,
  courseTitle,
  courseCode,
  kind,
  dateLabel,
  start,
  end,
  students,
}: {
  slotId: string;
  courseTitle: string;
  courseCode: string;
  kind: string;
  dateLabel: string;
  start: string;
  end: string;
  students: StudentRow[];
}) {
  const [absent, setAbsent] = useState<Set<string>>(new Set(students.filter((s) => s.absent).map((s) => s.id)));
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const presentCount = students.length - absent.size;
  const absentCount = absent.size;

  const toggle = (id: string, isAbsent: boolean) => {
    setAbsent((prev) => {
      const next = new Set(prev);
      if (isAbsent) next.add(id);
      else next.delete(id);
      return next;
    });
    setSaved(false);
  };

  const markAllPresent = () => {
    setAbsent(new Set());
    setSaved(false);
  };

  const save = async () => {
    setSaving(true);
    try {
      await saveAttendanceAction(slotId, [...absent]);
      setSaved(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="page bg-white">
      <header className="page-head px-4 pb-2 pt-3 md:px-8">
        <Link href={`/enseignant/emploi-du-temps/${slotId}`} className="text-sm font-medium text-[#1B4F8F]">‹ Emploi du temps</Link>
        <h1 className="mt-1 text-[1.375rem] font-bold leading-tight text-[#16202b] md:text-[1.5rem]">Faire l&apos;appel</h1>
        <p className="muted mt-0.5 text-[13px] text-[#5f7083]">
          {courseTitle} · {kind.toUpperCase()} · {shortDate(dateLabel)} · {start} – {end}
        </p>
      </header>

      <div className="page-scroll min-h-0 flex-1 overflow-y-auto px-4 py-3 md:px-8">
        <div className="mx-auto w-full max-w-[900px]">
          {/* Search */}
          <div className="mb-3 flex items-center gap-2 rounded-lg border border-[#D6DDE6] bg-white px-3 py-2">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#6b7b8c" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="text"
              placeholder="Rechercher par matricule ou nom"
              className="flex-1 bg-transparent text-sm text-[#16202b] outline-none placeholder:text-[#6b7b8c]"
            />
          </div>

          {/* Counters */}
          <div className="mb-3 flex gap-4 text-[13px] font-semibold">
            <span className="text-[#1B4F8F]">{presentCount} présents</span>
            <span className="text-[#B91C1C]">{absentCount} absents</span>
          </div>

          {/* Table */}
          <div className="overflow-x-auto rounded-lg border border-[#D6DDE6]">
            <table className="w-full text-sm">
              <thead className="bg-[#EEF1F6]">
                <tr>
                  <th className="px-3 py-2 text-left font-semibold text-[#1c3552]">Matricule</th>
                  <th className="px-3 py-2 text-left font-semibold text-[#1c3552]">Nom</th>
                  <th className="px-3 py-2 text-left font-semibold text-[#1c3552]">Prénom</th>
                  <th className="px-3 py-2 text-left font-semibold text-[#1c3552]">Présence</th>
                </tr>
              </thead>
              <tbody>
                {students.map((s) => {
                  const isAbsent = absent.has(s.id);
                  return (
                    <tr key={s.id} className="border-t border-[#D6DDE6]">
                      <td className="px-3 py-2 font-medium text-[#1B4F8F]">{s.matricule}</td>
                      <td className="px-3 py-2 font-bold text-[#16202b]">{s.nom}</td>
                      <td className="px-3 py-2 text-[#16202b]">{s.prenom}</td>
                      <td className="px-3 py-2">
                        <select
                          value={isAbsent ? "absent" : "present"}
                          onChange={(e) => toggle(s.id, e.target.value === "absent")}
                          className={`rounded-md border px-2 py-1 text-sm font-medium ${
                            isAbsent
                              ? "border-[#B91C1C] text-[#B91C1C]"
                              : "border-[#1B4F8F] text-[#1B4F8F]"
                          }`}
                        >
                          <option value="present">Présent</option>
                          <option value="absent">Absent</option>
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Actions */}
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={save}
              disabled={saving}
              className="inline-flex min-h-11 items-center justify-center rounded-lg bg-[#1B4F8F] px-4 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60"
            >
              {saving ? "Enregistrement…" : "Enregistrer l'appel"}
            </button>
            <button
              type="button"
              onClick={markAllPresent}
              className="inline-flex min-h-11 items-center justify-center rounded-lg border border-[#1B4F8F] bg-white px-4 text-sm font-semibold text-[#1B4F8F] hover:bg-[#F5F8FC]"
            >
              Tout marquer présent
            </button>
            {saved && (
              <span className="self-center text-[12px] font-semibold text-[#15803D]">Appel enregistré.</span>
            )}
          </div>
        </div>
      </div>

      <footer className="page-foot border-t border-[var(--border)] bg-[#eef2f7] px-4 py-3 text-center sm:px-6">
        <p className="foot-note justify-center text-xs text-[#6b7b8c]">U-Connect · Espace professionnel enseignant</p>
      </footer>
    </section>
  );
}

function shortDate(dateLabel: string): string {
  const parts = dateLabel.split(" ");
  if (parts.length < 3) return dateLabel;
  return `${parts[0].slice(0, 3)}. ${parts[1]} ${parts[2].slice(0, 3)}.`;
}

function badgeLabel(kind: string): string {
  const k = kind.toUpperCase();
  if (k === "CM" || k === "COURS") return "Cours magistral";
  if (k === "TD") return "Chargé de TD";
  if (k === "TP") return "Chargé de TP";
  if (k === "CC") return "Contrôle continu";
  return kind;
}
