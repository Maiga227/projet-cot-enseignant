import "server-only";
import { getTeacherAssignmentStudents, getTeacherAssignments } from "@/lib/teacher-assignments";

export type TeacherAssignmentView = Awaited<ReturnType<typeof getTeacherAssignments>>[number];
export type TeacherAssignmentStudentsView = NonNullable<Awaited<ReturnType<typeof getTeacherAssignmentStudents>>>;

/**
 * Port applicatif consommé par les pages serveur.
 * L'identifiant enseignant vient toujours de la session vérifiée côté serveur.
 * Les DTO centraux remplaceront les types locaux lors de l'activation HTTP.
 */
export interface TeacherAdapter {
  getMyAssignments(teacherId: string): Promise<TeacherAssignmentView[]>;
  getStudentsForAssignment(teacherId: string, assignmentId: string): Promise<TeacherAssignmentStudentsView | null>;
}

const localTestAdapter: TeacherAdapter = {
  getMyAssignments: getTeacherAssignments,
  getStudentsForAssignment: getTeacherAssignmentStudents,
};

/**
 * Adaptateur de test uniquement. En production, on échoue explicitement
 * tant que l'adaptateur HTTP et le flux central ne sont pas livrés.
 */
export function getTeacherAdapter(): TeacherAdapter {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Teacher HTTP adapter is not configured; local teacher data is forbidden in production.");
  }
  return localTestAdapter;
}
