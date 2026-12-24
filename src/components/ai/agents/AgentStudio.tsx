"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { CopyDraftButton, DraftPanel } from "@/components/ai/DraftPanel";
import { ProviderNote } from "@/components/ai/ProviderNote";
import { RateDraft } from "@/components/ai/RateDraft";
import { SummaryList } from "@/components/ai/SummaryList";
import { useAiCall } from "@/components/ai/useAiCall";
import { draftText, isRecord, plain, Section } from "@/components/ai/tools/DraftView";
import type { StudioTool } from "@/components/ai/tools/types";
import { Button, inputClasses } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { Field } from "@/components/ui/Field";
import { StatusBadge } from "@/components/ui/StatusBadge";
import type { DictKey } from "@/lib/i18n/translate";
import type { AgentActionView, AgentRunView, AgentStepView } from "@/lib/services/ai/agents";

/**
 * One agent's page: the form that starts a run, and the run itself as it
 * arrives, one step per request. Every draft is shown as a draft. What an
 * agent proposes is shown with the exact words or fields it would use, and
 * nothing happens until the person who started the run approves it.
 */

export interface AgentInfo {
  id: string;
  scope: string;
  inputs: { name: string; required: boolean; maxLength: number }[];
  tools: string[];
  proposes: string[];
}

interface Props {
  agent: AgentInfo;
  /** The studio description of each tool the agent may call, by feature name, for showing a draft. */
  descriptors: Record<string, StudioTool>;
  /** The language of the school's system, which the drafts are written in whichever language the interface is read in. */
  lang: string;
  classes?: { id: string; name: string }[];
  assignments?: { id: string; classId: string; title: string }[];
  students?: { id: string; classId: string; name: string }[];
  children?: { id: string; name: string }[];
  /** A run opened from the list, to look at or to go on with. */
  initialRun?: AgentRunView | null;
}

const INPUT_LABELS: Record<string, DictKey> = {
  topic: "tools.input.topic",
  notes: "tools.input.notes",
  scenario: "tools.input.scenario",
};

const LOCALES = ["en", "es", "zh"] as const;

export function AgentStudio({
  agent,
  descriptors,
  lang,
  classes = [],
  assignments = [],
  students = [],
  children = [],
  initialRun = null,
}: Props) {
  const { t } = useLanguage();
  const router = useRouter();
  const [classId, setClassId] = useState(classes[0]?.id ?? "");
  const [itemId, setItemId] = useState("");
  const [values, setValues] = useState<Record<string, string>>({});
  const [run, setRun] = useState<AgentRunView | null>(initialRun);
  const [driving, setDriving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [edits, setEdits] = useState<Record<string, Record<string, unknown>>>({});
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  const { busy, error, run: call, clearError } = useAiCall<{ run: AgentRunView }>();
  // The run on screen. A reply that arrives after the person has gone back to the form, or
  // discarded the run, is not shown.
  const shown = useRef<string | null>(initialRun?.id ?? null);

  const scope = agent.scope;
  const items =
    scope === "assignment"
      ? assignments.filter((entry) => entry.classId === classId).map((entry) => ({ id: entry.id, name: entry.title }))
      : scope === "student"
        ? students.filter((entry) => entry.classId === classId).map((entry) => ({ id: entry.id, name: entry.name }))
        : scope === "child"
          ? children
          : [];
  const currentItem = items.some((entry) => entry.id === itemId) ? itemId : (items[0]?.id ?? "");
  const needsClass = scope === "class" || scope === "assignment" || scope === "student";
  const ready =
    (!needsClass || Boolean(classId)) &&
    (scope === "class" || scope === "school" || Boolean(currentItem)) &&
    agent.inputs.every((field) => !field.required || (values[field.name] ?? "").trim() !== "");

  function show(next: AgentRunView | null) {
    shown.current = next?.id ?? null;
    setRun(next);
  }

  /** Leave the run: back to the form, with the address cleaned of the run it was opened with. */
  function leave() {
    setEdits({});
    setConfirmDiscard(false);
    setFailed(null);
    clearError();
    router.replace(window.location.pathname);
  }

  /** Take steps until the run stops: one request per step, each shown as it arrives. */
  async function drive(first: AgentRunView) {
    setDriving(true);
    try {
      let current = first;
      while (current.status === "running" && shown.current === first.id) {
        const next = await call(`/api/agents/runs/${current.id}/advance`);
        if (!next || shown.current !== first.id) return;
        current = next.run;
        show(current);
      }
    } finally {
      setDriving(false);
    }
  }

  async function start(event: FormEvent) {
    event.preventDefault();
    if (!ready) return;
    setNotice(null);
    setFailed(null);
    const body: Record<string, unknown> = { agent: agent.id };
    for (const field of agent.inputs) {
      const raw = (values[field.name] ?? "").trim();
      if (raw) body[field.name] = raw;
    }
    if (needsClass) body.classId = classId;
    if (scope === "assignment") body.assignmentId = currentItem;
    if (scope === "student" || scope === "child") body.studentId = currentItem;
    const started = await call("/api/agents", body);
    if (!started) return;
    show(started.run);
    await drive(started.run);
  }

  async function discard() {
    if (!run) return;
    // The first click asks; the second deletes. A run holds drafts a person may want to keep.
    if (!confirmDiscard) {
      setConfirmDiscard(true);
      return;
    }
    setConfirmDiscard(false);
    setFailed(null);
    clearError();
    const response = await fetch(`/api/agents/runs/${run.id}`, { method: "DELETE" });
    if (!response.ok) {
      setFailed(t("error.generic"));
      return;
    }
    show(null);
    setNotice(t("agents.run.discarded"));
    leave();
  }

  async function decide(action: AgentActionView, decision: "approve" | "reject") {
    const id = run?.id;
    if (!id) return;
    const next = await call(`/api/agents/runs/${id}/actions/${action.id}`, {
      decision,
      payload: edits[action.id] ?? action.payload,
    });
    if (next && shown.current === id) show(next.run);
  }

  function edit(action: AgentActionView, key: string, value: unknown) {
    setEdits((current) => ({ ...current, [action.id]: { ...action.payload, ...(current[action.id] ?? {}), [key]: value } }));
  }

  if (run) {
    return (
      <RunView
        run={run}
        agent={agent}
        descriptors={descriptors}
        lang={lang}
        driving={driving}
        busy={busy}
        error={error ?? failed}
        edits={edits}
        confirmDiscard={confirmDiscard}
        onEdit={edit}
        onContinue={() => void drive(run)}
        onNewRun={() => {
          show(null);
          setNotice(null);
          leave();
        }}
        onKeep={() => setConfirmDiscard(false)}
        onDiscard={() => void discard()}
        onDecide={(action, decision) => void decide(action, decision)}
      />
    );
  }

  return (
    <div className="space-y-4">
      <form onSubmit={start} className="space-y-4 rounded-lg border border-line bg-surface p-4">
        <p className="text-sm text-ink-2">{t("tools.studio.language")}</p>

        {needsClass ? (
          <Field label={t("tools.studio.class")} htmlFor="agent-class" required>
            <select id="agent-class" value={classId} onChange={(event) => setClassId(event.target.value)} disabled={busy} className={inputClasses}>
              {classes.map((cls) => (
                <option key={cls.id} value={cls.id}>
                  {cls.name}
                </option>
              ))}
            </select>
          </Field>
        ) : null}

        {scope === "assignment" || scope === "student" || scope === "child" ? (
          <Field
            label={t(scope === "assignment" ? "tools.studio.assignment" : scope === "student" ? "tools.studio.student" : "tools.studio.child")}
            htmlFor="agent-item"
            required
          >
            {items.length === 0 ? (
              <p className="text-sm text-ink-2">
                {t(scope === "child" ? "agents.form.noChildren" : scope === "assignment" ? "tools.studio.noAssignments" : "tools.studio.noStudents")}
              </p>
            ) : (
              <select id="agent-item" value={currentItem} onChange={(event) => setItemId(event.target.value)} disabled={busy} className={inputClasses}>
                {items.map((entry) => (
                  <option key={entry.id} value={entry.id}>
                    {entry.name}
                  </option>
                ))}
              </select>
            )}
          </Field>
        ) : null}

        {agent.inputs.map((field) => {
          const id = `agent-${field.name}`;
          return (
            <Field
              key={field.name}
              label={t(INPUT_LABELS[field.name] ?? "tools.input.notes")}
              htmlFor={id}
              hint={field.name === "notes" ? t("tools.studio.notesHint") : undefined}
              required={field.required}
            >
              {field.name === "notes" ? (
                <textarea
                  id={id}
                  value={values[field.name] ?? ""}
                  onChange={(event) => setValues({ ...values, [field.name]: event.target.value })}
                  disabled={busy}
                  rows={3}
                  maxLength={field.maxLength}
                  className={inputClasses}
                />
              ) : (
                <input
                  id={id}
                  type="text"
                  value={values[field.name] ?? ""}
                  onChange={(event) => setValues({ ...values, [field.name]: event.target.value })}
                  disabled={busy}
                  maxLength={field.maxLength}
                  className={inputClasses}
                />
              )}
            </Field>
          );
        })}

        <Button type="submit" disabled={busy || !ready} aria-busy={busy}>
          {t("agents.start")}
        </Button>
        {error || failed ? (
          <p role="alert" className="text-sm text-[#b42318]">
            {error ?? failed}
          </p>
        ) : null}
        {notice ? (
          <p role="status" className="text-sm text-ink-2">
            {notice}
          </p>
        ) : null}
      </form>
    </div>
  );
}

/* --------------------------------------------------------------------- run */

interface RunProps {
  run: AgentRunView;
  agent: AgentInfo;
  descriptors: Record<string, StudioTool>;
  lang: string;
  driving: boolean;
  busy: boolean;
  error: string | null;
  edits: Record<string, Record<string, unknown>>;
  confirmDiscard: boolean;
  onEdit: (action: AgentActionView, key: string, value: unknown) => void;
  onContinue: () => void;
  onNewRun: () => void;
  onKeep: () => void;
  onDiscard: () => void;
  onDecide: (action: AgentActionView, decision: "approve" | "reject") => void;
}

function RunView({
  run,
  agent,
  descriptors,
  lang,
  driving,
  busy,
  error,
  edits,
  confirmDiscard,
  onEdit,
  onContinue,
  onNewRun,
  onKeep,
  onDiscard,
  onDecide,
}: RunProps) {
  const { t } = useLanguage();
  const heading = useRef<HTMLHeadingElement>(null);
  const issues = run.issues;
  const finished = run.status === "done" || run.status === "needs_approval";
  // The form is replaced by the run, so the run's own heading takes the focus.
  useEffect(() => {
    heading.current?.focus();
  }, []);

  return (
    <div className="space-y-4">
      <Card>
        <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 ref={heading} tabIndex={-1} className="text-lg font-semibold text-ink outline-none">
              {t(`agents.${run.agent}.title` as DictKey)}
            </h2>
            {run.goal ? (
              <p className="mt-0.5 text-sm text-ink-2">
                {t("agents.run.goal")}: {run.goal}
              </p>
            ) : null}
          </div>
          {/* The one live region of a run: it says where the run is, and never a whole draft. */}
          <span role="status">
            <StatusBadge status={run.status} label={run.status === "done" ? t("agents.run.finished") : undefined} />
          </span>
        </div>
        {run.notes ? (
          <p className="text-sm text-ink-2">
            {t("agents.run.notes")}: {run.notes}
          </p>
        ) : null}
        <p className="mt-1 text-sm text-ink-2">{t("agents.run.plannedWith", { provider: run.provider, model: run.model ?? "" })}</p>
        {driving ? <p className="mt-2 text-sm text-ink">{t("agents.run.working")}</p> : null}
        {run.error ? (
          <p role="alert" className="mt-2 text-sm text-[#b42318]">
            {run.error}
          </p>
        ) : null}
        {run.summary ? <SummaryList title={t("agents.run.summary")} items={[run.summary]} /> : null}
        {error ? (
          <p role="alert" className="mt-2 text-sm text-[#b42318]">
            {error}
          </p>
        ) : null}
        <div className="mt-3 flex flex-wrap gap-2">
          {run.status === "running" && !driving ? (
            <Button onClick={onContinue} disabled={busy}>
              {t("agents.run.continue")}
            </Button>
          ) : null}
          {confirmDiscard ? (
            <>
              <Button variant="danger" onClick={onDiscard} disabled={busy || driving}>
                {t("agents.run.confirmDiscard")}
              </Button>
              <Button variant="secondary" onClick={onKeep} disabled={busy || driving}>
                {t("agents.run.keep")}
              </Button>
            </>
          ) : (
            <>
              <Button variant="secondary" size="sm" onClick={onNewRun} disabled={busy || driving}>
                {t("agents.run.newRun")}
              </Button>
              <Button variant="secondary" size="sm" onClick={onDiscard} disabled={busy || driving}>
                {t("agents.run.discard")}
              </Button>
            </>
          )}
        </div>
      </Card>

      <Card>
        <CardHeader title={t("agents.run.plan")} />
        <ol className="space-y-2">
          {run.plan.map((entry) => (
            <li key={entry.tool} className="flex flex-wrap items-start justify-between gap-2 text-sm">
              <span className="text-ink">{t(`feature.${entry.tool}` as DictKey)}</span>
              <StatusBadge status={entry.status} />
            </li>
          ))}
        </ol>
      </Card>

      {issues.length > 0 || finished ? (
        <Card>
          <CardHeader title={t("agents.run.issues")} />
          {issues.length === 0 ? (
            <p className="text-sm text-ink-2">{t("agents.run.noIssues")}</p>
          ) : (
            <ul className="list-disc space-y-1 pl-5 text-sm text-ink">
              {issues.map((issue) => (
                <li key={`${issue.stepId}-${issue.check.id}`}>
                  {t(`feature.${issue.tool}` as DictKey)}: {t(`agents.check.${issue.check.id}` as DictKey, issue.check.vars)}
                </li>
              ))}
            </ul>
          )}
        </Card>
      ) : null}

      {run.steps.map((step) => (
        <StepCard key={step.id} step={step} descriptor={descriptors[step.tool]} lang={lang} />
      ))}

      {run.status === "running" ? null : (
        <ActionsCard run={run} canPropose={agent.proposes.length > 0} busy={busy} edits={edits} onEdit={onEdit} onDecide={onDecide} />
      )}
    </div>
  );
}

function StepCard({ step, descriptor, lang }: { step: AgentStepView; descriptor: StudioTool | undefined; lang: string }) {
  const { t } = useLanguage();
  const name = t(`feature.${step.tool}` as DictKey);
  const title = step.kind === "repair" ? `${name} · ${t("agents.run.correction")}` : name;
  const data = isRecord(step.data) ? step.data : null;
  const failed = step.checks.filter((check) => !check.ok);
  const figures = Object.entries(step.figures).map(([key, value]) => `${key}: ${plain(value)}`);

  return (
    <Card>
      <CardHeader title={title} action={<StatusBadge status={step.status} />} />
      {step.message ? <p className="text-sm text-ink-2">{step.message}</p> : null}
      {step.status === "superseded" ? <p className="text-sm text-ink-2">{t("agents.run.replaced")}</p> : null}
      {step.provider ? <ProviderNote provider={step.provider} model={step.model ?? ""} fallback={step.fallback} /> : null}
      {failed.length > 0 ? (
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-ink">
          {failed.map((check) => (
            <li key={check.id}>{t(`agents.check.${check.id}` as DictKey, check.vars)}</li>
          ))}
        </ul>
      ) : null}
      {figures.length > 0 ? <SummaryList title={t("agents.run.figures")} items={figures} /> : null}
      {step.notes ? (
        <details className="mt-2 text-sm">
          <summary className="cursor-pointer text-ink-2">{t("agents.run.given")}</summary>
          {/* The notes are in the language of the school's system, like the draft. */}
          <p lang={lang} className="mt-1 whitespace-pre-line text-ink-2">
            {step.notes}
          </p>
        </details>
      ) : null}

      {step.status === "done" && data ? (
        <div className="mt-3" lang={lang}>
          {/* A step's draft is not a live region: a run would otherwise read every draft aloud as it arrived. */}
          <DraftPanel
            title={title}
            note={descriptor ? t(descriptor.noteKey) : step.tool === "class_update" ? t("agents.action.send_class_update.about") : undefined}
            live={false}
          >
            {descriptor ? (
              descriptor.sections.map((section) => <Section key={section.key} section={section} data={data} t={t} />)
            ) : (
              <ClassUpdateDraft data={data} />
            )}
            <div className="flex flex-wrap gap-2">
              <CopyDraftButton text={descriptor ? draftText(descriptor, data, t) : plain(data)} />
            </div>
            <RateDraft feature={step.tool} />
          </DraftPanel>
        </div>
      ) : null}
    </Card>
  );
}

/** The class update has no studio description: its three languages are shown side by side. */
function ClassUpdateDraft({ data }: { data: Record<string, unknown> }) {
  const { t } = useLanguage();
  const body = isRecord(data.body) ? data.body : {};
  return (
    <div className="space-y-2 text-sm">
      <p className="font-medium text-ink">{plain(data.subject)}</p>
      {LOCALES.map((locale) => (
        <div key={locale}>
          <h3 className="text-sm font-medium text-ink">{t(`agents.action.body.${locale}` as DictKey)}</h3>
          <p lang={locale} className="mt-1 whitespace-pre-line text-ink">
            {plain(body[locale])}
          </p>
        </div>
      ))}
      {data.teacherNote ? <p className="text-ink-2">{plain(data.teacherNote)}</p> : null}
    </div>
  );
}

/* ----------------------------------------------------------------- actions */

function ActionsCard({
  run,
  canPropose,
  busy,
  edits,
  onEdit,
  onDecide,
}: {
  run: AgentRunView;
  canPropose: boolean;
  busy: boolean;
  edits: Record<string, Record<string, unknown>>;
  onEdit: (action: AgentActionView, key: string, value: unknown) => void;
  onDecide: (action: AgentActionView, decision: "approve" | "reject") => void;
}) {
  const { t } = useLanguage();
  return (
    <Card>
      <CardHeader title={t("agents.action.title")} />
      {run.actions.length === 0 ? (
        <p className="text-sm text-ink-2">{t(canPropose ? "agents.action.noneThisRun" : "agents.action.none")}</p>
      ) : (
        <div className="space-y-4">
          {run.actions.map((action) => {
            const proposed = action.status === "proposed";
            return (
              <div key={action.id} className="space-y-3 rounded-md border border-line p-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h3 className="font-medium text-ink">{t(`agents.action.${action.kind}` as DictKey)}</h3>
                  <StatusBadge status={action.status} />
                </div>
                <p className="text-sm text-ink-2">{t(`agents.action.${action.kind}.about` as DictKey)}</p>
                {/* What was decided stays on the page, as it stood when the person decided. */}
                <ActionFields
                  action={action}
                  payload={proposed ? (edits[action.id] ?? action.payload) : action.payload}
                  disabled={!proposed}
                  onEdit={onEdit}
                />
                {proposed ? (
                  <div className="flex flex-wrap gap-2">
                    <Button onClick={() => onDecide(action, "approve")} disabled={busy}>
                      {t("agents.action.approve")}
                    </Button>
                    <Button variant="secondary" onClick={() => onDecide(action, "reject")} disabled={busy}>
                      {t("agents.action.reject")}
                    </Button>
                  </div>
                ) : (
                  <ActionResult action={action} />
                )}
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}

/** The fields of a proposal: for a person to change before approving it, and to read afterwards. */
function ActionFields({
  action,
  payload,
  disabled,
  onEdit,
}: {
  action: AgentActionView;
  payload: Record<string, unknown>;
  disabled: boolean;
  onEdit: (action: AgentActionView, key: string, value: unknown) => void;
}) {
  const { t } = useLanguage();
  const id = (key: string) => `action-${action.id}-${key}`;
  const text = (key: string): string => (typeof payload[key] === "string" ? (payload[key] as string) : "");
  const lines = (key: string, label: string, maxLength: number, rows = 4) => (
    <Field key={key} label={label} htmlFor={id(key)}>
      <textarea
        id={id(key)}
        value={text(key)}
        onChange={(event) => onEdit(action, key, event.target.value)}
        maxLength={maxLength}
        rows={rows}
        disabled={disabled}
        className={inputClasses}
      />
    </Field>
  );

  if (action.kind === "send_class_update") {
    const body = isRecord(payload.body) ? payload.body : {};
    return (
      <div className="space-y-3">
        <Field label={t("agents.action.subject")} htmlFor={id("subject")}>
          <input
            id={id("subject")}
            type="text"
            value={text("subject")}
            onChange={(event) => onEdit(action, "subject", event.target.value)}
            maxLength={200}
            disabled={disabled}
            className={inputClasses}
          />
        </Field>
        {LOCALES.map((locale) => (
          <Field key={locale} label={t(`agents.action.body.${locale}` as DictKey)} htmlFor={id(`body-${locale}`)}>
            <textarea
              id={id(`body-${locale}`)}
              lang={locale}
              value={typeof body[locale] === "string" ? (body[locale] as string) : ""}
              onChange={(event) => onEdit(action, "body", { ...body, [locale]: event.target.value })}
              maxLength={4000}
              rows={6}
              disabled={disabled}
              className={inputClasses}
            />
          </Field>
        ))}
      </div>
    );
  }

  if (action.kind === "save_support_plan") {
    const tier = typeof payload.tier === "number" ? payload.tier : 1;
    return (
      <div className="space-y-3">
        <Field label={t("agents.action.tier")} htmlFor={id("tier")}>
          <select
            id={id("tier")}
            value={tier}
            onChange={(event) => onEdit(action, "tier", Number(event.target.value))}
            disabled={disabled}
            className={inputClasses}
          >
            {[1, 2, 3].map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </Field>
        {isRecord(payload.replaces) ? (
          <SummaryList
            title={t("agents.action.replaces")}
            items={[`${t("agents.action.tier")} ${plain(payload.replaces.tier)}`, `${t("agents.action.goal")}: ${plain(payload.replaces.goal)}`, `${t("agents.action.strategy")}: ${plain(payload.replaces.strategy)}`]}
          />
        ) : null}
        <Field label={t("agents.action.goal")} htmlFor={id("goal")} required>
          <input
            id={id("goal")}
            type="text"
            value={text("goal")}
            onChange={(event) => onEdit(action, "goal", event.target.value)}
            maxLength={300}
            disabled={disabled}
            className={inputClasses}
          />
        </Field>
        {lines("strategy", t("agents.action.strategy"), 1000, 5)}
      </div>
    );
  }

  if (action.kind === "create_form_draft") {
    const fields = Array.isArray(payload.fields) ? payload.fields : [];
    return (
      <div className="space-y-3">
        <Field label={t("agents.action.formTitle")} htmlFor={id("title")}>
          <input
            id={id("title")}
            type="text"
            value={text("title")}
            onChange={(event) => onEdit(action, "title", event.target.value)}
            maxLength={200}
            disabled={disabled}
            className={inputClasses}
          />
        </Field>
        {lines("description", t("agents.action.formDescription"), 2000, 8)}
        <Field label={t("agents.action.dueDate")} htmlFor={id("dueDate")}>
          <input
            id={id("dueDate")}
            type="date"
            value={text("dueDate")}
            onChange={(event) => onEdit(action, "dueDate", event.target.value)}
            disabled={disabled}
            className={inputClasses}
          />
        </Field>
        <SummaryList
          title={t("agents.action.fields")}
          items={fields.map((field) => (isRecord(field) ? plain(field.label) : plain(field)))}
        />
      </div>
    );
  }

  return null;
}

/** What happened once a person decided. It takes the focus, because the buttons it replaces are gone. */
function ActionResult({ action }: { action: AgentActionView }) {
  const { t } = useLanguage();
  const result = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    result.current?.focus();
  }, []);

  const className = "text-sm text-ink outline-none";
  if (action.status === "rejected") {
    return (
      <p ref={result} tabIndex={-1} role="status" className={`${className} text-ink-2`}>
        {t("agents.action.rejected")}
      </p>
    );
  }
  const outcome = action.result ?? {};
  if (action.kind === "send_class_update") {
    return (
      <p ref={result} tabIndex={-1} role="status" className={className}>
        {t("agents.action.sent", { sent: plain(outcome.sent), students: plain(outcome.students) })}
      </p>
    );
  }
  if (action.kind === "save_support_plan") {
    return (
      <p ref={result} tabIndex={-1} role="status" className={className}>
        {outcome.updated === true ? t("agents.action.planReplaced") : t("agents.action.planSaved")}
      </p>
    );
  }
  if (action.kind === "create_form_draft") {
    return (
      <p ref={result} tabIndex={-1} role="status" className={className}>
        {t("agents.action.formCreated")}{" "}
        <Link href="/leader/forms" className="text-brand hover:underline">
          /leader/forms
        </Link>
      </p>
    );
  }
  return null;
}
