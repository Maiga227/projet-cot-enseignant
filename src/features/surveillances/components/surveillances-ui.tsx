"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { TableScroller } from "@/components/table-scroller";
import { UiSelect } from "@/components/ui-select";
import type { SurveillanceView } from "@/features/doctorant/domain/capacites";
import styles from "../surveillances.module.css";

type Presence = "PRESENT" | "ABSENT";

function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("fr");
}

function Highlight({ text, query }: { text: string; query: string }) {
  const q = query.trim();
  if (!q) return <>{text}</>;
  const normText = normalize(text);
  const normQuery = normalize(q);
  const index = normText.indexOf(normQuery);
  if (index < 0 || normText.length !== text.length) return <>{text}</>;
  return (
    <>
      {text.slice(0, index)}
      <mark className={styles.highlight}>{text.slice(index, index + q.length)}</mark>
      {text.slice(index + q.length)}
    </>
  );
}

export function dateFr(iso: string): string {
  const d = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}

function dateCourte(iso: string): { jour: string; annee: string } {
  const d = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(d.getTime())) return { jour: iso, annee: "" };
  return {
    jour: d.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit" }),
    annee: d.toLocaleDateString("fr-FR", { year: "numeric" }),
  };
}

function SearchIcon({ size = 15 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="11" cy="11" r="7" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  );
}

function SearchField({
  query,
  setQuery,
  placeholder,
  ariaLabel,
  inputRef,
}: {
  query: string;
  setQuery: (value: string) => void;
  placeholder: string;
  ariaLabel: string;
  inputRef?: React.RefObject<HTMLInputElement | null>;
}) {
  return (
    <div className={styles.searchWrap}>
      <span className={styles.searchIcon}>
        <SearchIcon />
      </span>
      <input
        ref={inputRef}
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        autoComplete="off"
        className={styles.searchInput}
      />
      {query ? (
        <button
          type="button"
          onClick={() => {
            setQuery("");
            inputRef?.current?.focus();
          }}
          aria-label="Effacer la recherche"
          className={styles.searchClear}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      ) : null}
    </div>
  );
}

/** Liste des surveillances — partagée entre l'Espace doctorant et l'Espace enseignant. */
export function SurveillancesListeView({
  basePath,
  titre,
  sousTitre,
  liste,
  texteVide,
}: {
  basePath: string;
  titre: string;
  sousTitre: string;
  liste: SurveillanceView[];
  texteVide: string;
}) {
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(() => {
    const q = normalize(query.trim());
    if (!q) return liste;
    return liste.filter((s) =>
      [s.intitule, s.ue, s.ueTitre, s.salle, s.date, dateFr(s.date), s.surveillants.join(" ")].some((value) =>
        normalize(value).includes(q),
      ),
    );
  }, [liste, query]);

  const toggleSearch = () => {
    if (searchOpen) {
      setSearchOpen(false);
      setQuery("");
      return;
    }
    setSearchOpen(true);
    window.setTimeout(() => searchInputRef.current?.focus(), 30);
  };

  const closeSearch = () => {
    setSearchOpen(false);
    setQuery("");
  };

  return (
    <>
      <header className={styles.head}>
        <div className={styles.headRow}>
          <div className={styles.headText}>
            <h1 className={styles.title}>{titre}</h1>
            <p className={styles.sub}>{sousTitre}</p>
          </div>
          <button
            type="button"
            onClick={toggleSearch}
            aria-label={searchOpen ? "Fermer la recherche" : "Rechercher une surveillance"}
            aria-expanded={searchOpen}
            className={`${styles.searchToggle} ${searchOpen ? styles.searchToggleActive : ""}`}
          >
            <SearchIcon size={18} />
          </button>
          <div className={styles.searchDesktop}>
            <SearchField
              query={query}
              setQuery={setQuery}
              placeholder="Matière, date ou salle"
              ariaLabel="Rechercher une surveillance par matière, date ou salle"
            />
          </div>
        </div>
        {searchOpen ? (
          <div className={styles.searchMobile}>
            <SearchField
              inputRef={searchInputRef}
              query={query}
              setQuery={setQuery}
              placeholder="Matière, date ou salle"
              ariaLabel="Rechercher une surveillance par matière, date ou salle"
            />
            <button type="button" onClick={closeSearch} aria-label="Fermer la recherche" className={styles.searchClose}>
              ×
            </button>
          </div>
        ) : null}
      </header>

      {liste.length === 0 ? (
        <div className={styles.emptyBox}>
          <p>{texteVide}</p>
        </div>
      ) : (
        <div className={`${styles.tableWrap} ${styles.listWrap}`}>
          <TableScroller
            cols={["20%", "45%", "16%", "19%"]}
            className="flex-1 min-h-0 border-y"
            ariaLabel="Surveillances"
            tableClassName="notes-table"
            head={
              <tr>
                <th scope="col">Date</th>
                <th scope="col">UE / Matière</th>
                <th scope="col">Horaire</th>
                <th scope="col">Action</th>
              </tr>
            }
          >
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={4} className={styles.emptyRow}>
                  Aucune surveillance ne correspond à cette recherche.
                </td>
              </tr>
            ) : filtered.map((s) => {
              const d = dateCourte(s.date);
              return (
                <tr key={s.id}>
                  <td>
                    <span className={styles.dateMain}>{d.jour}</span>
                    <span className={styles.dateYear}>{d.annee}</span>
                  </td>
                  <td>
                    <span className={styles.code}>{s.ue}</span>
                    <span className={styles.intitule}>{s.intitule}</span>
                    <span className={styles.meta}>{s.salle}</span>
                  </td>
                  <td>
                    <span className={styles.timeMain}>{s.debut}</span>
                    <span className={styles.timeEnd}>{s.fin}</span>
                  </td>
                  <td>
                    <Link href={`${basePath}/${encodeURIComponent(s.id)}`} className={styles.openLink}>
                      Ouvrir
                    </Link>
                  </td>
                </tr>
              );
            })}
          </TableScroller>
        </div>
      )}
    </>
  );
}

function SubmitPresenceButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={`${styles.btn} ${styles.btnPrimary}`}>
      {pending ? "Enregistrement…" : "Enregistrer la présence"}
    </button>
  );
}

/** Feuille de présence d'une surveillance — écran à part entière, comme l'appel. */
export function SurveillanceDetailView({
  basePath,
  surv,
  enregistre,
  etudiants,
  incidents,
  ok,
  incidentOk,
  erreur,
  presenceAction,
  incidentAction,
}: {
  basePath: string;
  surv: SurveillanceView;
  enregistre: Record<string, Presence>;
  etudiants: { id: string; matricule: string; nom: string }[];
  incidents: { id: string; texte: string; pieceJointeId: string | null }[];
  ok: boolean;
  incidentOk: boolean;
  erreur: string;
  presenceAction: (formData: FormData) => void | Promise<void>;
  incidentAction: (formData: FormData) => void | Promise<void>;
}) {
  const [statuses, setStatuses] = useState<Record<string, Presence>>(() => {
    const initial: Record<string, Presence> = {};
    for (const e of etudiants) initial[e.id] = enregistre[e.id] ?? "PRESENT";
    return initial;
  });
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [panneau, setPanneau] = useState<"infos" | "incident" | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const presentCount = etudiants.filter((e) => (statuses[e.id] ?? "PRESENT") === "PRESENT").length;
  const absentCount = etudiants.length - presentCount;

  const filtered = useMemo(() => {
    const q = normalize(query.trim());
    if (!q) return etudiants;
    return etudiants.filter((e) =>
      [e.matricule, e.nom].some((value) => normalize(value).includes(q)),
    );
  }, [etudiants, query]);

  useEffect(() => {
    if (!panneau) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPanneau(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [panneau]);

  const toggleSearch = () => {
    if (searchOpen) {
      setSearchOpen(false);
      setQuery("");
      return;
    }
    setSearchOpen(true);
    window.setTimeout(() => searchInputRef.current?.focus(), 30);
  };

  const closeSearch = () => {
    setSearchOpen(false);
    setQuery("");
  };

  const markAllPresent = () => {
    const next: Record<string, Presence> = {};
    for (const e of etudiants) next[e.id] = "PRESENT";
    setStatuses(next);
  };

  const subtitle = `${surv.ue} · ${dateFr(surv.date)} · ${surv.debut}–${surv.fin} · ${surv.salle}`;

  return (
    <>
      <form action={presenceAction} className="flex min-h-0 flex-1 flex-col">
        <header className={styles.head}>
          <div className={styles.headRow}>
            <div className={styles.headText}>
              <Link href={basePath} className={styles.backLink}>
                ← Surveillances
              </Link>
              <h1 className={styles.title}>{surv.intitule}</h1>
              <p className={styles.sub}>{subtitle}</p>
            </div>
            <button
              type="button"
              onClick={toggleSearch}
              aria-label={searchOpen ? "Fermer la recherche" : "Rechercher un étudiant"}
              aria-expanded={searchOpen}
              className={`${styles.searchToggle} ${searchOpen ? styles.searchToggleActive : ""}`}
            >
              <SearchIcon size={18} />
            </button>
            <div className={styles.searchDesktop}>
              <SearchField
                query={query}
                setQuery={setQuery}
                placeholder="Nom ou matricule"
                ariaLabel="Rechercher un étudiant par matricule ou nom"
              />
            </div>
          </div>
          {searchOpen ? (
            <div className={styles.searchMobile}>
              <SearchField
                inputRef={searchInputRef}
                query={query}
                setQuery={setQuery}
                placeholder="Nom ou matricule"
                ariaLabel="Rechercher un étudiant par matricule ou nom"
              />
              <button type="button" onClick={closeSearch} aria-label="Fermer la recherche" className={styles.searchClose}>
                ×
              </button>
            </div>
          ) : null}
        </header>

        <div className={styles.stats} aria-live="polite">
          <div className={styles.statCounts}>
            <span className={styles.statPresent}>{presentCount} présents</span>
            <span className={styles.statAbsent}>{absentCount} absents</span>
          </div>
          <div className={styles.statButtons}>
            <button type="button" className={styles.miniBtn} onClick={() => setPanneau("infos")}>
              Consignes
            </button>
            <button type="button" className={styles.miniBtn} onClick={() => setPanneau("incident")}>
              Incident
            </button>
          </div>
        </div>

        <div className={styles.tableWrap}>
          <TableScroller
            cols={["29%", "33%", "38%"]}
            className="flex-1 min-h-0 border-y"
            ariaLabel="Feuille de présence"
            tableClassName="notes-table"
            head={
              <tr>
                <th scope="col">Matricule</th>
                <th scope="col">Nom</th>
                <th scope="col">Présence</th>
              </tr>
            }
          >
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={3} className={styles.emptyRow}>
                  Aucun étudiant ne correspond à cette recherche.
                </td>
              </tr>
            ) : filtered.map((e) => {
              const value = statuses[e.id] ?? "PRESENT";
              return (
                <tr key={e.id}>
                  <td className={styles.cellMatricule}>
                    <Highlight text={e.matricule} query={query} />
                  </td>
                  <td className={styles.cellNom}>
                    <Highlight text={e.nom} query={query} />
                  </td>
                  <td className={styles.cellPresence}>
                    <span className={styles.presenceWrap}>
                      <UiSelect
                        name={`presence_${e.id}`}
                        value={value}
                        onChange={(next) =>
                          setStatuses((previous) => ({
                            ...previous,
                            [e.id]: next === "ABSENT" ? "ABSENT" : "PRESENT",
                          }))
                        }
                        ariaLabel={`Présence de ${e.nom}`}
                        options={[
                          { value: "PRESENT", label: "Présent" },
                          { value: "ABSENT", label: "Absent" },
                        ]}
                      />
                    </span>
                  </td>
                </tr>
              );
            })}
          </TableScroller>
        </div>

        {erreur ? (
          <div className={`${styles.result} ${styles.resultError}`} role="alert">
            <span>{erreur}</span>
          </div>
        ) : ok ? (
          <div className={styles.result} role="status">
            <span>Feuille de présence enregistrée.</span>
          </div>
        ) : incidentOk ? (
          <div className={styles.result} role="status">
            <span>Incident signalé à l&apos;administration.</span>
          </div>
        ) : null}

        <div className={styles.actions}>
          <SubmitPresenceButton />
          <button type="button" onClick={markAllPresent} className={`${styles.btn} ${styles.btnOutline}`}>
            Tout marquer présent
          </button>
        </div>
      </form>

      {panneau === "infos" ? (
        <div
          className={styles.overlay}
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setPanneau(null);
          }}
        >
          <div className={styles.dialog} role="dialog" aria-modal="true" aria-label="Consignes de la surveillance">
            <div className={styles.dialogHead}>
              <h2 className={styles.dialogTitle}>Consignes &amp; séance</h2>
              <button type="button" className={styles.dialogClose} onClick={() => setPanneau(null)} aria-label="Fermer">
                ×
              </button>
            </div>
            <div className={styles.dialogBody}>
              <dl>
                {[
                  ["Date", dateFr(surv.date)],
                  ["Horaire", `${surv.debut} – ${surv.fin}`],
                  ["Salle", surv.salle],
                  ["Effectif attendu", `${surv.effectif} étudiants`],
                  ["Surveillants", surv.surveillants.join(", ")],
                ].map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
              <h3 className={styles.sectionTitle}>Consignes</h3>
              <p className={styles.consigneText}>{surv.consignes}</p>
            </div>
          </div>
        </div>
      ) : null}

      {panneau === "incident" ? (
        <div
          className={styles.overlay}
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setPanneau(null);
          }}
        >
          <div className={styles.dialog} role="dialog" aria-modal="true" aria-label="Signaler un incident">
            <div className={styles.dialogHead}>
              <h2 className={styles.dialogTitle}>Signaler un incident</h2>
              <button type="button" className={styles.dialogClose} onClick={() => setPanneau(null)} aria-label="Fermer">
                ×
              </button>
            </div>
            <div className={styles.dialogBody}>
              <form action={incidentAction}>
                <label htmlFor="incident-texte" className={`${styles.fieldLabel} ${styles.fieldLabelFirst}`}>
                  Description de l&apos;incident
                </label>
                <textarea
                  id="incident-texte"
                  name="texte"
                  rows={3}
                  required
                  className={styles.fieldTextarea}
                />
                <label htmlFor="incident-piece" className={styles.fieldLabel}>
                  Pièce jointe (PDF ou image, 10 Mo max — facultatif)
                </label>
                <input
                  id="incident-piece"
                  type="file"
                  name="piece"
                  accept=".pdf,.png,.jpg,.jpeg"
                  className={styles.fieldInput}
                />
                <button type="submit" className={styles.submitBtn}>
                  Signaler
                </button>
              </form>
              {incidents.length > 0 ? (
                <>
                  <h3 className={styles.sectionTitle}>Incidents signalés</h3>
                  <ul className={styles.incidentList} aria-label="Incidents signalés">
                    {incidents.map((i) => (
                      <li key={i.id} className={styles.incidentItem}>
                        {i.texte}
                        {i.pieceJointeId ? (
                          <a
                            href={`/api/v1/fichiers/${encodeURIComponent(i.pieceJointeId)}/contenu`}
                            className={styles.incidentLink}
                          >
                            Pièce jointe
                          </a>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
