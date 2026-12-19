"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import styles from "@/app/enseignant/encadrement/encadrement.module.css";
import { api } from "../api/client";
import { aujourdhuiIso, formatDateCourte } from "../domain/format";
import {
  ORDRE_DU_JOUR_MAX,
  estHeureValide,
  validateReunion,
  type ReunionChamps,
} from "../domain/validation";
import { OfflineBanner, TeacherFooter } from "./ui";

type Conflit = {
  type?: string;
  message?: string;
  date?: string;
  debut?: string;
  fin?: string;
  libelle?: string;
  salle?: string;
};

function nouvelIdentifiant(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `idem-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function ReunionForm({
  encadrement,
}: {
  encadrement: { id: string; nomComplet: string; niveauLabel: string };
}) {
  const router = useRouter();
  const [date, setDate] = useState("");
  const [debut, setDebut] = useState("");
  const [fin, setFin] = useState("");
  const [lieu, setLieu] = useState("");
  const [ordreDuJour, setOrdreDuJour] = useState("");
  const [errors, setErrors] = useState<Partial<Record<keyof ReunionChamps, string>>>({});
  const [conflict, setConflict] = useState<Conflit | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [minDate, setMinDate] = useState("");
  const [salles, setSalles] = useState<
    { libelle: string; type: "salle" | "visio"; disponible: boolean }[]
  >([]);
  const [confirmLeave, setConfirmLeave] = useState(false);

  const idemRef = useRef<{ signature: string; key: string } | null>(null);
  const retourHref = `/enseignant/encadres/${encodeURIComponent(encadrement.id)}`;

  useEffect(() => {
    setMinDate(aujourdhuiIso());
  }, []);

  // Suggestions de salles libres sur le créneau choisi.
  useEffect(() => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !estHeureValide(debut) || !estHeureValide(fin) || fin <= debut) {
      setSalles([]);
      return;
    }
    let annule = false;
    const timer = setTimeout(async () => {
      const res = await api.salles(date, debut, fin);
      if (annule) return;
      if (res.ok) setSalles(res.data.donnees);
      else setSalles([]);
    }, 250);
    return () => {
      annule = true;
      clearTimeout(timer);
    };
  }, [date, debut, fin]);

  const dirty = useMemo(
    () => Boolean(date || debut || fin || lieu || ordreDuJour),
    [date, debut, fin, lieu, ordreDuJour],
  );

  // Quitter la page avec une saisie en cours demande confirmation.
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  const sallesLibres = salles.filter((s) => s.disponible && s.type === "salle").map((s) => s.libelle);

  const clearError = (champ: keyof ReunionChamps) => {
    setErrors((prev) => {
      if (!prev[champ]) return prev;
      const next = { ...prev };
      delete next[champ];
      return next;
    });
    setConflict(null);
    setServerError(null);
  };

  const annuler = () => {
    if (dirty) setConfirmLeave(true);
    else router.push(retourHref);
  };

  const soumettre = async (event: React.FormEvent) => {
    event.preventDefault();
    setConflict(null);
    setServerError(null);
    const champs: ReunionChamps = { date, debut, fin, lieu, ordreDuJour };
    const validation = validateReunion(champs, new Date());
    if (!validation.ok) {
      setErrors(validation.erreurs);
      return;
    }
    setErrors({});
    setSending(true);

    const signature = JSON.stringify(champs);
    if (!idemRef.current || idemRef.current.signature !== signature) {
      idemRef.current = { signature, key: nouvelIdentifiant() };
    }

    const res = await api.creerReunion(
      encadrement.id,
      {
        date: validation.value.date,
        debut: validation.value.debut,
        fin: validation.value.fin,
        lieu: validation.value.lieuLibelle,
        ordre_du_jour: validation.value.ordreDuJour,
      },
      idemRef.current.key,
    );
    setSending(false);

    if (res.ok) {
      router.push(`${retourHref}?toast=invitation`);
      return;
    }
    if (res.status === 409 && res.code === "CONFLIT_HORAIRE") {
      const c = res.details?.conflit as Conflit | undefined;
      setConflict(c && c.message ? c : { message: res.message });
      return;
    }
    if (res.status === 422 && res.details?.champs) {
      setErrors(res.details.champs as Partial<Record<keyof ReunionChamps, string>>);
      return;
    }
    if (res.status === 401) {
      setServerError("Session expirée. Reconnectez-vous pour continuer.");
      return;
    }
    setServerError(res.message);
  };

  return (
    <section className={`page ${styles.root}`}>
      <OfflineBanner />
      <div className={styles.s3Scroll}>
        <div className={styles.s3Inner}>
          <Link
            href={retourHref}
            className={styles.linkBack}
            onClick={(event) => {
              if (dirty) {
                event.preventDefault();
                setConfirmLeave(true);
              }
            }}
          >
            <span aria-hidden="true" style={{ marginRight: 4 }}>
              ‹
            </span>{" "}
            Espace d&apos;encadrement
          </Link>
          <h1 className={styles.formTitle}>Planifier une réunion</h1>
          <p className={styles.formSubtitle}>
            Envoyé à l&apos;encadré, qui confirme. La réunion apparaît ensuite dans votre emploi du temps.
          </p>

          {conflict && (
            <div className={styles.conflictBanner} role="alert">
              <span aria-hidden="true" style={{ fontWeight: 700 }}>
                !
              </span>
              <div>
                <strong>Conflit d&apos;horaire.</strong> {conflict.message}
                {conflict.date && conflict.debut && conflict.fin && (
                  <span style={{ display: "block", marginTop: 4 }}>
                    Créneau en conflit : {formatDateCourte(conflict.date)} · {conflict.debut}–{conflict.fin}
                    {conflict.libelle ? ` · ${conflict.libelle}` : ""}
                    {conflict.salle ? ` · ${conflict.salle}` : ""}
                  </span>
                )}
              </div>
            </div>
          )}

          {serverError && (
            <div className={styles.conflictBanner} role="alert">
              <span>{serverError}</span>
            </div>
          )}

          <form className={styles.formGrid} onSubmit={(e) => void soumettre(e)} noValidate>
            <div className={styles.field}>
              <label className={styles.label} htmlFor="reunion-encadre">
                Encadré
              </label>
              <input
                id="reunion-encadre"
                className={`${styles.input} ${styles.inputReadonly}`}
                value={`${encadrement.nomComplet} · ${encadrement.niveauLabel}`}
                readOnly
                aria-readonly="true"
              />
            </div>

            <div className={styles.dateDebutFinRow}>
              <div className={styles.field}>
                <label className={styles.label} htmlFor="reunion-date">
                  Date
                </label>
                <input
                  id="reunion-date"
                  type="date"
                  className={`${styles.input} ${errors.date ? styles.inputError : ""}`}
                  value={date}
                  min={minDate || undefined}
                  onChange={(event) => {
                    setDate(event.target.value);
                    clearError("date");
                  }}
                  aria-invalid={Boolean(errors.date)}
                  aria-describedby={errors.date ? "reunion-date-err" : undefined}
                  required
                />
                {errors.date && (
                  <p id="reunion-date-err" className={styles.errorText}>
                    {errors.date}
                  </p>
                )}
              </div>

              <div className={styles.fieldRow}>
                <div className={styles.field}>
                  <label className={styles.label} htmlFor="reunion-debut">
                    Début
                  </label>
                  <input
                    id="reunion-debut"
                    type="time"
                    className={`${styles.input} ${errors.debut ? styles.inputError : ""}`}
                    value={debut}
                    onChange={(event) => {
                      setDebut(event.target.value);
                      clearError("debut");
                      clearError("fin");
                    }}
                    aria-invalid={Boolean(errors.debut)}
                    aria-describedby={errors.debut ? "reunion-debut-err" : undefined}
                    required
                  />
                  {errors.debut && (
                    <p id="reunion-debut-err" className={styles.errorText}>
                      {errors.debut}
                    </p>
                  )}
                </div>
                <div className={styles.field}>
                  <label className={styles.label} htmlFor="reunion-fin">
                    Fin
                  </label>
                  <input
                    id="reunion-fin"
                    type="time"
                    className={`${styles.input} ${errors.fin ? styles.inputError : ""}`}
                    value={fin}
                    onChange={(event) => {
                      setFin(event.target.value);
                      clearError("fin");
                    }}
                    aria-invalid={Boolean(errors.fin)}
                    aria-describedby={errors.fin ? "reunion-fin-err" : undefined}
                    required
                  />
                  {errors.fin && (
                    <p id="reunion-fin-err" className={styles.errorText}>
                      {errors.fin}
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className={styles.field}>
              <label className={styles.label} htmlFor="reunion-lieu">
                Lieu
              </label>
              <input
                id="reunion-lieu"
                className={`${styles.input} ${errors.lieu ? styles.inputError : ""}`}
                value={lieu}
                onChange={(event) => {
                  setLieu(event.target.value);
                  clearError("lieu");
                }}
                placeholder="Salle ou visioconférence"
                list="reunion-salles"
                aria-invalid={Boolean(errors.lieu)}
                aria-describedby={errors.lieu ? "reunion-lieu-err" : "reunion-lieu-hint"}
                autoComplete="off"
                required
              />
              <datalist id="reunion-salles">
                {salles.filter((s) => s.disponible).map((s) => (
                  <option key={s.libelle} value={s.libelle} />
                ))}
              </datalist>
              <p id="reunion-lieu-hint" className={styles.hintText}>
                {sallesLibres.length > 0
                  ? `Salles libres sur ce créneau : ${sallesLibres.join(", ")}.`
                  : "Indiquez une salle ou une visioconférence."}
              </p>
              {errors.lieu && (
                <p id="reunion-lieu-err" className={styles.errorText}>
                  {errors.lieu}
                </p>
              )}
            </div>

            <div className={styles.field}>
              <label className={styles.label} htmlFor="reunion-odj">
                Ordre du jour
              </label>
              <textarea
                id="reunion-odj"
                className={`${styles.textarea} ${errors.ordreDuJour ? styles.inputError : ""}`}
                value={ordreDuJour}
                maxLength={ORDRE_DU_JOUR_MAX}
                onChange={(event) => {
                  setOrdreDuJour(event.target.value);
                  clearError("ordreDuJour");
                }}
                aria-invalid={Boolean(errors.ordreDuJour)}
                aria-describedby={errors.ordreDuJour ? "reunion-odj-err" : "reunion-odj-counter"}
                placeholder="Points à aborder pendant la réunion"
              />
              <span
                id="reunion-odj-counter"
                className={`${styles.counter} ${ordreDuJour.length >= ORDRE_DU_JOUR_MAX ? styles.counterError : ""}`}
              >
                {ordreDuJour.length} / 1 000
              </span>
              {errors.ordreDuJour && (
                <p id="reunion-odj-err" className={styles.errorText}>
                  {errors.ordreDuJour}
                </p>
              )}
            </div>

            <div className={styles.formActions}>
              <button type="submit" className={styles.btnPrimary} disabled={sending}>
                {sending ? "Envoi…" : "Envoyer l'invitation"}
              </button>
              <button type="button" className={styles.btnSecondary} onClick={annuler} disabled={sending}>
                Annuler
              </button>
            </div>
          </form>
        </div>
      </div>

      <TeacherFooter />

      {confirmLeave && (
        <div className={styles.modalBackdrop} role="presentation" onClick={() => setConfirmLeave(false)}>
          <div
            className={styles.modalCard}
            role="dialog"
            aria-modal="true"
            aria-labelledby="reunion-leave-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className={styles.modalHead}>
              <h2 id="reunion-leave-title" className={styles.modalTitle}>
                Abandonner la saisie ?
              </h2>
            </div>
            <div className={styles.modalBody}>
              <p className={styles.subtitle} style={{ margin: 0 }}>
                Les informations saisies ne seront pas enregistrées.
              </p>
            </div>
            <div className={styles.modalFoot}>
              <button
                type="button"
                className={styles.btnPrimary}
                onClick={() => router.push(retourHref)}
              >
                Quitter sans enregistrer
              </button>
              <button type="button" className={styles.btnSecondary} onClick={() => setConfirmLeave(false)}>
                Continuer la saisie
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
