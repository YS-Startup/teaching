import { requirePageUser } from "@/lib/auth/server";
import { getPageContext } from "@/lib/page-context";
import { listContacts, listMessages } from "@/lib/services/messages";
import { listTeacherClasses } from "@/lib/services/teacher";
import { PageHeader } from "@/components/ui/Card";
import { MessagesView } from "@/components/messages/MessagesView";

export default async function TeacherMessagesPage() {
  const user = await requirePageUser(["teacher"]);
  const { t } = await getPageContext(user);
  return (
    <>
      <PageHeader title={t("nav.messages")} />
      <MessagesView
        initialMessages={listMessages(user)}
        contacts={listContacts(user)}
        viewer={{ id: user.id, role: user.role, locale: user.locale }}
        classes={listTeacherClasses(user.id).map((cls) => ({ id: cls.id, name: cls.name }))}
      />
    </>
  );
}
