"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { TableScroller } from "@/components/table-scroller";
import styles from "./teacher-tables.module.css";

type Assignment = {
  id: string;
  modality: "CM" | "TD" | "TP" | "TPE" | string;
  groupCode: string;
  studentCount?: number;
  responsibility?: string;
  course: { code: string; title: string; semester?: string; year?: string };
  academicYear?: string;
  semester?: string;
};

const MODALITIES = ["ALL", "CM", "TD", "TP"] as const;

export function TeacherAssignmentsTable({ assignments }: { assignments: Assignment[] }) {
  const [modality, setModality] = useState<(typeof MODALITIES)[number]>("ALL");
  const filtered = useMemo(
    () => modality === "ALL" ? assignments : assignments.filter((item) => item.modality === modality),
    [assignments, modality],
  );

  return (
    <>
      <header className="page-head border-b border-[var(--border)] bg-white px-4 py-3 sm:px-6">
        <p className="eyebrow">Espace enseignant</p>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="page-title text-xl font-bold">Mes enseignements</h1>
            <p className="muted mt-1 text-sm">Affectations actives attribuées à votre compte.</p>
          </div>
          <label className="flex min-h-11 items-center gap-2 text-sm font-medium text-[#26313d]">
            <span className="sr-only">Filtrer par modalité</span>
            <select
              value={modality}
              onChange={(event) => setModality(event.target.value as (typeof MODALITIES)[number])}
              aria-label="Filtrer par modalité"
              className="min-h-11 rounded-lg border border-[var(--border)] bg-white px-3 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--brand)]"
            >
              <option value="ALL">Toutes les modalités</option>
              <option value="CM">Cours magistral</option>
              <option value="TD">Travaux dirigés</option>
              <option value="TP">Travaux pratiques</option>
            </select>
          </label>
        </div>
      </header>
      <TableScroller
        cols={["12%", "0px", "26%", "26%", "14%", "22%"]}
        className={`flex-1 min-h-0 ${styles.assignmentTable}`}
        ariaLabel="Liste de mes affectations pédagogiques"
        tableClassName="notes-table"
        tableStyle={{ width: "100%", tableLayout: "fixed" }}
        head={
          <tr>
            <th scope="col">Modalité</th>
            <th scope="col" className={`${styles.codeColumn} ${styles.mobileHidden}`}>Code</th>
            <th scope="col">Matière</th>
            <th scope="col">Groupe</th>
            <th scope="col"><span className="lbl-s">Effectif</span><span className="lbl-l">Effectif</span></th>
            <th scope="col">Action</th>
          </tr>
        }
      >
        {filtered.length === 0 ? (
          <tr>
            <td colSpan={6} className={styles.emptyCell}>
              {assignments.length === 0
                ? "Aucune affectation active n’est disponible pour votre compte dans cet environnement."
                : "Aucune affectation pour cette modalité."}
            </td>
          </tr>
        ) : filtered.map((item) => (
          <tr key={item.id}>
            <td className="font-bold">{item.modality}</td>
            <td className={`num ${styles.codeColumn} ${styles.mobileHidden}`}>{item.course.code}</td>
            <td className="col-module">
              <span className="block font-semibold">{item.course.title}</span>
            </td>
            <td>{item.groupCode.replace(/^Groupe\s+/i, "")}</td>
            <td className="num">{item.studentCount}</td>
            <td>
              <Link
                href={`/enseignant/enseignements/${item.id}`}
                className={styles.openLink}
              >
                <span className={styles.openShort}>Voir</span><span className={styles.openLong}>Voir le groupe</span>
              </Link>
            </td>
          </tr>
        ))}
      </TableScroller>
      <footer className="page-foot flex flex-wrap items-center justify-center gap-2 border-t border-[var(--border)] bg-[#eef2f7] px-4 py-3 text-center sm:px-6">
        <p className="foot-note justify-center">Données fictives de développement · Périmètre issu des affectations.</p>
      </footer>
    </>
  );
}

type Student = {
  id: string;
  studentNumber: string;
  firstName: string;
  lastName: string;
  program: string;
  level: string;
};

/** Formation courte affichee : « L2 MPI » pour « FAST — Licence 2 MPI ». */
function formationCourte(student: { program: string; level: string }): string {
  const program = (student.program ?? "").trim();
  const level = (student.level ?? "").trim();
  const apresTiret = /[—–]/.test(program)
    ? program.split(/[—–]/).map((x) => x.trim()).filter(Boolean).pop() ?? ""
    : program;
  const parcours = apresTiret
    .split(/\s+/)
    .filter(Boolean)
    .filter((mot) => !/^(licence|master|doctorat)$/i.test(mot) && !/^\d+$/.test(mot))
    .join(" ");
  let niveau = "";
  const chiffre = level.match(/\d+/)?.[0] ?? "";
  if (/^master/i.test(level)) niveau = `M${chiffre}`;
  else if (/^licence/i.test(level)) niveau = `L${chiffre}`;
  else if (/^[LM]\d+$/i.test(level)) niveau = level.toUpperCase();
  else niveau = level;
  const court = [niveau, parcours].filter(Boolean).join(" ").trim();
  if (court) return court;
  return apresTiret || program;
}

export function TeacherGroupStudentsTable({ assignment, students }: { assignment?: Assignment; students: Student[] }) {
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const hadTyped = useRef(false);
  const normalizedQuery = query.trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("fr");
  const filtered = useMemo(() => {
    if (!normalizedQuery) return students;
    return students.filter((student) => [
      student.studentNumber, student.lastName, student.firstName,
    ].some((value) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("fr").includes(normalizedQuery)));
  }, [students, normalizedQuery]);

  // Fermeture automatique quand la recherche est videe apres saisie.
  // (hadTyped.current memorise qu'une saisie a eu lieu.)
  // eslint-disable-next-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (query !== "") hadTyped.current = true;
    if (searchOpen && query === "" && hadTyped.current) {
      setSearchOpen(false);
      hadTyped.current = false;
    }
  }, [query, searchOpen]);

  function toggleSearch() {
    if (searchOpen) {
      setSearchOpen(false);
      setQuery("");
      hadTyped.current = false;
    } else {
      setSearchOpen(true);
    }
  }

  return (
    <>
      {assignment ? (
        <header className="page-head border-b border-[var(--border)] bg-white px-4 py-3 sm:px-6">
          <div className="flex items-center justify-between gap-3">
            <Link href="/enseignant/enseignements" className="inline-flex min-h-11 items-center text-xs font-semibold text-[var(--brand)] underline underline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--brand)]">← Mes enseignements</Link>
            <button
              type="button"
              onClick={toggleSearch}
              aria-label={searchOpen ? "Fermer la recherche" : "Rechercher un étudiant"}
              aria-expanded={searchOpen}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-[var(--brand)] hover:bg-[var(--brand)]/10"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
            </button>
          </div>
          <p className="eyebrow mt-1">Groupe pédagogique affecté</p>
          <h1 className="page-title mt-1 text-xl font-bold">{assignment.course.title}</h1>
          <p className="muted mt-1 text-sm">{assignment.course.code} · {assignment.groupCode} · {assignment.modality} · {assignment.academicYear ?? ""} / {assignment.semester ?? assignment.course?.semester ?? ""}</p>
          {searchOpen && (
            <label className="mt-3 block">
              <span className="sr-only">Rechercher un étudiant</span>
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Rechercher un étudiant"
                aria-label="Rechercher un étudiant par matricule, nom ou prénom"
                className="lg-input"
                autoFocus
              />
            </label>
          )}
        </header>
      ) : (
        <div className="page-head border-b border-[var(--border)] bg-white px-4 py-3 sm:px-6">
          <label className="block">
            <span className="sr-only">Rechercher un étudiant</span>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Rechercher un étudiant"
              aria-label="Rechercher un étudiant par matricule, nom ou prénom"
              className="lg-input"
            />
          </label>
        </div>
      )}
      <TableScroller
        cols={["21%", "27%", "27%", "25%", "0px"]}
        className={`flex-1 min-h-0 ${styles.studentTable}`}
        ariaLabel="Étudiants du groupe affecté"
        tableClassName="notes-table"
        tableStyle={{ width: "100%", tableLayout: "fixed" }}
        head={
          <tr>
            <th scope="col">Matricule</th>
            <th scope="col" className="col-module">Nom</th>
            <th scope="col" className="col-module">Prénom</th>
            <th scope="col" className="col-module">Formation</th>
            <th scope="col" className={`${styles.levelColumn} ${styles.mobileHidden}`}><span className="lbl-s">Niv.</span><span className="lbl-l">Niveau</span></th>
          </tr>
        }
      >
        {filtered.length === 0 ? (
          <tr>
            <td colSpan={5} className={styles.emptyCell}>
              {students.length === 0 ? "Aucun étudiant inscrit dans ce groupe." : "Aucun étudiant pour cette recherche."}
            </td>
          </tr>
        ) : filtered.map((student) => (
          <tr key={student.id}>
            <td className={styles.matriculeCell}>{student.studentNumber}</td>
            <td className="col-module">{student.lastName}</td>
            <td className="col-module">{student.firstName}</td>
            <td>{formationCourte(student)}</td>
            <td className={`col-module ${styles.levelColumn} ${styles.mobileHidden}`}>{student.level}</td>
          </tr>
        ))}
      </TableScroller>
      <footer className="page-foot flex flex-wrap items-center justify-center gap-2 border-t border-[var(--border)] bg-[#eef2f7] px-4 py-3 text-center sm:px-6">
        <p className="foot-note justify-center">{assignment?.groupCode ?? "Groupe"} · {students.length} étudiant{students.length > 1 ? "s" : ""} · Données fictives de développement.</p>
      </footer>
    </>
  );
}
