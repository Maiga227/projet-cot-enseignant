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
 * Adaptateur local : les données sont lues en base et toujours filtrées
 * par l'identifiant de l'enseignant issu de la session vérifiée. Il sert
 * aussi en production tant que l'adaptateur HTTP central n'est pas livré.
 */
export function getTeacherAdapter(): TeacherAdapter {
  return localTestAdapter;
}
