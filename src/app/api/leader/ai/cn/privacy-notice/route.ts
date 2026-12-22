import { aiRoute } from "@/lib/ai-route";
import { text } from "@/lib/api";
import { draftPrivacyNotice } from "@/lib/services/ai";

/** Draft the notice to families about the personal information the platform holds. Nothing is saved. */
export const POST = aiRoute(["leader"], async ({ user, body }) =>
  draftPrivacyNotice(user, { notes: text(body.notes, 1000) }),
);
