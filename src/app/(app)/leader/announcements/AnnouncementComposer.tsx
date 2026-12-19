"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button, inputClasses } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { AiLabel, Card, CardHeader } from "@/components/ui/Card";
import { LOCALE_NAMES, type Audience, type Locale } from "@/lib/types";

const AUDIENCES: Audience[] = ["all", "parents", "teachers", "students"];

/**
 * Draft an announcement, optionally translate it, then publish. Nothing is
 * sent until the leader presses publish.
 */
export function AnnouncementComposer() {
  const { t } = useLanguage();
  const router = useRouter();
  const [audience, setAudience] = useState<Audience>("all");
  const [topic, setTopic] = useState("");
  const [details, setDetails] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [translations, setTranslations] = useState<Partial<Record<Locale, { title: string; body: string }>>>({});
  const [aiNote, setAiNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [published, setPublished] = useState(false);

  async function post(url: string, payload: unknown): Promise<Record<string, unknown> | null> {
    const response = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    const parsed = (await response.json().catch(() => null)) as Record<string, unknown> | null;
    if (!response.ok) {
      setError((parsed?.error as { message?: string } | undefined)?.message ?? t("error.generic"));
      return null;
    }
    return parsed;
  }

  async function draft() {
    setBusy(true);
    setError(null);
    try {
      const result = await post("/api/leader/ai/announcement", { topic, details, audience });
      if (!result) return;
      const data = result.data as { title: string; body: string };
      setTitle(data.title);
      setBody(data.body);
      setAiNote(`${result.provider} · ${result.model}`);
    } catch {
      setError(t("error.generic"));
    } finally {
      setBusy(false);
    }
  }

  async function translate(locale: Locale) {
    setBusy(true);
    setError(null);
    try {
      const [titleResult, bodyResult] = await Promise.all([
        post("/api/messages/ai", { action: "translate", text: title, targetLocale: locale }),
        post("/api/messages/ai", { action: "translate", text: body, targetLocale: locale }),
      ]);
      const titleText = (titleResult?.data as { text?: string; available?: boolean } | undefined)?.text;
      const bodyText = (bodyResult?.data as { text?: string; available?: boolean } | undefined)?.text;
      if (titleResult?.data && bodyResult?.data) {
        const available = Boolean(titleText) && Boolean(bodyText);
        setTranslations((current) => ({
          ...current,
          [locale]: {
            title: titleText || `${title} (${t("messages.translationUnavailable")})`,
            body: bodyText || body,
          },
        }));
        if (!available) setError(t("messages.translationUnavailable"));
      }
    } catch {
      setError(t("error.generic"));
    } finally {
      setBusy(false);
    }
  }

  async function publish(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setPublished(false);
    try {
      const result = await post("/api/leader/announcements", {
        audience,
        title,
        body,
        translations,
        aiAssisted: Boolean(aiNote) || Object.keys(translations).length > 0,
      });
      if (!result) return;
      setTopic("");
      setDetails("");
      setTitle("");
      setBody("");
      setTranslations({});
      setAiNote(null);
      setPublished(true);
      router.refresh();
    } catch {
      setError(t("error.generic"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <CardHeader title={t("messages.compose")} />
      <form onSubmit={publish} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("leader.audience")} htmlFor="ann-audience">
            <select id="ann-audience" value={audience} onChange={(event) => setAudience(event.target.value as Audience)} className={inputClasses}>
              {AUDIENCES.map((value) => (
                <option key={value} value={value}>
                  {t(`leader.audience.${value}` as never)}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t("planner.topic")} htmlFor="ann-topic">
            <input id="ann-topic" value={topic} onChange={(event) => setTopic(event.target.value)} className={inputClasses} />
          </Field>
        </div>
        <Field label={t("planner.notes")} htmlFor="ann-details">
          <textarea id="ann-details" rows={2} value={details} onChange={(event) => setDetails(event.target.value)} className={inputClasses} />
        </Field>
        <Button type="button" variant="secondary" onClick={draft} disabled={busy || !topic.trim()}>
          {t("leader.draft")}
        </Button>

        <Field label={t("teacher.title2")} htmlFor="ann-title" required>
          <input id="ann-title" value={title} onChange={(event) => setTitle(event.target.value)} className={inputClasses} required />
        </Field>
        <Field label={t("messages.body")} htmlFor="ann-body" required>
          <textarea id="ann-body" rows={5} value={body} onChange={(event) => setBody(event.target.value)} className={inputClasses} required />
        </Field>
        {aiNote ? (
          <p className="text-sm text-ink-2">
            <AiLabel>{t("common.aiDraft")}</AiLabel> {aiNote}
          </p>
        ) : null}

        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="secondary" size="sm" onClick={() => translate("es")} disabled={busy || !title.trim() || !body.trim()}>
            {t("leader.translateEs")}
          </Button>
          <Button type="button" variant="secondary" size="sm" onClick={() => translate("zh")} disabled={busy || !title.trim() || !body.trim()}>
            {t("leader.translateZh")}
          </Button>
        </div>

        {Object.entries(translations).map(([locale, value]) =>
          value ? (
            <div key={locale} className="rounded-md bg-surface-2 p-3 text-sm" lang={locale}>
              <p className="font-medium text-ink">
                <AiLabel>{t("common.machineTranslation")}</AiLabel> {LOCALE_NAMES[locale as Locale]}
              </p>
              <p className="mt-1 font-medium text-ink">{value.title}</p>
              <p className="mt-1 text-ink">{value.body}</p>
            </div>
          ) : null,
        )}

        <Button type="submit" disabled={busy || !title.trim() || !body.trim()}>
          {t("leader.publish")}
        </Button>
        {published ? (
          <p role="status" className="text-sm text-good-ink">
            {t("leader.publishedList")}
          </p>
        ) : null}
        {error ? (
          <p role="alert" className="text-sm text-[#b42318]">
            {error}
          </p>
        ) : null}
      </form>
    </Card>
  );
}
