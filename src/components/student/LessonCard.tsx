"use client";

import { useState, type ReactNode } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button } from "@/components/ui/Button";
import { AiLabel, Card, CardHeader } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import type { Locale } from "@/lib/types";
import { LessonCheck } from "./LessonCheck";

interface Translation {
  title: string;
  body: string[];
  question: string;
  options: string[];
  available: boolean;
}

/**
 * One AI literacy lesson. A student reading in another language can ask for
 * the lesson in that language; the translation is not stored, and the check
 * is still marked against the original lesson.
 */
export function LessonCard({
  lessonId,
  index,
  title,
  minutes,
  body,
  question,
  options,
  completed,
  lang,
  canTranslate,
}: {
  lessonId: string;
  index: number;
  title: string;
  minutes: number;
  body: string[];
  question: string;
  options: string[];
  completed: boolean;
  lang: Locale;
  /** False when the lesson is already shown in the student's language. */
  canTranslate: boolean;
}) {
  const { t } = useLanguage();
  const [translation, setTranslation] = useState<Translation | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function translate() {
    setBusy(true);
    setFailed(false);
    try {
      const response = await fetch("/api/student/literacy/translate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ lessonId, locale: lang }),
      });
      const payload = (await response.json().catch(() => null)) as { data?: Translation } | null;
      if (!response.ok || !payload?.data) {
        setFailed(true);
        return;
      }
      setTranslation(payload.data);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  const shown = translation?.available ? translation : null;
  const heading: ReactNode = shown ? shown.title : title;

  return (
    <Card>
      <CardHeader
        title={`${index + 1}. ${heading}`}
        description={`${minutes} ${t("common.minutes")}`}
        action={completed ? <StatusBadge status="graded" label={t("literacy.done")} /> : null}
      />
      {canTranslate ? (
        <div className="mb-3 flex flex-wrap items-center gap-3">
          {shown ? (
            <>
              <AiLabel>{t("common.machineTranslation")}</AiLabel>
              <span className="text-sm text-ink-2">{t("lessonTranslate.note")}</span>
              <Button variant="ghost" size="sm" onClick={() => setTranslation(null)}>
                {t("lessonTranslate.original")}
              </Button>
            </>
          ) : (
            <Button variant="secondary" size="sm" onClick={() => void translate()} disabled={busy} aria-busy={busy}>
              {t("lessonTranslate.button")}
            </Button>
          )}
        </div>
      ) : null}
      {failed || (translation && !translation.available) ? (
        <p role="status" className="mb-3 text-sm text-ink-2">
          {t("lessonTranslate.unavailable")}
        </p>
      ) : null}
      <div className="space-y-2 text-ink" lang={shown ? lang : "en"}>
        {(shown ? shown.body : body).map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>
      {/* The check keeps the original lesson's id, so progress is recorded against the original. */}
      <div lang={shown ? lang : "en"}>
        <LessonCheck
          lessonId={lessonId}
          question={shown ? shown.question : question}
          options={shown ? shown.options : options}
          completed={completed}
        />
      </div>
    </Card>
  );
}
