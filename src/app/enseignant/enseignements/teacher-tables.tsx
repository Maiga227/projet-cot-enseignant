"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { TableScroller } from "@/components/table-scroller";
import styles from "./teacher-tables.module.css";

type Assignment = {
  id: string;
  modality: "CM" | "TD" | "TP" | "TPE" | string;
  groupCode: string;
  studentCount: number;
  responsibility: string;
  course: { code: string; title: string };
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
              <option value="CM">CM</option>
              <option value="TD">TD</option>
              <option value="TP">TP</option>
            </select>
          </label>
        </div>
      </header>
      <TableScroller
        cols={["18%", "0px", "38%", "17%", "12%", "15%"]}
        className={`flex-1 min-h-0 ${styles.assignmentTable}`}
        ariaLabel="Liste de mes affectations pédagogiques"
        tableClassName="notes-table"
        tableStyle={{ width: "100%", tableLayout: "fixed" }}
        head={
          <tr>
            <th scope="col">Modalité</th>
            <th scope="col" className={styles.codeColumn}>Code</th>
            <th scope="col" className="col-module">Matière</th>
            <th scope="col">Groupe</th>
            <th scope="col"><span className="lbl-s">Étud.</span><span className="lbl-l">Étudiants</span></th>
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
            <td><span className="badge badge-grey">{item.modality}</span></td>
            <td className={`num ${styles.codeColumn}`}>{item.course.code}</td>
            <td className="col-module">
              <span className="block font-semibold">{item.course.title}</span>
              <span className="mt-1 block text-xs text-[#68798b]">{item.responsibility.replaceAll("_", " ")}</span>
            </td>
            <td className="col-module">{item.groupCode}</td>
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
      <footer className="page-foot flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] bg-[#eef2f7] px-4 py-3 sm:px-6">
        <p className="foot-note">Données fictives de développement · Périmètre issu des affectations.</p>
        <p className="text-xs font-semibold tabular-nums text-[#536579]">{filtered.length} affectation(s) sur {assignments.length}</p>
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

export function TeacherGroupStudentsTable({ students }: { students: Student[] }) {
  const [query, setQuery] = useState("");
  const normalizedQuery = query.trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("fr");
  const filtered = useMemo(() => {
    if (!normalizedQuery) return students;
    return students.filter((student) => [
      student.studentNumber, student.lastName, student.firstName,
    ].some((value) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("fr").includes(normalizedQuery)));
  }, [students, normalizedQuery]);

  return (
    <>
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
      <TableScroller
        cols={["24%", "20%", "20%", "36%", "0px"]}
        className={`flex-1 min-h-0 ${styles.studentTable}`}
        ariaLabel="Étudiants du groupe affecté"
        tableClassName="notes-table"
        tableStyle={{ width: "100%", tableLayout: "fixed" }}
        head={
          <tr>
            <th scope="col"><span className="lbl-s">Mat.</span><span className="lbl-l">Matricule</span></th>
            <th scope="col" className="col-module">Nom</th>
            <th scope="col" className="col-module">Prénom</th>
            <th scope="col" className="col-module">Formation</th>
            <th scope="col" className={styles.levelColumn}><span className="lbl-s">Niv.</span><span className="lbl-l">Niveau</span></th>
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
            <td className="num">{student.studentNumber}</td>
            <td className="col-module">{student.lastName}</td>
            <td className="col-module">{student.firstName}</td>
            <td className="col-module">{student.program}</td>
            <td className={`col-module ${styles.levelColumn}`}>{student.level}</td>
          </tr>
        ))}
      </TableScroller>
      <footer className="page-foot flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] bg-[#eef2f7] px-4 py-3 sm:px-6">
        <p className="foot-note">Liste limitée à votre session, votre affectation et la permission STUDENT_LIST_READ.</p>
        <p className="text-xs font-semibold tabular-nums text-[#536579]">{filtered.length} sur {students.length} étudiant(s)</p>
      </footer>
    </>
  );
}
