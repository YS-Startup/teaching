import { requirePageUser } from "@/lib/auth/server";
import { getPageContext } from "@/lib/page-context";
import { getLiteracyProgress, LITERACY_LESSONS } from "@/lib/ai-literacy";
import { Card, CardHeader, PageHeader } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { LessonCheck } from "./LessonCheck";

export default async function AiLiteracyPage() {
  const user = await requirePageUser(["student"]);
  const { t } = await getPageContext(user);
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
        {LITERACY_LESSONS.map((lesson, index) => {
          const completed = progress.completed.includes(lesson.id);
          return (
            <li key={lesson.id}>
              <Card>
                <CardHeader
                  title={`${index + 1}. ${lesson.title}`}
                  description={`${lesson.minutes} ${t("common.minutes")}`}
                  action={completed ? <StatusBadge status="graded" label={t("literacy.done")} /> : null}
                />
                <div className="space-y-2 text-ink">
                  {lesson.body.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                </div>
                <LessonCheck
                  lessonId={lesson.id}
                  question={lesson.check.question}
                  options={lesson.check.options}
                  completed={completed}
                />
              </Card>
            </li>
          );
        })}
      </ol>
    </>
  );
}
