"use client";

import { useState } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button } from "@/components/ui/Button";
import { AiError, SummaryList } from "@/components/ai/SummaryList";
import { CopyDraftButton, DraftPanel } from "@/components/ai/DraftPanel";
import { ProviderNote } from "@/components/ai/ProviderNote";
import { RateDraft } from "@/components/ai/RateDraft";
import { useAiCall } from "@/components/ai/useAiCall";
import type { ComposerDraft } from "@/components/messages/MessagesView";
import type { GoodNewsDraft, GoodNewsFact } from "@/lib/ai/features/good-news";
import type { DictKey } from "@/lib/i18n/translate";
import type { Locale } from "@/lib/types";

/** What the route returns: the draft, the facts it may say, and which provider wrote it. */
interface GoodNewsResult {
  data: GoodNewsDraft;
  facts: GoodNewsFact[];
  /** The language the family reads, and the draft is written in. */
  locale: Locale;
  provider: string;
  model: string;
  fallback: boolean;
}

/** The draft with the family it was made for, so a late reply is not shown under another. */
interface ShownGoodNews {
  studentId: string;
  recipientId: string;
  result: GoodNewsResult;
}

type Translate = (key: DictKey, vars?: Record<string, string | number>) => string;

/** One fact of the draft, in the reader's language. */
function describeFact(fact: GoodNewsFact, t: Translate): string {
  switch (fact.kind) {
    case "feedback":
      return t("ai.good_news.fact.feedback", { comments: fact.comments.join(" · ") });
    case "on_time_work":
      return t("ai.good_news.fact.onTime", { count: fact.count });
    case "study_partner_minutes":
      return t("ai.good_news.fact.minutes", { count: fact.minutes });
    case "days_present":
      return t("ai.good_news.fact.present", { count: fact.days });
  }
}

/**
 * Drafts a good news message to the family of the selected student, from
 * specific facts in the record. onUse fills the composer; nothing is sent
 * from here. With no positive fact in the record the route says so, and
 * nothing is drafted.
 */
export function GoodNews({
  studentId,
  recipientId,
  onUse,
}: {
  studentId: string;
  recipientId: string;
  onUse: (draft: ComposerDraft) => void;
}) {
  const { t } = useLanguage();
  const { busy, error, run } = useAiCall<GoodNewsResult>();
  const [shown, setShown] = useState<ShownGoodNews | null>(null);
  const [used, setUsed] = useState(false);
  const result = shown && shown.studentId === studentId && shown.recipientId === recipientId ? shown.result : null;

  async function draft() {
    const body = await run("/api/teacher/ai/good-news", { studentId, recipientId });
    if (body) {
      setShown({ studentId, recipientId, result: body });
      setUsed(false);
    }
  }

  function use() {
    if (!result) return;
    onUse({
      recipientId,
      studentId,
      subject: result.data.subject,
      body: result.data.body,
      locale: result.locale,
    });
    setUsed(true);
  }

  return (
    <>
      <Button variant="secondary" size="sm" onClick={() => void draft()} disabled={busy} aria-busy={busy}>
        {t("ai.good_news.button")}
      </Button>
      {error ? (
        <div className="w-full">
          <AiError message={error} />
        </div>
      ) : null}
      {result ? (
        <div className="w-full">
          <DraftPanel title={t("ai.good_news.title")} note={t("ai.good_news.note")}>
            <ProviderNote provider={result.provider} model={result.model} fallback={result.fallback} />
            <p className="font-medium text-ink" lang={result.locale}>
              {result.data.subject}
            </p>
            <p className="whitespace-pre-wrap text-sm text-ink" lang={result.locale}>
              {result.data.body}
            </p>
            <p className="text-sm text-ink-2">{t("ai.good_news.intro")}</p>
            <SummaryList
              title={t("ai.good_news.facts")}
              items={result.facts.map((fact) => describeFact(fact, t))}
            />
            <div className="flex flex-wrap gap-2">
              <Button size="sm" onClick={use}>
                {t("ai.good_news.use")}
              </Button>
              <CopyDraftButton text={`${result.data.subject}\n\n${result.data.body}`} />
            </div>
            {used ? (
              <p role="status" className="text-sm text-good-ink">
                {t("ai.good_news.used")}
              </p>
            ) : null}
            <RateDraft feature="good_news" />
          </DraftPanel>
        </div>
      ) : null}
    </>
  );
}
