import { db } from "@/lib/db";

export type TeacherSlot = {
  id: string;
  courseId: string;
  courseCode: string;
  courseTitle: string;
  week: number;
  day: number;
  start: string;
  end: string;
  kind: string;
  room: string;
  teacher: string;
  group: string;
  cancelled: boolean;
  modified: boolean;
  oldRoom: string | null;
  oldDay: number | null;
  oldStart: string | null;
  oldEnd: string | null;
  oldKind: string | null;
  validated: boolean;
  validatedAt: string | null;
};

async function teacherCourseIds(teacherId: string): Promise<string[]> {
  const now = new Date();
  const rows = await db.teachingAssignment.findMany({
    where: {
      teacherId,
      status: "ACTIVE",
      AND: [
        { OR: [{ validFrom: null }, { validFrom: { lte: now } }] },
        { OR: [{ validTo: null }, { validTo: { gte: now } }] },
      ],
    },
    select: { courseId: true },
  });
  return [...new Set(rows.map((r) => r.courseId))];
}

export async function getTeacherScheduleSlots(teacherId: string): Promise<TeacherSlot[]> {
  const courseIds = await teacherCourseIds(teacherId);
  if (courseIds.length === 0) return [];
  const rows = await db.scheduleSlot.findMany({
    where: { courseId: { in: courseIds } },
    include: { course: true },
    orderBy: [{ week: "asc" }, { day: "asc" }, { start: "asc" }],
  });
  return rows.map((s) => ({
    id: s.id,
    courseId: s.courseId,
    courseCode: s.course.code,
    courseTitle: s.course.title,
    week: s.week,
    day: s.day,
    start: s.start,
    end: s.end,
    kind: s.kind,
    room: s.room,
    teacher: s.teacher,
    group: s.group,
    cancelled: s.cancelled,
    modified: s.modified,
    oldRoom: s.oldRoom,
    oldDay: s.oldDay,
    oldStart: s.oldStart,
    oldEnd: s.oldEnd,
    oldKind: s.oldKind,
    validated: s.validated,
    validatedAt: s.validatedAt ? s.validatedAt.toISOString() : null,
  }));
}

export async function getTeacherSlotDetail(teacherId: string, slotId: string) {
  const courseIds = await teacherCourseIds(teacherId);
  const slot = await db.scheduleSlot.findUnique({
    where: { id: slotId },
    include: { course: true },
  });
  if (!slot || !courseIds.includes(slot.courseId)) return null;
  const students = await db.student.findMany({
    where: { group: slot.group },
    orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
    select: { id: true, studentNumber: true, firstName: true, lastName: true },
  });
  // existing absences for this session
  const absences = await db.absence.findMany({
    where: {
      courseCode: slot.course.code,
      date: slotDate(slot.week, slot.day),
      start: slot.start,
      end: slot.end,
    },
    select: { studentId: true },
  });
  const absentIds = new Set(absences.map((a) => a.studentId));
  return { slot, students, absentIds };
}

function slotDate(week: number, day: number): Date {
  const SEMESTER_START = new Date("2026-09-28T00:00:00");
  const d = new Date(SEMESTER_START);
  d.setDate(d.getDate() + (week - 1) * 7 + (day - 1));
  return d;
}

export async function markAttendance(
  teacherId: string,
  slotId: string,
  absentStudentIds: string[],
) {
  const detail = await getTeacherSlotDetail(teacherId, slotId);
  if (!detail) throw new Error("Séance introuvable");
  const { slot } = detail;
  const courseCode = slot.course.code;
  const date = slotDate(slot.week, slot.day);
  // delete existing absences for this session
  await db.absence.deleteMany({
    where: { courseCode, date, start: slot.start, end: slot.end },
  });
  if (absentStudentIds.length > 0) {
    await db.absence.createMany({
      data: absentStudentIds.map((sid) => ({
        studentId: sid,
        courseCode,
        date,
        start: slot.start,
        end: slot.end,
        kind: slot.kind,
        justified: false,
        pending: false,
      })),
    });
  }
  return { ok: true };
}

export async function validateSlot(teacherId: string, slotId: string) {
  const detail = await getTeacherSlotDetail(teacherId, slotId);
  if (!detail) throw new Error("Séance introuvable");
  await db.scheduleSlot.update({
    where: { id: slotId },
    data: { validated: true, validatedAt: new Date() },
  });
  return { ok: true };
}

export async function signalChange(
  teacherId: string,
  slotId: string,
  type: string,
  motif: string,
) {
  const detail = await getTeacherSlotDetail(teacherId, slotId);
  if (!detail) throw new Error("Séance introuvable");
  await db.scheduleChangeRequest.create({
    data: { slotId, teacherId, type, motif },
  });
  return { ok: true };
}
