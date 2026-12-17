"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { TableScroller } from "@/components/table-scroller";
import { type DemoEvaluation, DEMO_STUDENTS } from "./demo-data";
import {
  analyzeCsv,
  buildCsvModel,
  downloadCsv,
  maxCsvSizeBytes,
  type CsvPreview,
} from "@/lib/notes-csv";

export function TeacherNoteSheet({ evaluation }: { evaluation?: DemoEvaluation }) {
  const EVAL = evaluation ?? { code: "MAT3011", course: "Analyse numérique", evaluation: "Contrôle continu", id: "demo-eval-01", session: "Ordinaire", group: "MPI-2", students: 4 };

  const codeFeuille = `${EVAL.code}-CC-2026S1`;

  const [grades, setGrades] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    for (const s of DEMO_STUDENTS) init[s.number] = "";
    return init;
  });
  const [draftModalOpen, setDraftModalOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [transmitting, setTransmitting] = useState(false);
  const [locked, setLocked] = useState(false);
  const [savedDraft, setSavedDraft] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const draftTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Import CSV state
  const [importStep, setImportStep] = useState<"closed" | "import" | "preview" | "rejected">("closed");
  const [selectedFile, setSelectedFile] = useState<{ name: string; size: number; text: string } | null>(null);
  const [preview, setPreview] = useState<CsvPreview | null>(null);
  const [confirmReplaceOpen, setConfirmReplaceOpen] = useState(false);
  const [importedNumbers, setImportedNumbers] = useState<Set<string>>(new Set());
  const [importedMessage, setImportedMessage] = useState<string | null>(null);
  const [isMd, setIsMd] = useState(false);
  const importerButtonRef = useRef<HTMLButtonElement | null>(null);
  const importDialogRef = useRef<HTMLDivElement | null>(null);
  const confirmDialogRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => () => {
    if (draftTimer.current) clearTimeout(draftTimer.current);
  }, []);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const update = () => setIsMd(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const open = importStep === "import" || confirmReplaceOpen;
    if (!open) return;
    const dialog = importStep === "import" ? importDialogRef.current : confirmDialogRef.current;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusableSelector = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';
    const getFocusable = () =>
      dialog ? Array.from(dialog.querySelectorAll<HTMLElement>(focusableSelector)).filter((el) => !el.hasAttribute("disabled")) : [];
    const focusables = getFocusable();
    if (focusables.length > 0) focusables[0].focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (importStep === "import") closeImport();
        else setConfirmReplaceOpen(false);
        return;
      }
      if (e.key !== "Tab" || !dialog) return;
      const list = getFocusable();
      if (list.length === 0) return;
      const first = list[0];
      const last = list[list.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
      if (importStep === "import") importerButtonRef.current?.focus();
    };
  }, [importStep, confirmReplaceOpen]);

  const normalizedQuery = query.trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("fr");
  const filteredStudents = useMemo(() => {
    if (!normalizedQuery) return DEMO_STUDENTS;
    return DEMO_STUDENTS.filter((s) => {
      const fullName1 = `${s.lastName} ${s.firstName}`;
      const fullName2 = `${s.firstName} ${s.lastName}`;
      return [s.number, s.lastName, s.firstName, fullName1, fullName2].some((v) =>
        v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("fr").includes(normalizedQuery)
      );
    });
  }, [normalizedQuery]);

  const missing = DEMO_STUDENTS.filter((s) => grades[s.number].trim() === "");
  const invalid = DEMO_STUDENTS.filter((s) => {
    const v = grades[s.number].trim();
    if (v === "") return false;
    if (/^def$/i.test(v)) return false;
    const n = Number(v.replace(",", "."));
    return Number.isNaN(n) || n < 0 || n > 20;
  });

  const openDraftModal = () => {
    setDraftModalOpen(true);
    if (draftTimer.current) clearTimeout(draftTimer.current);
    draftTimer.current = setTimeout(() => {
      setDraftModalOpen(false);
    }, 3000);
  };

  const closeDraftModal = () => {
    if (draftTimer.current) clearTimeout(draftTimer.current);
    setDraftModalOpen(false);
  };

  const handleSave = () => {
    setSavedDraft(true);
    openDraftModal();
  };

  const toggleSearch = () => {
    if (searchOpen) {
      setSearchOpen(false);
      setQuery("");
    } else {
      setSearchOpen(true);
    }
  };

  const focusFirst = (list: typeof DEMO_STUDENTS) => {
    if (list.length === 0) return;
    const target = list[0].number;
    if (!filteredStudents.some((s) => s.number === target)) {
      setSearchOpen(false);
      setQuery("");
    }
    setTimeout(() => {
      const el = inputRefs.current[target];
      if (el) el.focus();
    }, 0);
  };

  const handleTransmit = async () => {
    setTransmitting(true);
    await new Promise((r) => setTimeout(r, 800));
    setTransmitting(false);
    setModalOpen(false);
    setLocked(true);
  };

  const showWarnings = savedDraft && (missing.length > 0 || invalid.length > 0);

  // Import helpers
  const openImport = () => {
    setImportStep("import");
    setSelectedFile(null);
    setPreview(null);
    setConfirmReplaceOpen(false);
  };

  const closeImport = () => {
    setImportStep("closed");
    setSelectedFile(null);
    setPreview(null);
    setConfirmReplaceOpen(false);
  };

  const downloadTemplate = () => {
    const content = buildCsvModel(codeFeuille, DEMO_STUDENTS);
    downloadCsv(`${EVAL.code}_Controle-continu.csv`, content);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > maxCsvSizeBytes()) {
      setSelectedFile({ name: file.name, size: file.size, text: "" });
      return;
    }
    const text = await file.text();
    setSelectedFile({ name: file.name, size: file.size, text });
  };

  const verifyFile = () => {
    if (!selectedFile) return;
    if (selectedFile.size > maxCsvSizeBytes()) {
      setPreview({
        fileName: selectedFile.name,
        totalLines: 0,
        ready: [],
        rejected: [],
        unchangedCount: DEMO_STUDENTS.length,
        codeFeuille: null,
        fileError: "Fichier trop gros (maximum 1 Mo).",
      });
      setImportStep("rejected");
      return;
    }
    const studentNumbers = DEMO_STUDENTS.map((s) => s.number);
    const p = analyzeCsv(selectedFile.text, codeFeuille, studentNumbers, selectedFile.name, selectedFile.size, locked);
    setPreview(p);
    if (p.fileError) setImportStep("rejected");
    else setImportStep("preview");
  };

  const affectedExisting = useMemo(() => {
    if (!preview) return [];
    const readySet = new Set(preview.ready.map((r) => r.matricule.toLowerCase()));
    return DEMO_STUDENTS.filter((s) => readySet.has(s.number.toLowerCase()) && grades[s.number].trim() !== "");
  }, [preview, grades]);

  const applyImport = () => {
    if (!preview) return;
    if (affectedExisting.length > 0) {
      setConfirmReplaceOpen(true);
      return;
    }
    doApplyImport();
  };

  const doApplyImport = () => {
    if (!preview) return;
    setGrades((g) => {
      const next = { ...g };
      for (const r of preview.ready) {
        const student = DEMO_STUDENTS.find((s) => s.number.toLowerCase() === r.matricule.toLowerCase());
        if (student) next[student.number] = r.note;
      }
      return next;
    });
    setImportedNumbers(new Set(preview.ready.map((r) => {
      const student = DEMO_STUDENTS.find((s) => s.number.toLowerCase() === r.matricule.toLowerCase());
      return student ? student.number : r.matricule;
    })));
    setImportedMessage(`${preview.ready.length} note${preview.ready.length > 1 ? "s" : ""} importée${preview.ready.length > 1 ? "s" : ""}. Vérifiez-les puis enregistrez. Rien n'est transmis.`);
    setConfirmReplaceOpen(false);
    closeImport();
  };

  const formatSize = (size: number) => {
    const ko = Math.max(1, Math.round(size / 1024));
    return `${ko} Ko`;
  };

  return (
    <>
      {(importStep === "closed" || importStep === "import") && (
      <header className="page-head border-b border-[var(--border)] bg-white px-4 py-3 sm:px-6">
        <h1 className="page-title text-xl font-bold">Aperçu d’une feuille de notes</h1>
        <p className="muted mt-1 text-sm">
          {EVAL.code} · {EVAL.course} · {EVAL.evaluation}
        </p>
        <div className="mt-3 flex items-center justify-between gap-2 md:gap-4">
          <button
            type="button"
            onClick={toggleSearch}
            aria-label="Rechercher un étudiant"
            aria-expanded={searchOpen}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-[var(--brand)] hover:bg-[var(--brand)]/10 md:hidden"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
          </button>
          <div className={`${searchOpen ? "flex" : "hidden"} md:flex min-w-[240px] max-w-[420px] flex-1 items-center gap-2`}>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Nom ou matricule"
              aria-label="Rechercher un étudiant par matricule, nom ou prénom"
              className="lg-input"
              autoFocus={searchOpen}
            />
            {searchOpen && (
              <button
                type="button"
                onClick={() => { setSearchOpen(false); setQuery(""); }}
                aria-label="Fermer la recherche"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-[var(--brand)] hover:bg-[var(--brand)]/10 md:hidden"
              >
                ×
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={openImport}
            ref={importerButtonRef}
            aria-label="Importer des notes"
            className="flex min-h-[44px] shrink-0 items-center justify-center"
          >
            <span className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#e8f1fd] px-3 text-[13px] font-semibold text-[#1c3552] hover:bg-[#dbe8fb]">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <line x1="12" y1="19" x2="12" y2="5" />
                <polyline points="5 12 12 5 19 12" />
              </svg>
              Importer
            </span>
          </button>
        </div>
      </header>
      )}

      {(importStep === "closed" || importStep === "import") && (
        <>
          <div className="page-scroll min-h-0 flex-1 px-4 py-4 sm:px-6">
            <div className="mx-auto w-full max-w-[1200px]">

              <TableScroller
                cols={isMd
                  ? ["calc(13ch + 36px)", "calc((100% - (13ch + 36px) - 120px) / 2)", "calc((100% - (13ch + 36px) - 120px) / 2)", "120px"]
                  : ["calc(13ch + 20px)", "calc((100% - (13ch + 20px) - 76px) / 2)", "calc((100% - (13ch + 20px) - 76px) / 2)", "76px"]}
                ariaLabel="Feuille de notes"
                tableClassName="notes-table note-sheet"
                className="border-y border-[var(--border)] -mx-4 sm:-mx-6 !w-[calc(100%+2rem)] sm:!w-[calc(100%+3rem)]"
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
                  const v = grades[student.number].trim();
                  const isMissing = v === "";
                  const isInvalid = !isMissing && !/^def$/i.test(v) && (Number.isNaN(Number(v.replace(",", "."))) || Number(v.replace(",", ".")) < 0 || Number(v.replace(",", ".")) > 20);
                  let borderClass = "border-[var(--border)]";
                  if (!locked && savedDraft) {
                    if (isInvalid) borderClass = "border-red-500";
                    else if (isMissing) borderClass = "border-amber-500";
                  }
                  const imported = importedNumbers.has(student.number);
                  return (
                    <tr key={student.number} style={{ height: 52 }}>
                      <td className="text-center text-xs" style={{ whiteSpace: "nowrap", minWidth: "13ch", paddingLeft: isMd ? "24px" : "12px", paddingRight: isMd ? "12px" : "8px", boxSizing: "border-box" }}>{student.number}</td>
                      <td className="col-module" style={{ whiteSpace: "normal", hyphens: "auto", overflowWrap: "break-word", wordBreak: "normal" }}>{student.lastName}</td>
                      <td className="col-module" style={{ whiteSpace: "normal", hyphens: "auto", overflowWrap: "break-word", wordBreak: "normal" }}>{student.firstName}</td>
                      <td className="text-center" style={{ paddingLeft: "6px", paddingRight: isMd ? "24px" : "8px" }}>
                        <input
                          ref={(el) => { inputRefs.current[student.number] = el; }}
                          type="text"
                          inputMode="decimal"
                          disabled={locked}
                          value={grades[student.number]}
                          onChange={(e) =>
                            setGrades((g) => ({ ...g, [student.number]: e.target.value }))
                          }
                          className={`w-full h-11 min-w-[60px] rounded border ${borderClass} px-1.5 py-1 text-center text-base focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--brand)] disabled:bg-[#f0f4f8] ${imported ? "bg-[#dbeafe] text-[#1c3552]" : ""}`}
                          aria-label={`Note de ${student.lastName} ${student.firstName}`}
                        />
                      </td>
                    </tr>
                  );
                })}
              </TableScroller>
            </div>
          </div>

          <div className="border-t border-[var(--border)] bg-white px-4 py-3 sm:px-6">
            <div className="mx-auto w-full max-w-[1200px]">
              {importedMessage && (
                <div className="mb-3 flex w-full max-w-[520px] items-start gap-3 rounded-lg bg-[#1e293b] px-4 py-3 text-white shadow">
                  <span className="mt-0.5 text-green-400">✓</span>
                  <div className="text-sm">
                    <p className="font-bold">{importedMessage.split(".")[0]}.</p>
                    <p className="text-xs text-[#cbd5e1]">Vérifiez-les puis enregistrez. Rien n'est transmis.</p>
                  </div>
                </div>
              )}
              {locked ? (
                <p className="py-2 text-center text-sm font-semibold text-[#1c3552]">
                  🔒 Notes transmises. Saisie verrouillée, en attente de validation.
                </p>
              ) : (
                <>
                  {showWarnings && (
                    <div className="mb-2 space-y-0.5 text-center text-sm font-semibold">
                      {invalid.length > 0 && (
                        <button
                          type="button"
                          onClick={() => focusFirst(invalid)}
                          className="block w-full text-red-700"
                        >
                          ⛔ {invalid.length} note{invalid.length > 1 ? "s" : ""} invalide{invalid.length > 1 ? "s" : ""} · La note doit être entre 0 et 20.
                        </button>
                      )}
                      {missing.length > 0 && (
                        <button
                          type="button"
                          onClick={() => focusFirst(missing)}
                          className="block w-full text-amber-800"
                        >
                          ⚠ {missing.length} note{missing.length > 1 ? "s" : ""} manquante{missing.length > 1 ? "s" : ""} · Complétez-les pour transmettre.
                        </button>
                      )}
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-3 md:flex md:justify-end md:gap-3">
                    <button
                      type="button"
                      onClick={handleSave}
                      className="min-h-11 w-full rounded-lg border border-[var(--border)] bg-white px-3 text-sm font-semibold text-[#1c3552] hover:bg-[#f0f4f8] md:w-auto md:min-w-[160px]"
                    >
                      Enregistrer
                    </button>
                    <button
                      type="button"
                      onClick={() => setModalOpen(true)}
                      disabled={missing.length > 0 || invalid.length > 0}
                      className="min-h-11 w-full rounded-lg bg-[#1c3552] px-3 text-sm font-semibold text-white hover:bg-[#162a40] disabled:cursor-not-allowed disabled:opacity-50 md:w-auto md:min-w-[160px]"
                    >
                      Transmettre
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </>
      )}

      {importStep === "preview" && preview && (
        <div className="page-scroll min-h-0 flex-1 px-4 py-4 sm:px-6">
          <div className="mx-auto w-full max-w-[var(--content-max)]">
            <button
              type="button"
              onClick={closeImport}
              className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-[var(--brand)]"
            >
              ← Retour à la feuille
            </button>
            <h2 className="text-lg font-bold text-[#1c3552]">Aperçu avant import</h2>
            <p className="mt-1 text-sm text-[#68798b]">{preview.fileName} · {preview.totalLines} lignes lues</p>

            {isMd ? (
              <div className="-mx-4 sm:-mx-6 mt-4 w-[calc(100%+2rem)] sm:w-[calc(100%+3rem)] pl-6 flex flex-col gap-3 md:flex-row md:flex-wrap md:gap-10">
                <div className="flex items-start gap-3">
                  <span className="mt-1 h-3 w-3 shrink-0 rounded-full bg-green-500" />
                  <div>
                    <p className="text-sm font-bold text-[#26313d]">{preview.ready.length} note{preview.ready.length > 1 ? "s" : ""} prête{preview.ready.length > 1 ? "s" : ""} à être importée{preview.ready.length > 1 ? "s" : ""}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <span className="mt-1 h-3 w-3 shrink-0 rounded-full bg-red-500" />
                  <div>
                    <p className="text-sm font-bold text-[#26313d]">{preview.rejected.length} ligne{preview.rejected.length > 1 ? "s" : ""} refusée{preview.rejected.length > 1 ? "s" : ""}</p>
                    <p className="text-xs text-[#68798b]">Elles ne seront pas importées.</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <span className="mt-1 h-3 w-3 shrink-0 rounded-full bg-gray-400" />
                  <div>
                    <p className="text-sm font-bold text-[#26313d]">{preview.unchangedCount} étudiant{preview.unchangedCount > 1 ? "s" : ""} sans note valide</p>
                    <p className="text-xs text-[#68798b]">Sa case reste inchangée.</p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="-mx-4 mt-4 w-[calc(100%+2rem)] pl-6">
                <div className="flex flex-wrap items-center">
                  {[
                    { show: true, color: "bg-green-500", count: preview.ready.length, label: "Notes prêtes" },
                    { show: preview.rejected.length > 0, color: "bg-red-500", count: preview.rejected.length, label: "Lignes refusées" },
                    { show: preview.unchangedCount > 0, color: "bg-gray-400", count: preview.unchangedCount, label: "Sans note valide" },
                  ].filter((c) => c.show).map((c, idx, arr) => (
                    <div key={c.label} className="flex items-center">
                      {idx > 0 && <span className="mx-3 h-6 w-px shrink-0 bg-gray-300" />}
                      <div className="flex items-center gap-2">
                        <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${c.color}`} />
                        <div className="flex flex-col">
                          <span className="text-[20px] font-bold leading-none text-[#26313d]">{c.count}</span>
                          <span className="text-[12px] text-[#68798b]">{c.label}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                {(preview.rejected.length > 0 || preview.unchangedCount > 0) && (
                  <p className="mt-2 text-[12px] text-[#68798b]">
                    {[preview.rejected.length > 0 ? "Les lignes refusées ne sont pas importées." : null, preview.unchangedCount > 0 ? "Les cases sans note valide restent inchangées." : null].filter(Boolean).join(" ")}
                  </p>
                )}
              </div>
            )}

            {preview.rejected.length > 0 && (
              <div className="mt-4">
                <p className="text-xs font-bold uppercase text-[#68798b]">Lignes refusées</p>
                <div className="-mx-4 sm:-mx-6 w-[calc(100%+2rem)] sm:w-[calc(100%+3rem)]">
                <table className="data-table mt-2 w-full">
                  <thead>
                    <tr>
                      <th style={{ paddingLeft: "24px" }}>Ligne</th>
                      <th>Matricule</th>
                      <th style={{ paddingRight: "24px" }}>Motif</th>
                    </tr>
                  </thead>
                  <tbody>
                    {preview.rejected.map((r, i) => (
                      <tr key={i}>
                        <td style={{ paddingLeft: "24px" }}>{r.line}</td>
                        <td style={{ whiteSpace: "nowrap", minWidth: "13ch" }}>{r.matricule}</td>
                        <td style={{ paddingRight: "24px" }}>{r.reason}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                </div>
              </div>
            )}

            <div className="mt-6 flex flex-col gap-3 md:flex-row">
              <button
                type="button"
                onClick={applyImport}
                disabled={preview.ready.length === 0}
                className="min-h-11 w-full rounded-lg bg-[#1c3552] px-3 text-sm font-semibold text-white hover:bg-[#162a40] disabled:cursor-not-allowed disabled:opacity-50 md:w-auto"
              >
                {preview.ready.length === 0 ? "Aucune note à importer." : `Remplir la feuille avec les ${preview.ready.length} note${preview.ready.length > 1 ? "s" : ""}`}
              </button>
              <button
                type="button"
                onClick={() => { setSelectedFile(null); setPreview(null); setImportStep("import"); }}
                className="min-h-11 w-full rounded-lg border border-[var(--brand)] bg-white px-3 text-sm font-semibold text-[var(--brand)] hover:bg-[var(--brand)]/5 md:w-auto"
              >
                Choisir un autre fichier
              </button>
            </div>
          </div>
        </div>
      )}

      {importStep === "rejected" && preview && (
        <div className="page-scroll min-h-0 flex-1 px-4 py-4 sm:px-6">
          <div className="mx-auto w-full max-w-[var(--content-max)]">
            <button
              type="button"
              onClick={closeImport}
              className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-[var(--brand)]"
            >
              ← Retour à la feuille
            </button>
            <h2 className="text-lg font-bold text-[#1c3552]">Fichier non accepté</h2>
            <p className="mt-1 text-sm text-[#68798b]">{preview.fileName}</p>

            <div className="mt-4 flex items-start gap-3">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-red-100 text-2xl text-red-600">!</span>
              <div>
                {preview.codeFeuille && preview.codeFeuille !== codeFeuille ? (
                  <>
                    <p className="text-sm font-bold text-[#26313d]">Ce fichier est celui d'une autre feuille.</p>
                    <p className="mt-1 text-sm text-[#68798b]">Il porte le code {preview.codeFeuille}. Cette feuille est {codeFeuille}.</p>
                  </>
                ) : (
                  <p className="text-sm font-bold text-[#26313d]">{preview.fileError}</p>
                )}
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-3 md:flex-row">
              <button
                type="button"
                onClick={downloadTemplate}
                className="min-h-11 w-full rounded-lg bg-[#1c3552] px-3 text-sm font-semibold text-white hover:bg-[#162a40] md:w-auto"
              >
                Télécharger le bon modèle
              </button>
              <button
                type="button"
                onClick={() => { setSelectedFile(null); setPreview(null); setImportStep("import"); }}
                className="min-h-11 w-full rounded-lg border border-[var(--brand)] bg-white px-3 text-sm font-semibold text-[var(--brand)] hover:bg-[var(--brand)]/5 md:w-auto"
              >
                Choisir un autre fichier
              </button>
            </div>
          </div>
        </div>
      )}

      <footer className="page-foot border-t border-[var(--border)] bg-[#eef2f7] px-4 py-3 text-center sm:px-6">
        <p className="foot-note justify-center text-xs text-[#6b7b8c]">
          ENS-06.1 · Aperçu fictif en lecture seule · Aucune écriture
        </p>
      </footer>

      {/* Import modal */}
      {importStep === "import" && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 px-0 md:items-center md:px-6" role="dialog" aria-modal="true">
          <div ref={importDialogRef} className="w-full max-w-[430px] max-h-[90dvh] overflow-y-auto rounded-t-2xl bg-white p-5 shadow-lg md:max-w-[520px] md:rounded-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-[#1c3552]">Importer des notes</h2>
                <p className="mt-1 text-sm text-[#68798b]">{EVAL.code} · {EVAL.evaluation}</p>
              </div>
              <button
                type="button"
                onClick={closeImport}
                aria-label="Fermer"
                className="flex h-11 w-11 items-center justify-center rounded-md text-[#68798b] hover:bg-[#f0f4f8]"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div className="flex gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--brand)] text-sm font-bold text-white">1</span>
                <div className="flex-1">
                  <p className="text-sm font-bold text-[#26313d]">Téléchargez le modèle</p>
                  <p className="mt-1 text-xs text-[#68798b]">Il contient déjà vos {DEMO_STUDENTS.length} étudiants. Remplissez seulement la colonne « note ».</p>
                  <button
                    type="button"
                    onClick={downloadTemplate}
                    className="mt-2 inline-flex items-center gap-2 rounded-lg border border-[var(--brand)] bg-white px-3 py-2 text-sm font-semibold text-[var(--brand)] hover:bg-[var(--brand)]/5"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <line x1="12" y1="5" x2="12" y2="19" />
                      <polyline points="19 12 12 19 5 12" />
                    </svg>
                    Télécharger le modèle (.csv)
                  </button>
                </div>
              </div>

              <div className="flex gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--brand)] text-sm font-bold text-white">2</span>
                <div className="flex-1">
                  <p className="text-sm font-bold text-[#26313d]">Importez le fichier rempli</p>
                  <p className="mt-1 text-xs text-[#68798b]">Le fichier est seulement vérifié, rien n'est enregistré.</p>
                  {!selectedFile && (
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="mt-2 inline-flex items-center gap-2 rounded-lg border border-[var(--brand)] bg-white px-3 py-2 text-sm font-semibold text-[var(--brand)] hover:bg-[var(--brand)]/5"
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <line x1="12" y1="19" x2="12" y2="5" />
                        <polyline points="5 12 12 5 19 12" />
                      </svg>
                      Importer le fichier rempli
                    </button>
                  )}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".csv,text/csv"
                    className="hidden"
                    onChange={handleFileChange}
                  />
                </div>
              </div>

              {selectedFile && (
                <div className="rounded-lg border border-[var(--border)] bg-[#f0f4f8] px-3 py-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-[#26313d]">{selectedFile.name}</p>
                      <p className="text-xs text-[#68798b]">{formatSize(selectedFile.size)} · prêt à vérifier</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => { setSelectedFile(null); if (fileInputRef.current) fileInputRef.current.value = ""; }}
                      className="text-sm font-semibold text-[var(--brand)]"
                    >
                      Changer
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="mt-5 space-y-2">
              <button
                type="button"
                onClick={verifyFile}
                disabled={!selectedFile}
                className={`min-h-11 w-full rounded-lg px-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50 ${selectedFile ? "bg-[#1c3552] hover:bg-[#162a40]" : "bg-[#90a1b2]"}`}
              >
                Vérifier le fichier
              </button>
              <button
                type="button"
                onClick={closeImport}
                className="w-full text-center text-sm font-semibold text-[var(--brand)]"
              >
                Annuler
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Transmit modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-lg bg-white p-5 shadow-lg">
            <h2 className="text-lg font-bold text-[#1c3552]">Transmettre les notes ?</h2>
            <p className="mt-1 text-sm text-[#68798b]">
              {EVAL.code} · {EVAL.evaluation} · {DEMO_STUDENTS.length} étudiants
            </p>
            <p className="mt-3 text-sm text-[#26313d]">
              Après transmission, la saisie est verrouillée. La plateforme valide
              les notes, puis les publie. Les étudiants ne voient rien avant la
              publication.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                disabled={transmitting}
                className="min-h-11 rounded-lg border border-[var(--border)] bg-white px-3 text-sm font-semibold text-[#1c3552] disabled:opacity-50"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={handleTransmit}
                disabled={transmitting}
                className="min-h-11 rounded-lg bg-[#1c3552] px-3 text-sm font-semibold text-white disabled:opacity-50"
              >
                {transmitting ? "Envoi…" : "Transmettre"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Draft modal */}
      {draftModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4"
          onClick={closeDraftModal}
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-lg bg-white p-5 shadow-lg">
            <h2 className="text-lg font-bold text-[#1c3552]">✓ Brouillon enregistré</h2>
            <p className="mt-3 text-sm text-[#26313d]">Vous pouvez encore le modifier.</p>
          </div>
        </div>
      )}

      {/* Replace confirmation modal */}
      {confirmReplaceOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-5 md:px-6" role="dialog" aria-modal="true">
          <div ref={confirmDialogRef} className="w-full max-w-[430px] rounded-lg bg-white p-5 shadow-lg md:max-w-[520px]">
            <h2 className="text-lg font-bold text-[#1c3552]">Remplacer les notes saisies ?</h2>
            <p className="mt-3 text-sm text-[#26313d]">
              {affectedExisting.length} note{affectedExisting.length > 1 ? "s" : ""} déjà saisie{affectedExisting.length > 1 ? "s" : ""} dans cette feuille sera{affectedExisting.length > 1 ? "ont" : ""} remplacée{affectedExisting.length > 1 ? "s" : ""} par celles du fichier : {affectedExisting.map((s) => `${s.lastName} ${s.firstName}`).join(" et ")}.
            </p>
            <div className="mt-4 flex flex-col gap-3 md:flex-row md:justify-end">
              <button
                type="button"
                onClick={() => setConfirmReplaceOpen(false)}
                className="min-h-11 w-full rounded-lg border border-[var(--border)] bg-white px-3 text-sm font-semibold text-[#1c3552] md:w-auto"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={doApplyImport}
                className="min-h-11 w-full rounded-lg bg-[#1c3552] px-3 text-sm font-semibold text-white md:w-auto"
              >
                Remplacer
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
