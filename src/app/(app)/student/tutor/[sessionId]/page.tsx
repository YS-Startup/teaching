import { notFound } from "next/navigation";
import { requirePageUser } from "@/lib/auth/server";
import { getSessionRow, getSessionView } from "@/lib/services/tutor";
import { SAFETY_REPLIES } from "@/lib/ai/responses";
import { TutorChat } from "./TutorChat";

export default async function StudentTutorSessionPage({ params }: { params: Promise<{ sessionId: string }> }) {
  const user = await requirePageUser(["student"]);
  const { sessionId } = await params;
  const row = getSessionRow(sessionId);
  // A student can only open their own sessions.
  if (!row || row.student_id !== user.id) notFound();
  const session = getSessionView(sessionId);
  if (!session) notFound();
  const replies = SAFETY_REPLIES[user.locale];
  return <TutorChat initial={session} disclosure={`${replies.aiDisclosure} ${replies.helpOffer}`} />;
}
