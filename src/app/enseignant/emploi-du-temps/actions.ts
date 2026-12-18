"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireTeacher } from "@/lib/teacher-session";
import {
  markAttendance,
  validateSlot,
  signalChange,
} from "@/features/emploi-temps-enseignant/server/schedule-service";

export async function saveAttendanceAction(slotId: string, absentIds: string[]) {
  const teacher = await requireTeacher();
  await markAttendance(teacher.id, slotId, absentIds);
  revalidatePath(`/enseignant/emploi-du-temps/${slotId}`);
  revalidatePath(`/enseignant/emploi-du-temps/${slotId}/appel`);
}

export async function validateSlotAction(slotId: string) {
  const teacher = await requireTeacher();
  await validateSlot(teacher.id, slotId);
  revalidatePath(`/enseignant/emploi-du-temps/${slotId}`);
  redirect(`/enseignant/emploi-du-temps/${slotId}`);
}

export async function signalChangeAction(formData: FormData) {
  const teacher = await requireTeacher();
  const slotId = String(formData.get("slotId") ?? "");
  const type = String(formData.get("type") ?? "").trim();
  const motif = String(formData.get("motif") ?? "").trim();
  if (!slotId || !type) return;
  await signalChange(teacher.id, slotId, type, motif);
  revalidatePath(`/enseignant/emploi-du-temps/${slotId}`);
  redirect(`/enseignant/emploi-du-temps/${slotId}`);
}
