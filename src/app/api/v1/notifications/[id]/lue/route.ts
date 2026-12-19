import { enseignantConnecte } from "@/features/encadrement/server/auth-route";
import { markTeacherNotificationRead } from "@/features/encadrement/server/notifications";
import { json, reponseErreur } from "@/features/encadrement/server/http";

export const dynamic = "force-dynamic";

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const teacher = await enseignantConnecte();
    const { id } = await params;
    const unread = await markTeacherNotificationRead(teacher.id, id);
    return json({ unread });
  } catch (error) {
    return reponseErreur(error);
  }
}
