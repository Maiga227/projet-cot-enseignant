export type DemoEvaluation = {
  id: string;
  code: string;
  course: string;
  evaluation: string;
  session: string;
  group: string;
  students: number;
};

export const DEMO_EVALUATIONS: readonly DemoEvaluation[] = [
  { id: "demo-eval-01", code: "MAT3011", course: "Analyse numérique", evaluation: "Contrôle continu", session: "Ordinaire", group: "MPI-2", students: 8 },
  { id: "demo-eval-02", code: "MAT3012", course: "Algèbre linéaire", evaluation: "Travaux pratiques", session: "Ordinaire", group: "MPI-2", students: 8 },
  { id: "demo-eval-03", code: "PHY3011", course: "Mécanique générale", evaluation: "Examen", session: "Rattrapage", group: "MPI-2B", students: 1 },
];

export const DEMO_STUDENTS = [
  { number: "ETU2400001", lastName: "Diallo", firstName: "Aïcha" },
  { number: "ETU2400002", lastName: "Abdoulaye Hamidou", firstName: "Abdelwahabou" },
  { number: "ETU2400003", lastName: "Maïga", firstName: "Issoufou" },
  { number: "ETU2400004", lastName: "Hamidou Garba Souleymane", firstName: "Fatimata Zahra" },
];