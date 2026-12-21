import type { RefObject } from "react";
import { cn } from "@/components/ui/cn";
import type { MessageRole } from "@/lib/types";

export interface TranscriptMessage {
  id: string;
  role: MessageRole;
  content: string;
  meta?: Record<string, unknown>;
}

export interface TranscriptLabels {
  student: string;
  teacher: string;
  tutor: string;
  conversation: string;
  /** Label for the end-of-session recap, when one is present. */
  recap?: string;
}

/**
 * A tutor conversation as a log. Used by the student chat and by the teacher
 * view, so both show the same messages in the same way. Each message is
 * labelled with who wrote it: the AI tutor is always named as such.
 */
export function Transcript({
  messages,
  labels,
  endRef,
}: {
  messages: TranscriptMessage[];
  labels: TranscriptLabels;
  endRef?: RefObject<HTMLDivElement | null>;
}) {
  return (
    <>
    <div role="log" aria-live="polite" aria-label={labels.conversation}>
    <ol className="space-y-3">
      {messages.map((message) => (
        <li
          key={message.id}
          className={cn(
            "flex",
            message.role === "student" && "justify-end",
            message.role === "system" && "justify-center",
          )}
        >
          {message.role === "system" ? (
            <p className="rounded-md bg-surface-2 px-3 py-2 text-sm text-ink-2">{message.content}</p>
          ) : (
            <div
              className={cn(
                "max-w-[85%] rounded-lg border px-3 py-2",
                message.role === "student" && "border-brand-soft bg-brand-soft text-ink",
                message.role === "tutor" && "border-line bg-surface text-ink",
                message.role === "teacher" && "border-good bg-good-soft text-ink",
              )}
            >
              <p className="mb-1 text-xs font-medium text-ink-2">
                {message.role === "student"
                  ? labels.student
                  : message.role === "teacher"
                    ? labels.teacher
                    : message.meta?.recap === true && labels.recap
                      ? labels.recap
                      : labels.tutor}
              </p>
              <p className="whitespace-pre-wrap">{message.content}</p>
            </div>
          )}
        </li>
      ))}
    </ol>
    </div>
    {endRef ? <div ref={endRef} /> : null}
    </>
  );
}
