"use client";

import { Component, type ReactNode } from "react";

type State = { hasError: boolean };

/**
 * Capture l'échec réseau d'une Server Action de connexion (fetch impossible)
 * pour afficher un message dédié et un bouton « Réessayer ».
 */
export class LoginErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div role="alert" className="alert-error mt-3">
          <p>Problème de connexion. Vérifiez votre réseau puis réessayez.</p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false })}
            className="mt-2 min-h-11 w-full rounded-lg border border-[var(--border)] bg-white px-4 text-sm font-semibold text-[var(--brand)]"
          >
            Réessayer
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
