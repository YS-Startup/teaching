import { notFound } from "next/navigation";
import { requirePageUser } from "@/lib/auth/server";
import { getPageContext } from "@/lib/page-context";
import { getFormForStaff } from "@/lib/services/forms";
import { FormDetail } from "@/components/forms/FormDetail";

export default async function LeaderFormPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requirePageUser(["leader"]);
  const { t } = await getPageContext(user);
  const { id } = await params;
  const detail = getFormForStaff(user, id);
  if (!detail) notFound();

  return <FormDetail detail={detail} basePath="/leader/forms" t={t} />;
}
