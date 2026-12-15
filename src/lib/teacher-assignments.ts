import { db } from "@/lib/db";

const STUDENT_LIST_PERMISSION = "STUDENT_LIST_READ";

function hasPermission(raw: string, permission: string): boolean {
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.includes(permission);
  } catch {
    return false;
  }
}

export async function getTeacherAssignments(teacherId: string) {
  const now = new Date();
  const assignments = await db.teachingAssignment.findMany({
    where: {
      teacherId,
      status: "ACTIVE",
      AND: [
        { OR: [{ validFrom: null }, { validFrom: { lte: now } }] },
        { OR: [{ validTo: null }, { validTo: { gte: now } }] },
      ],
    },
    include: { course: { select: { code: true, title: true, year: true, semester: true } } },
    orderBy: [{ academicYear: "desc" }, { semester: "asc" }, { course: { code: "asc" } }],
  });

  const groupCodes = [...new Set(assignments.map((item) => item.groupCode))];
  const students = groupCodes.length
    ? await db.student.findMany({
        where: { profilDonnees: "UNIVERSITE_LMD", enrollmentStatus: "INSCRIT", group: { in: groupCodes } },
        select: { group: true },
      })
    : [];
  const counts = new Map<string, number>();
  for (const student of students) counts.set(student.group, (counts.get(student.group) ?? 0) + 1);

  return assignments
    .filter((item) => hasPermission(item.permissionCodes, "ASSIGNMENT_READ"))
    .map((item) => ({ ...item, studentCount: counts.get(item.groupCode) ?? 0 }));
}

export async function getTeacherAssignmentStudents(teacherId: string, assignmentId: string) {
  const now = new Date();
  const assignment = await db.teachingAssignment.findFirst({
    where: {
      id: assignmentId,
      teacherId,
      status: "ACTIVE",
      AND: [
        { OR: [{ validFrom: null }, { validFrom: { lte: now } }] },
        { OR: [{ validTo: null }, { validTo: { gte: now } }] },
      ],
    },
    include: { course: { select: { code: true, title: true, year: true, semester: true } } },
  });

  if (!assignment || !hasPermission(assignment.permissionCodes, STUDENT_LIST_PERMISSION)) return null;

  const students = await db.student.findMany({
    where: {
      profilDonnees: "UNIVERSITE_LMD",
      enrollmentStatus: "INSCRIT",
      group: assignment.groupCode,
    },
    select: { id: true, studentNumber: true, firstName: true, lastName: true, program: true, level: true, group: true },
    orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
  });

  return { assignment, students };
}
