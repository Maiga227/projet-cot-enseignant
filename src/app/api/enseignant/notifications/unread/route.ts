import { NextResponse } from "next/server";
import { getCurrentTeacher } from "@/lib/teacher-session";
import { getTeacherUnreadCountCached } from "@/features/encadrement/server/notifications";

export const dynamic = "force-dynamic";

/** Point d'accès léger du compteur de non-lues enseignant (pastille de la cloche). */
export async function GET() {
  const teacher = await getCurrentTeacher();
  if (!teacher) {
    return NextResponse.json({ unread: 0 }, { status: 401 });
  }
  const unread = await getTeacherUnreadCountCached(teacher.id);
  const etag = `"teacher-notif-${teacher.id}-${unread}"`;
  return NextResponse.json(
    { unread },
    {
      headers: {
        ETag: etag,
        "Cache-Control": "private, max-age=0, stale-while-revalidate=15",
      },
    },
  );
}
