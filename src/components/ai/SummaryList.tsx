import { AiLabel } from "@/components/ui/Card";

/** A titled block inside an AI draft: a sentence or a list of sentences. */
export function SummaryList({
  title,
  items,
  empty,
}: {
  title: string;
  items: string[];
  empty?: string;
}) {
  return (
    <div>
      <h3 className="text-sm font-medium text-ink">{title}</h3>
      {items.length === 0 ? (
        <p className="mt-1 text-sm text-ink-2">{empty}</p>
      ) : items.length === 1 ? (
        <p className="mt-1 text-sm text-ink">{items[0]}</p>
      ) : (
        <ul className="mt-1 list-disc pl-5 text-sm text-ink">
          {items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** The heading of an AI draft: labelled as AI, with a note on who sees it. */
export function AiDraftHeading({ title, note }: { title: string; note?: string }) {
  return (
    <div>
      <p className="text-sm font-medium text-ink">
        <AiLabel>AI</AiLabel> {title}
      </p>
      {note ? <p className="mt-1 text-sm text-ink-2">{note}</p> : null}
    </div>
  );
}

/** A failed AI call. */
export function AiError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="text-sm text-[#b42318]">
      {message}
    </p>
  );
}
