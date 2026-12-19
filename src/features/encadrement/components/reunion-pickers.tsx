"use client";

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";
import styles from "@/app/enseignant/encadrement/encadrement.module.css";
import { aujourdhuiIso, formatDateCourte, formatDateLongue } from "../domain/format";
import { estHeureValide } from "../domain/validation";
import { IconBack, IconCalendar, IconCheck, IconChevronDown, IconChevronRight, IconClock, IconRoom, IconVideo } from "./icons";

const MOIS_LONGS = [
  "janvier",
  "février",
  "mars",
  "avril",
  "mai",
  "juin",
  "juillet",
  "août",
  "septembre",
  "octobre",
  "novembre",
  "décembre",
];
const JOURS_SEM = ["L", "M", "M", "J", "V", "S", "D"];
const HEURES = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0"));
const MINUTES = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, "0"));

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

type JourParts = { y: number; m: number; d: number };

function parseIso(iso: string): JourParts | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return null;
  return { y: Number(m[1]), m: Number(m[2]) - 1, d: Number(m[3]) };
}

function isoDe(y: number, m: number, d: number): string {
  return `${y}-${pad2(m + 1)}-${pad2(d)}`;
}

function moisDe(iso: string): { y: number; m: number } {
  const p = parseIso(iso) ?? parseIso(aujourdhuiIso());
  return p ? { y: p.y, m: p.m } : { y: new Date().getFullYear(), m: new Date().getMonth() };
}

function normaliserTexte(v: string): string {
  return v
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

/*
 * Panneau déroulant ancré à un champ.
 * - Rendu dans un portail : il n'est jamais coupé par un conteneur défilant.
 * - Positionné sous le champ ; s'il n'y a pas la place, il passe au-dessus.
 * - Hauteur limitée à l'espace disponible : le contenu défile à l'intérieur.
 */
type PanelPos = { left: number; top: number; width: number; maxHeight: number };

function AnchoredPanel({
  anchorRef,
  returnFocusRef,
  onClose,
  children,
  width,
  minWidth,
  maxWidth = 460,
  matchAnchor = false,
  label,
  autoFocus = true,
}: {
  anchorRef: RefObject<HTMLElement | null>;
  returnFocusRef?: RefObject<HTMLElement | null>;
  onClose: () => void;
  children: ReactNode;
  width?: number;
  minWidth?: number;
  maxWidth?: number;
  matchAnchor?: boolean;
  label: string;
  autoFocus?: boolean;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<PanelPos | null>(null);

  const calculer = useCallback(() => {
    const anchor = anchorRef.current;
    const panel = panelRef.current;
    if (!anchor || !panel) return;
    const marge = 8;
    const gap = 6;
    const rect = anchor.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const largeurSouhaitee = width ?? (matchAnchor ? rect.width : Math.max(panel.offsetWidth, minWidth ?? 220));
    const w = Math.min(Math.max(largeurSouhaitee, minWidth ?? 0), maxWidth, vw - marge * 2);
    const left = Math.max(marge, Math.min(rect.left, vw - w - marge));
    panel.style.width = `${w}px`;
    const naturel = panel.offsetHeight;
    const dessous = vh - rect.bottom - gap - marge;
    const dessus = rect.top - gap - marge;
    let versBas = true;
    if (naturel <= dessous) versBas = true;
    else if (naturel <= dessus) versBas = false;
    else versBas = dessous >= dessus;
    const espace = Math.max(96, versBas ? dessous : dessus);
    const maxHeight = Math.min(Math.max(naturel, 96), espace);
    const hauteur = Math.min(naturel, maxHeight);
    const top = versBas ? rect.bottom + gap : Math.max(marge, rect.top - gap - hauteur);
    setPos({ left, top, width: w, maxHeight });
  }, [anchorRef, matchAnchor, maxWidth, minWidth, width]);

  useLayoutEffect(() => {
    calculer();
  }, [calculer]);

  useEffect(() => {
    if (!autoFocus) return;
    panelRef.current?.focus({ preventScroll: true });
  }, [autoFocus]);

  useEffect(() => {
    const surClic = (event: PointerEvent) => {
      const cible = event.target as Node;
      if (panelRef.current?.contains(cible)) return;
      if (anchorRef.current?.contains(cible)) return;
      onClose();
    };
    const surTouche = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        onClose();
        (returnFocusRef ?? anchorRef).current?.focus({ preventScroll: true });
      }
    };
    const surResize = () => onClose();
    const surScroll = (event: Event) => {
      if (panelRef.current?.contains(event.target as Node)) return;
      onClose();
    };
    document.addEventListener("pointerdown", surClic, true);
    document.addEventListener("keydown", surTouche);
    window.addEventListener("resize", surResize);
    document.addEventListener("scroll", surScroll, true);
    return () => {
      document.removeEventListener("pointerdown", surClic, true);
      document.removeEventListener("keydown", surTouche);
      window.removeEventListener("resize", surResize);
      document.removeEventListener("scroll", surScroll, true);
    };
  }, [anchorRef, onClose, returnFocusRef]);

  const surTouchePanel = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "Tab") return;
    const panel = panelRef.current;
    if (!panel) return;
    const noeuds = Array.from(
      panel.querySelectorAll<HTMLElement>(
        'button:not(:disabled), [href], input:not(:disabled), [tabindex]:not([tabindex="-1"])',
      ),
    ).filter((el) => el.offsetParent !== null);
    if (noeuds.length === 0) return;
    const premier = noeuds[0];
    const dernier = noeuds[noeuds.length - 1];
    if (event.shiftKey && document.activeElement === premier) {
      event.preventDefault();
      dernier.focus();
    } else if (!event.shiftKey && document.activeElement === dernier) {
      event.preventDefault();
      premier.focus();
    }
  };

  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      ref={panelRef}
      role="dialog"
      aria-label={label}
      tabIndex={-1}
      onKeyDown={surTouchePanel}
      className={styles.popPanel}
      style={{
        left: pos?.left ?? 0,
        top: pos?.top ?? 0,
        width: pos?.width ?? width ?? minWidth ?? 260,
        maxHeight: pos?.maxHeight,
        visibility: pos ? "visible" : "hidden",
      }}
    >
      {children}
    </div>,
    document.body,
  );
}

/* =====================================================================
   Sélecteur de date (calendrier compact)
   ===================================================================== */
export function DateField({
  id,
  value,
  minDate,
  onChange,
  error,
  errorId,
  required,
}: {
  id: string;
  value: string;
  minDate: string;
  onChange: (valeur: string) => void;
  error?: string;
  errorId?: string;
  required?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const today = minDate || aujourdhuiIso();
  const [view, setView] = useState(() => moisDe(value || today));

  const ouvrir = () => {
    setView(moisDe(value || today));
    setOpen(true);
  };

  const fermer = useCallback(() => setOpen(false), []);

  const minParts = parseIso(today);
  const avantMin = minParts
    ? view.y < minParts.y || (view.y === minParts.y && view.m <= minParts.m)
    : false;

  const premierJour = new Date(Date.UTC(view.y, view.m, 1)).getUTCDay();
  const decalage = (premierJour + 6) % 7;
  const nbJours = new Date(Date.UTC(view.y, view.m + 1, 0)).getUTCDate();
  const moisLabel = `${MOIS_LONGS[view.m].charAt(0).toUpperCase()}${MOIS_LONGS[view.m].slice(1)} ${view.y}`;
  const affichage = value && parseIso(value) ? `${formatDateCourte(value)} ${parseIso(value)?.y}` : "";

  return (
    <>
      <button
        type="button"
        id={id}
        ref={triggerRef}
        className={`${styles.pickerBtn} ${error ? styles.inputError : ""} ${open ? styles.pickerBtnOpen : ""}`}
        onClick={() => (open ? setOpen(false) : ouvrir())}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        aria-required={required || undefined}
      >
        <IconCalendar size={18} className={styles.pickerIcon} />
        <span className={`${styles.pickerValue} ${affichage ? "" : styles.pickerPlaceholder}`}>
          {affichage || "Choisir une date"}
        </span>
        <IconChevronDown size={16} className={`${styles.pickerChevron} ${open ? styles.pickerChevronOpen : ""}`} />
      </button>

      {open && (
        <AnchoredPanel anchorRef={triggerRef} onClose={fermer} width={300} label="Choisir une date">
          <div className={styles.calHead}>
            <button
              type="button"
              className={styles.calNav}
              onClick={() => setView((v) => (v.m === 0 ? { y: v.y - 1, m: 11 } : { y: v.y, m: v.m - 1 }))}
              disabled={avantMin}
              aria-label="Mois précédent"
            >
              <IconBack size={18} />
            </button>
            <span className={styles.calMonth} aria-live="polite">
              {moisLabel}
            </span>
            <button
              type="button"
              className={styles.calNav}
              onClick={() => setView((v) => (v.m === 11 ? { y: v.y + 1, m: 0 } : { y: v.y, m: v.m + 1 }))}
              aria-label="Mois suivant"
            >
              <IconChevronRight size={18} />
            </button>
          </div>
          <div className={styles.calGrid}>
            {JOURS_SEM.map((jour, index) => (
              <span key={`j-${index}`} className={styles.calDow} aria-hidden="true">
                {jour}
              </span>
            ))}
            {Array.from({ length: decalage }).map((_, index) => (
              <span key={`vide-${index}`} aria-hidden="true" />
            ))}
            {Array.from({ length: nbJours }, (_, index) => index + 1).map((jour) => {
              const iso = isoDe(view.y, view.m, jour);
              const desactive = Boolean(minDate) && iso < minDate;
              const choisi = iso === value;
              const estAujourdhui = iso === today;
              return (
                <button
                  key={jour}
                  type="button"
                  className={`${styles.calDay} ${choisi ? styles.calDaySelected : ""} ${
                    estAujourdhui ? styles.calDayToday : ""
                  }`}
                  disabled={desactive}
                  aria-pressed={choisi}
                  aria-label={`${formatDateLongue(iso)} ${view.y}`}
                  onClick={() => {
                    onChange(iso);
                    setOpen(false);
                    triggerRef.current?.focus({ preventScroll: true });
                  }}
                >
                  {jour}
                </button>
              );
            })}
          </div>
        </AnchoredPanel>
      )}
    </>
  );
}

/* =====================================================================
   Sélecteur d'heure (heures et minutes défilantes)
   ===================================================================== */
function TimeColumn({
  label,
  items,
  selected,
  onSelect,
}: {
  label: string;
  items: string[];
  selected: string;
  onSelect: (valeur: string) => void;
}) {
  const listRef = useRef<HTMLDivElement>(null);
  const listId = useId();

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const sel = list.querySelector<HTMLElement>('[aria-selected="true"]');
    if (!sel) return;
    list.scrollTop = Math.max(0, sel.offsetTop - list.clientHeight / 2 + sel.offsetHeight / 2);
  }, []);

  return (
    <div className={styles.timeCol}>
      <span className={styles.timeColHead} id={listId}>
        {label}
      </span>
      <div
        ref={listRef}
        className={styles.timeList}
        role="listbox"
        aria-labelledby={listId}
        tabIndex={-1}
      >
        {items.map((item) => (
          <button
            key={item}
            type="button"
            role="option"
            aria-selected={selected === item}
            className={`${styles.timeOpt} ${selected === item ? styles.timeOptSelected : ""}`}
            onClick={() => onSelect(item)}
          >
            {item}
          </button>
        ))}
      </div>
    </div>
  );
}

export function TimeField({
  id,
  value,
  onChange,
  error,
  errorId,
  required,
  label,
}: {
  id: string;
  value: string;
  onChange: (valeur: string) => void;
  error?: string;
  errorId?: string;
  required?: boolean;
  label: string;
}) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [heures, minutes] = value && estHeureValide(value) ? value.split(":") : ["", ""];

  const fermer = useCallback(() => setOpen(false), []);

  return (
    <>
      <button
        type="button"
        id={id}
        ref={triggerRef}
        className={`${styles.pickerBtn} ${error ? styles.inputError : ""} ${open ? styles.pickerBtnOpen : ""}`}
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        aria-required={required || undefined}
      >
        <IconClock size={18} className={styles.pickerIcon} />
        <span className={`${styles.pickerValue} ${value ? styles.pickerTimeValue : styles.pickerPlaceholder}`}>
          {value || "--:--"}
        </span>
        <IconChevronDown size={16} className={`${styles.pickerChevron} ${open ? styles.pickerChevronOpen : ""}`} />
      </button>

      {open && (
        <AnchoredPanel anchorRef={triggerRef} onClose={fermer} width={216} label={`Choisir ${label.toLowerCase()}`}>
          <div className={styles.timeCols}>
            <TimeColumn
              label="Heures"
              items={HEURES}
              selected={heures}
              onSelect={(h) => onChange(`${h}:${minutes || "00"}`)}
            />
            <TimeColumn
              label="Minutes"
              items={MINUTES}
              selected={minutes}
              onSelect={(mn) => onChange(`${heures || "09"}:${mn}`)}
            />
          </div>
        </AnchoredPanel>
      )}
    </>
  );
}

/* =====================================================================
   Sélecteur de lieu (salle libre ou visioconférence)
   ===================================================================== */
export function LieuField({
  id,
  value,
  onChange,
  salles,
  hint,
  hintId,
  error,
  errorId,
  required,
}: {
  id: string;
  value: string;
  onChange: (valeur: string) => void;
  salles: { libelle: string; type: "salle" | "visio"; disponible: boolean }[];
  hint: string;
  hintId?: string;
  error?: string;
  errorId?: string;
  required?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const wrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();

  const options =
    salles.length > 0 ? salles : [{ libelle: "Visioconférence", type: "visio" as const, disponible: true }];
  const q = normaliserTexte(query);
  const filtered = q ? options.filter((o) => normaliserTexte(o.libelle).includes(q)) : options;

  const fermer = useCallback(() => setOpen(false), []);
  const ouvrir = () => {
    setQuery("");
    setOpen(true);
  };

  return (
    <>
      <div ref={wrapRef} className={styles.lieuWrap}>
        <input
          ref={inputRef}
          id={id}
          className={`${styles.input} ${styles.lieuInput} ${error ? styles.inputError : ""}`}
          value={value}
          onChange={(event) => {
            onChange(event.target.value);
            setQuery(event.target.value);
            if (!open) setOpen(true);
          }}
          onFocus={() => {
            if (!open) ouvrir();
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") {
              event.preventDefault();
              if (!open) ouvrir();
            }
          }}
          placeholder="Salle ou visioconférence"
          autoComplete="off"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : hintId}
          aria-required={required || undefined}
        />
        <button
          type="button"
          className={styles.lieuToggle}
          onClick={() => {
            if (open) setOpen(false);
            else {
              ouvrir();
              inputRef.current?.focus({ preventScroll: true });
            }
          }}
          aria-label={open ? "Fermer la liste des lieux" : "Afficher les lieux disponibles"}
          aria-expanded={open}
          aria-controls={listId}
          tabIndex={-1}
        >
          <IconChevronDown size={16} className={`${styles.pickerChevron} ${open ? styles.pickerChevronOpen : ""}`} />
        </button>
      </div>

      {open && (
        <AnchoredPanel
          anchorRef={wrapRef}
          returnFocusRef={inputRef}
          onClose={fermer}
          matchAnchor
          minWidth={240}
          maxWidth={480}
          label="Lieux disponibles"
          autoFocus={false}
        >
          {filtered.length === 0 ? (
            <p className={styles.lieuEmpty}>Aucun lieu ne correspond.</p>
          ) : (
            <div id={listId} className={styles.lieuList} role="listbox" aria-label="Lieux">
              {filtered.map((option) => {
                const choisi = option.libelle === value;
                return (
                  <button
                    key={option.libelle}
                    type="button"
                    role="option"
                    aria-selected={choisi}
                    aria-disabled={!option.disponible || undefined}
                    disabled={!option.disponible}
                    className={`${styles.lieuOpt} ${choisi ? styles.lieuOptSelected : ""}`}
                    onClick={() => {
                      onChange(option.libelle);
                      setOpen(false);
                      inputRef.current?.focus({ preventScroll: true });
                    }}
                  >
                    <span className={styles.lieuOptIcon} aria-hidden="true">
                      {option.type === "visio" ? <IconVideo size={18} /> : <IconRoom size={18} />}
                    </span>
                    <span className={styles.lieuOptLabel}>{option.libelle}</span>
                    {!option.disponible ? (
                      <span className={styles.lieuOptTag}>Occupée</span>
                    ) : choisi ? (
                      <IconCheck size={16} className={styles.lieuOptCheck} />
                    ) : null}
                  </button>
                );
              })}
            </div>
          )}
        </AnchoredPanel>
      )}

      <p id={hintId} className={styles.hintText}>
        {hint}
      </p>
    </>
  );
}
