"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { TableScroller } from "@/components/table-scroller";
import { enregistrerNotesAction, soumettreNotesAction } from "../actions";

type Etu = { id: string; matricule: string; nom: string };

type Ev = {
  id: string;
  intitule: string;
  ue: string;
  ueTitre: string;
  groupe: string;
  statut: string;
  etudiants: Etu[];
  notes: Record<string, number | null>;
  enregistre_le: string | null;
  soumis_le: string | null;
};

function splitNom(nom: string): { nom: string; prenom: string } {
  const parts = nom.trim().split(/\s+/);
  if (parts.length <= 1) return { nom: nom.trim(), prenom: "" };
  return { nom: parts[parts.length - 1], prenom: parts.slice(0, -1).join(" ") };
}

export function DoctorantNoteSheet({ ev, ok, soumis, erreur }: { ev: Ev; ok?: boolean; soumis?: boolean; erreur?: string }) {
  const locked = ev.statut === "soumis" || !!soumis;

  const [grades, setGrades] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    for (const s of ev.etudiants) init[s.id] = ev.notes[s.id] != null ? String(ev.notes[s.id]) : "";
    return init;
  });
  const [savedDraft, setSavedDraft] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [isMd, setIsMd] = useState(false);
  const inputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const update = () => setIsMd(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const normalizedQuery = query.trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("fr");
  const filteredStudents = useMemo(() => {
    if (!normalizedQuery) return ev.etudiants;
    return ev.etudiants.filter((s) => {
      const { nom, prenom } = splitNom(s.nom);
      const fullName1 = `${nom} ${prenom}`;
      const fullName2 = `${prenom} ${nom}`;
      return [s.matricule, nom, prenom, fullName1, fullName2].some((v) =>
        v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("fr").includes(normalizedQuery),
      );
    });
  }, [normalizedQuery, ev.etudiants]);

  const missing = ev.etudiants.filter((s) => grades[s.id].trim() === "");
  const invalid = ev.etudiants.filter((s) => {
    const v = grades[s.id].trim();
    if (v === "") return false;
    if (/^def$/i.test(v)) return false;
    const n = Number(v.replace(",", "."));
    return Number.isNaN(n) || n < 0 || n > 20;
  });

  const toggleSearch = () => {
    if (searchOpen) { setSearchOpen(false); setQuery(""); }
    else setSearchOpen(true);
  };

  const focusFirst = (list: Etu[]) => {
    if (list.length === 0) return;
    const target = list[0].id;
    setTimeout(() => { const el = inputRefs.current[target]; if (el) el.focus(); }, 0);
  };

  const handleSaveClick = () => { setSavedDraft(true); };

  const codeFeuille = `${ev.ue.replace(/-/g, "")}-TP-2026S1`;

  const showWarnings = savedDraft && (missing.length > 0 || invalid.length > 0);

  return (
    <>
      <header className="page-head border-b border-[var(--border)] bg-white px-4 py-2 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <div className="min-w-0">
            <h1 className="page-title text-[1.125rem] font-bold leading-tight sm:text-[1.25rem]">
              Aperçu d&apos;une feuille de notes
            </h1>
            <p className="muted text-[12px] leading-snug sm:text-[13px]">
              {ev.ue.replace(/-/g, "")} · {ev.ueTitre} · Travaux pratiques
            </p>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <div className="hidden items-center md:flex">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Nom ou matricule"
                aria-label="Rechercher un étudiant par matricule, nom ou prénom"
                className="lg-input !h-9 !w-[220px] !text-[16px]"
              />
            </div>
            <button
              type="button"
              onClick={toggleSearch}
              aria-label="Rechercher un étudiant"
              aria-expanded={searchOpen}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-[var(--brand)] hover:bg-[var(--brand)]/10 md:hidden"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => alert("Importation des notes : fonctionnalité à venir.")}
              aria-label="Importer des notes"
              className="inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#e8f1fd] px-2.5 text-[12px] font-semibold text-[#1c3552] hover:bg-[#dbe8fb]"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <line x1="12" y1="19" x2="12" y2="5" />
                <polyline points="5 12 12 5 19 12" />
              </svg>
              <span className="hidden sm:inline">Importer des notes</span>
              <span className="sm:hidden">Importer</span>
            </button>
          </div>
        </div>
        {searchOpen && (
          <div className="mt-2 flex items-center gap-2 md:hidden">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Nom ou matricule"
              aria-label="Rechercher un étudiant par matricule, nom ou prénom"
              className="lg-input !h-9 !text-[16px]"
              autoFocus
            />
            <button
              type="button"
              onClick={() => { setSearchOpen(false); setQuery(""); }}
              aria-label="Fermer la recherche"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-[var(--brand)] hover:bg-[var(--brand)]/10"
            >
              ×
            </button>
          </div>
        )}
      </header>

      {ok ? (
        <p role="status" className="mx-4 mt-3 rounded-[6px] bg-[#dfe8f7] px-4 py-2.5 text-sm font-medium text-[#1b4a8a] sm:mx-6">
          Notes enregistrées et transmises à l&apos;administration.
        </p>
      ) : null}
      {soumis ? (
        <p role="status" className="mx-4 mt-3 rounded-[6px] bg-[#dfe8f7] px-4 py-2.5 text-sm font-medium text-[#1b4a8a] sm:mx-6">
          Notes transmises. Saisie verrouillée.
        </p>
      ) : null}
      {erreur ? (
        <p role="alert" className="mx-4 mt-3 rounded-[6px] bg-[#fdecea] px-4 py-2.5 text-sm font-medium text-[#c62828] sm:mx-6">
          {erreur}
        </p>
      ) : null}

      <form action={enregistrerNotesAction.bind(null, ev.id)} className="flex flex-1 min-h-0 flex-col">
        <TableScroller
          cols={isMd
            ? ["calc(13ch + 36px)", "calc((100% - (13ch + 36px) - 120px) / 2)", "calc((100% - (13ch + 36px) - 120px) / 2)", "120px"]
            : ["calc(13ch + 20px)", "calc((100% - (13ch + 20px) - 76px) / 2)", "calc((100% - (13ch + 20px) - 76px) / 2)", "76px"]}
          ariaLabel="Feuille de notes"
          tableClassName="notes-table note-sheet"
          className="flex-1 min-h-0 border-b border-[var(--border)]"
          head={
            <tr>
              <th scope="col" style={{ paddingLeft: isMd ? "24px" : "12px", paddingRight: isMd ? "12px" : "8px" }}>Matricule</th>
              <th scope="col" className="col-module">Nom</th>
              <th scope="col" className="col-module">Prénom</th>
              <th scope="col" style={{ paddingLeft: "6px", paddingRight: isMd ? "24px" : "8px" }}>Note</th>
            </tr>
          }
        >
          {filteredStudents.length === 0 ? (
            <tr>
              <td colSpan={4} className="text-center text-sm text-[#6b7b8c] py-4">
                Aucun étudiant trouvé.
              </td>
            </tr>
          ) : filteredStudents.map((student) => {
            const { nom, prenom } = splitNom(student.nom);
            const v = grades[student.id].trim();
            const isMissing = v === "";
            const isInvalid = !isMissing && !/^def$/i.test(v) && (Number.isNaN(Number(v.replace(",", "."))) || Number(v.replace(",", ".")) < 0 || Number(v.replace(",", ".")) > 20);
            let borderClass = "border-[var(--border)]";
            if (!locked && savedDraft) {
              if (isInvalid) borderClass = "border-red-500";
              else if (isMissing) borderClass = "border-amber-500";
            }
            return (
              <tr key={student.id} style={{ height: 46 }}>
                <td className="text-center text-xs" style={{ whiteSpace: "nowrap", minWidth: "13ch", paddingTop: 4, paddingBottom: 4, paddingLeft: isMd ? "24px" : "12px", paddingRight: isMd ? "12px" : "8px", boxSizing: "border-box" }}>{student.matricule}</td>
                <td className="col-module" style={{ whiteSpace: "normal", hyphens: "auto", overflowWrap: "break-word", wordBreak: "normal", paddingTop: 4, paddingBottom: 4 }}>{nom}</td>
                <td className="col-module" style={{ whiteSpace: "normal", hyphens: "auto", overflowWrap: "break-word", wordBreak: "normal", paddingTop: 4, paddingBottom: 4 }}>{prenom}</td>
                <td className="text-center" style={{ paddingTop: 4, paddingBottom: 4, paddingLeft: "6px", paddingRight: isMd ? "24px" : "8px" }}>
                  <input
                    ref={(el) => { inputRefs.current[student.id] = el; }}
                    type="text"
                    inputMode="decimal"
                    disabled={locked}
                    name={`note_${student.id}`}
                    value={grades[student.id]}
                    onChange={(e) => setGrades((g) => ({ ...g, [student.id]: e.target.value }))}
                    className={`h-9 w-full min-w-[60px] rounded border ${borderClass} px-1.5 py-0.5 text-center text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--brand)] disabled:bg-[#f0f4f8]`}
                    aria-label={`Note de ${student.nom}`}
                  />
                </td>
              </tr>
            );
          })}
        </TableScroller>

        <div className="border-t border-[var(--border)] bg-white px-4 py-2 sm:px-6">
          <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-2 md:flex-row md:items-center md:justify-between">
            <div className="min-w-0 flex-1">
              {locked ? (
                <p className="text-center text-[13px] font-semibold text-[#1c3552] md:text-left">
                  🔒 Notes transmises. Saisie verrouillée, en attente de validation.
                </p>
              ) : showWarnings ? (
                <div className="space-y-0.5 text-center text-[12px] font-semibold md:text-left">
                  {invalid.length > 0 && (
                    <button type="button" onClick={() => focusFirst(invalid)} className="block w-full text-red-700 md:w-auto">
                      ⛔ {invalid.length} note{invalid.length > 1 ? "s" : ""} invalide{invalid.length > 1 ? "s" : ""} · La note doit être entre 0 et 20.
                    </button>
                  )}
                  {missing.length > 0 && (
                    <button type="button" onClick={() => focusFirst(missing)} className="block w-full text-amber-800 md:w-auto">
                      ⚠ {missing.length} note{missing.length > 1 ? "s" : ""} manquante{missing.length > 1 ? "s" : ""} · Complétez-les pour transmettre.
                    </button>
                  )}
                </div>
              ) : null}
            </div>
            {!locked && (
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="submit"
                  onClick={handleSaveClick}
                  className="h-8 flex-1 rounded-lg border border-[var(--border)] bg-white px-3 text-[12px] font-semibold text-[#1c3552] hover:bg-[#f0f4f8] md:flex-none md:min-w-[110px]"
                >
                  Enregistrer
                </button>
                <button
                  type="submit"
                  formAction={soumettreNotesAction.bind(null, ev.id)}
                  disabled={missing.length > 0 || invalid.length > 0}
                  className="h-8 flex-1 rounded-lg bg-[#1c3552] px-3 text-[12px] font-semibold text-white hover:bg-[#162a40] disabled:cursor-not-allowed disabled:opacity-50 md:flex-none md:min-w-[110px]"
                >
                  Transmettre
                </button>
              </div>
            )}
          </div>
        </div>
      </form>

      <footer className="page-foot border-t border-[var(--border)] bg-[#eef2f7] px-4 py-1.5 text-center sm:px-6">
        <p className="foot-note justify-center text-[11px] leading-tight text-[#6b7b8c]">
          U-Connect · Espace doctorant
        </p>
      </footer>
    </>
  );
}
