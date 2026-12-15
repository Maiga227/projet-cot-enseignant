import { db } from "@/lib/db";
import { structureEtudiant } from "@/lib/structure";
import type { ProfilEtablissement } from "@/lib/vocabulaire";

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

type BrandStructureLike = {
  faculteCode?: string;
  faculteNom?: string;
  parcoursCode?: string;
  parcoursLibelle?: string;
  niveauCode?: string;
  niveauLibelle?: string;
};

/**
 * Rattachement affiche sous « Espace enseignant » dans le menu, comme la
 * ligne « FAST • Licence 2 • Semestre S3 » cote etudiant : faculte, niveau
 * et parcours (departement) auquel l'enseignant appartient.
 *
 * Le modele enseignant ne porte aucun champ faculte/departement : le
 * rattachement est donc lu depuis les groupes de ses affectations actives
 * (programmes des etudiants inscrits de ces groupes), via la meme
 * derivation que l'etudiant (structureEtudiant). La configuration de marque
 * (extra.structure), quand elle est fournie, reste prioritaire comme cote
 * etudiant. Aucun libelle n'est ecrit en dur. Renvoie null si rien n'est
 * connu : la ligne ne s'affiche alors pas, sans casser le menu.
 */
export async function getTeacherAffiliationLabel(
  teacherId: string,
  profil: ProfilEtablissement,
  brandStructure?: BrandStructureLike | null,
): Promise<string | null> {
  try {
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
      select: { groupCode: true, permissionCodes: true },
    });
    const groupCodes = [
      ...new Set(
        assignments
          .filter((item) => hasPermission(item.permissionCodes, "ASSIGNMENT_READ"))
          .map((item) => item.groupCode),
      ),
    ];
    const cfg = brandStructure ?? undefined;
    const versLabel = (program: string, level: string) => {
      const st = structureEtudiant({ program, level }, profil, cfg as never);
      const parcours = st.parcours.code ? `(${st.parcours.code})` : "";
      return [st.faculte.code, st.niveau.libelle, parcours].filter(Boolean).join(" • ");
    };
    if (groupCodes.length) {
      const students = await db.student.findMany({
        where: {
          profilDonnees: "UNIVERSITE_LMD",
          enrollmentStatus: "INSCRIT",
          group: { in: groupCodes },
        },
        select: { program: true, level: true },
      });
      const distinct = new Map<string, string>();
      for (const stu of students) {
        const label = versLabel(stu.program, stu.level);
        if (label) distinct.set(`${stu.program}|${stu.level}`, label);
      }
      const labels = [...new Set(distinct.values())];
      if (labels.length) return labels.join(" • ");
    }
    if (cfg?.faculteCode) {
      const label = versLabel("", "");
      if (label) return label;
    }
    return null;
  } catch {
    return null;
  }
}
