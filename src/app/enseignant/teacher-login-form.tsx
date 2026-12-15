"use client";

import { useActionState, useState } from "react";
import { loginTeacherAction, type TeacherLoginState } from "./actions";

const initialState: TeacherLoginState = {};

export function TeacherLoginForm() {
  const [state, formAction, pending] = useActionState(loginTeacherAction, initialState);
  const [showPassword, setShowPassword] = useState(false);

  return (
    <form action={formAction} className="mt-4" noValidate>
      <div>
        <label htmlFor="identifiant" className="lg-label">
          Matricule ou adresse professionnelle
        </label>
        <input
          id="identifiant"
          name="identifiant"
          type="text"
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          placeholder="Ex. : ENS-DEMO-001"
          aria-invalid={state.field === "identifiant"}
          aria-describedby={state.error ? "teacher-login-error" : undefined}
          className={`lg-input ${state.field === "identifiant" ? "is-error" : ""}`}
          required
        />
      </div>

      <div className="mt-3">
        <label htmlFor="motDePasse" className="lg-label">Mot de passe</label>
        <div className="relative">
          <input
            id="motDePasse"
            name="motDePasse"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            placeholder="Votre mot de passe"
            aria-invalid={state.field === "motDePasse"}
            aria-describedby={state.error ? "teacher-login-error" : undefined}
            className={`lg-input has-action ${state.field === "motDePasse" ? "is-error" : ""}`}
            required
          />
          <button
            type="button"
            className="field-action"
            onClick={() => setShowPassword((value) => !value)}
            aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
            aria-pressed={showPassword}
          >
            {showPassword ? "Masquer" : "Voir"}
          </button>
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between gap-3">
        <label htmlFor="remember-teacher" className="flex items-center gap-2 text-[0.8125rem] text-[#3b4a59]">
          <input
            id="remember-teacher"
            name="remember"
            type="checkbox"
            className="h-4 w-4 rounded border-[var(--border)] accent-[var(--brand)]"
          />
          Se souvenir de moi
        </label>
        <span className="text-xs text-[#7d8b99]">Accès réservé aux enseignants</span>
      </div>

      {state.error && (
        <p id="teacher-login-error" role="alert" className="alert-error mt-3">
          {state.error}
        </p>
      )}

      <button type="submit" className="btn-primary mt-4" disabled={pending}>
        {pending ? "Connexion…" : "Se connecter"}
      </button>
    </form>
  );
}
