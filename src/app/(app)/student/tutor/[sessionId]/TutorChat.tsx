"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button, ButtonLink, inputClasses } from "@/components/ui/Button";
import { Banner } from "@/components/ui/Banner";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Transcript } from "@/components/tutor/Transcript";
import type { CnCoachMode } from "@/lib/ai/guardrails";
import type { DictKey } from "@/lib/i18n/translate";
import type { SessionView } from "@/lib/services/tutor";

const POLL_MS = 15_000;

/** The coaching turns a student can ask for while a session is open that need a box to type in. */
type CoachPanel = "self_explain" | "word_help" | CnCoachMode;

/**
 * The coaching turns, in the order the buttons appear. Each one but "say it
 * another way" opens a labelled box, with the limit of what may be typed.
 */
type CoachTurn =
  | { mode: CoachPanel; button: DictKey; label: DictKey; maxLength: number; rows: number }
  | { mode: "rephrase"; button: DictKey };

/** A coaching turn that opens a box to type in. */
type CoachTurnWithBox = Extract<CoachTurn, { label: DictKey }>;

const COACH_TURNS: CoachTurn[] = [
  { mode: "self_explain", button: "coach.selfExplain", label: "coach.selfExplainLabel", maxLength: 1000, rows: 2 },
  { mode: "rephrase", button: "coach.rephrase" },
  { mode: "word_help", button: "coach.wordHelp", label: "coach.wordHelpLabel", maxLength: 1000, rows: 2 },
  { mode: "cn_coach_poetry", button: "coach.cnCoachPoetry", label: "coach.cnCoachPoetryLabel", maxLength: 80, rows: 2 },
  { mode: "cn_coach_essay", button: "coach.cnCoachEssay", label: "coach.cnCoachEssayLabel", maxLength: 600, rows: 6 },
  { mode: "cn_coach_wrong_answer", button: "coach.cnCoachWrongAnswer", label: "coach.cnCoachWrongAnswerLabel", maxLength: 300, rows: 3 },
  { mode: "cn_coach_speaking", button: "coach.cnCoachSpeaking", label: "coach.cnCoachSpeakingLabel", maxLength: 200, rows: 2 },
  // A few characters, not one: the limit that matters is that it is one Chinese character, and the
  // student is told so if more is typed.
  { mode: "cn_coach_hanzi", button: "coach.cnCoachHanzi", label: "coach.cnCoachHanziLabel", maxLength: 10, rows: 1 },
  { mode: "cn_coach_review_plan", button: "coach.cnCoachReviewPlan", label: "coach.cnCoachReviewPlanLabel", maxLength: 100, rows: 2 },
];

/**
 * The student side of a tutor session. The conversation is a log that
 * screen readers announce politely; new messages arrive from the server
 * after each turn, and a slow poll picks up messages from the teacher.
 */
export function TutorChat({ initial, disclosure }: { initial: SessionView; disclosure: string }) {
  const { t } = useLanguage();
  const [session, setSession] = useState(initial);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [panel, setPanel] = useState<CoachPanel | null>(null);
  const [coachText, setCoachText] = useState("");
  const [reflecting, setReflecting] = useState(false);
  const [reflection, setReflection] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const active = session.status === "active";

  // Open at the top so the title and the AI notice are in view. After the
  // student's first turn, follow the conversation to its newest message.
  const [started, setStarted] = useState(false);
  useEffect(() => {
    if (started) endRef.current?.scrollIntoView({ block: "end" });
  }, [session.messages.length, started]);

  useEffect(() => {
    if (!active) return;
    const timer = setInterval(async () => {
      const response = await fetch(`/api/tutor/sessions/${session.id}`).catch(() => null);
      if (!response?.ok) return;
      const body = (await response.json()) as { session: SessionView };
      setSession(body.session);
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [session.id, active]);

  async function post(url: string, payload?: unknown): Promise<boolean> {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: payload ? { "content-type": "application/json" } : undefined,
        body: payload ? JSON.stringify(payload) : undefined,
      });
      const body = (await response.json().catch(() => null)) as
        | { session?: SessionView; error?: { message?: string } }
        | null;
      if (!response.ok || !body?.session) {
        setError(body?.error?.message ?? t("error.generic"));
        return false;
      }
      setSession(body.session);
      return true;
    } catch {
      setError(t("error.generic"));
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function send(event: FormEvent) {
    event.preventDefault();
    const text = input.trim();
    if (!text) return;
    setInput("");
    setStarted(true);
    const ok = await post(`/api/tutor/sessions/${session.id}/messages`, { content: text });
    if (!ok) setInput(text);
  }

  /** A coaching turn. The reply arrives in the transcript, like any other turn. */
  async function askCoach(mode: CoachPanel | "rephrase") {
    const ok = await post(`/api/tutor/sessions/${session.id}/coach`, { mode, text: coachText });
    if (!ok) return;
    setPanel(null);
    setCoachText("");
    setStarted(true);
  }

  /** Open or close the box of a coaching turn. What was typed for another turn is cleared. */
  function togglePanel(mode: CoachPanel) {
    setPanel(mode === panel ? null : mode);
    setCoachText("");
  }
  const open = COACH_TURNS.find((turn): turn is CoachTurnWithBox => turn.mode !== "rephrase" && turn.mode === panel) ?? null;

  // Stay on the page: the ended session shows the recap of what the student did.
  // After some work, the student may write one sentence about what they learned first.
  async function end(withReflection?: string) {
    const ok = await post(
      `/api/tutor/sessions/${session.id}/end`,
      withReflection === undefined ? undefined : { reflection: withReflection },
    );
    if (ok) {
      setReflecting(false);
      setReflection("");
    }
  }

  function requestEnd() {
    const studentMessages = session.messages.filter((message) => message.role === "student").length;
    if (studentMessages >= 2 && !reflecting) {
      setReflecting(true);
      return;
    }
    void end();
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-ink">{session.spaceTitle}</h1>
          <p className="text-sm text-ink-2">{session.className}</p>
        </div>
        <div className="flex items-center gap-2">
          {active ? (
            <span className="rounded-full bg-surface-2 px-3 py-1 text-sm text-ink-2">
              {t("tutor.timeLeft")}: {session.minutesLeft} {t("common.minutes")}
            </span>
          ) : null}
          <StatusBadge status={session.status} />
        </div>
      </div>

      <Banner tone="info" className="mb-4">
        {disclosure}
      </Banner>

      <Transcript
        messages={session.messages}
        endRef={endRef}
        labels={{
          student: t("tutor.student"),
          teacher: t("tutor.teacher"),
          tutor: `${t("app.name")} · AI`,
          conversation: t("tutor.transcript"),
          recap: `${t("app.name")} · AI · ${t("ai.recap")}`,
        }}
      />

      {error ? (
        <Banner tone="critical" role="alert" className="mt-4">
          {error}
        </Banner>
      ) : null}

      {active && !reflecting ? (
        <div className="mt-4 space-y-2">
          <p className="text-sm text-ink-2">{t("coach.note")}</p>
          <div className="flex flex-wrap gap-2">
            {COACH_TURNS.map((turn) =>
              turn.mode === "rephrase" ? (
                <Button key={turn.mode} variant="secondary" size="sm" onClick={() => void askCoach("rephrase")} disabled={busy}>
                  {t(turn.button)}
                </Button>
              ) : (
                <Button
                  key={turn.mode}
                  variant="secondary"
                  size="sm"
                  onClick={() => togglePanel(turn.mode)}
                  disabled={busy}
                  aria-expanded={panel === turn.mode}
                >
                  {t(turn.button)}
                </Button>
              ),
            )}
          </div>
          {open ? (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void askCoach(open.mode);
              }}
              className="space-y-2 rounded-md border border-line bg-surface p-3"
            >
              <label htmlFor="coach-text" className="block text-sm font-medium text-ink">
                {t(open.label)}
              </label>
              <textarea
                id="coach-text"
                rows={open.rows}
                maxLength={open.maxLength}
                value={coachText}
                onChange={(event) => setCoachText(event.target.value)}
                className={inputClasses}
                disabled={busy}
              />
              <div className="flex flex-wrap gap-2">
                <Button type="submit" size="sm" disabled={busy || !coachText.trim()} aria-busy={busy}>
                  {t("coach.ask")}
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setPanel(null)} disabled={busy}>
                  {t("coach.cancel")}
                </Button>
              </div>
            </form>
          ) : null}
        </div>
      ) : null}

      {active && reflecting ? (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void end(reflection);
          }}
          className="mt-4 space-y-2 rounded-md border border-line bg-surface p-3"
        >
          <label htmlFor="reflection" className="block text-sm font-medium text-ink">
            {t("coach.reflectionTitle")}
          </label>
          <p className="text-sm text-ink-2">{t("coach.reflectionLabel")}</p>
          <textarea
            id="reflection"
            rows={2}
            maxLength={1000}
            value={reflection}
            onChange={(event) => setReflection(event.target.value)}
            className={inputClasses}
            disabled={busy}
          />
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={busy || reflection.trim().length < 3} aria-busy={busy}>
              {t("coach.reflectionSend")}
            </Button>
            <Button variant="ghost" onClick={() => void end()} disabled={busy}>
              {t("coach.reflectionSkip")}
            </Button>
          </div>
        </form>
      ) : null}

      {active && !reflecting ? (
        <form onSubmit={send} className="mt-4 space-y-2">
          <label htmlFor="tutor-message" className="block text-sm font-medium text-ink">
            {t("tutor.placeholder")}
          </label>
          <textarea
            id="tutor-message"
            rows={2}
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                void send(event);
              }
            }}
            className={inputClasses}
            disabled={busy}
          />
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={busy || !input.trim()} aria-busy={busy}>
              {t("tutor.send")}
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                setStarted(true);
                void post(`/api/tutor/sessions/${session.id}/help`);
              }}
              disabled={busy || session.helpRequested}
            >
              {t("tutor.askTeacher")}
            </Button>
            <Button variant="ghost" onClick={requestEnd} disabled={busy}>
              {t("tutor.endSession")}
            </Button>
          </div>
        </form>
      ) : (
        <div className="mt-4 space-y-3">
          <p className="text-ink-2">{t("tutor.ended")}</p>
          <ButtonLink href="/student/tutor" variant="secondary">
            {t("ai.backToTutor")}
          </ButtonLink>
        </div>
      )}
    </div>
  );
}
