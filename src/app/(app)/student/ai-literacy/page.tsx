import { requirePageUser } from "@/lib/auth/server";
import { getPageContext } from "@/lib/page-context";
import { getLiteracyProgress, LITERACY_LESSONS } from "@/lib/ai-literacy";
import { PageHeader } from "@/components/ui/Card";
import { LessonCard } from "@/components/student/LessonCard";

export default async function AiLiteracyPage() {
  const user = await requirePageUser(["student"]);
  const { locale, t } = await getPageContext(user);
  const progress = getLiteracyProgress(user.id);

  return (
    <>
      <PageHeader
        title={t("literacy.title")}
        description={t("literacy.subtitle")}
        action={
          <span className="rounded-full bg-surface-2 px-3 py-1 text-sm text-ink-2">
            {progress.completed.length} / {progress.total}
          </span>
        }
      />
      <ol className="space-y-6">
        {LITERACY_LESSONS.map((lesson, index) => (
          <li key={lesson.id}>
            <LessonCard
              lessonId={lesson.id}
              index={index}
              title={lesson.title}
              minutes={lesson.minutes}
              body={lesson.body}
              question={lesson.check.question}
              options={lesson.check.options}
              completed={progress.completed.includes(lesson.id)}
              lang={locale}
              canTranslate={locale !== "en"}
            />
          </li>
        ))}
      </ol>
    </>
  );
}
