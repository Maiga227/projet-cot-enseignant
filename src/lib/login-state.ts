export type LoginState = {
  error?: string;
  field?: "identifiant" | "motDePasse" | null;
  /** Vrai pour une erreur passagère (service ou réseau) : affiche « Réessayer ». */
  retry?: boolean;
};
