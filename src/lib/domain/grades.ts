import type { Question } from "@/lib/types";

export interface QuestionResult {
  questionId: string;
  /** false = wrong, true = correct, null = needs a teacher's judgement. */
  correct: boolean | null;
  earned: number;
  possible: number;
}

export interface ScoreResult {
  score: number;
  maxScore: number;
  breakdown: QuestionResult[];
}

function normalize(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[.。]+$/u, "")
    .replace(/\s+/g, "");
}

/**
 * Grade one answer. Multiple-choice answers are the option index as a string.
 * A short answer that does not match the accepted list is returned as `null`
 * so that a person, not a rule, decides.
 */
export function gradeAnswer(question: Question, raw: string | undefined): boolean | null {
  if (raw === undefined || raw.trim() === "") return false;
  if (question.type === "multiple_choice") {
    return Number(raw) === question.correctIndex;
  }
  const accepted = question.acceptedAnswers ?? [];
  if (accepted.length === 0) return null;
  const answer = normalize(raw);
  return accepted.some((candidate) => normalize(candidate) === answer);
}

export function scoreSubmission(
  questions: Question[],
  answers: Record<string, string>,
): ScoreResult {
  const breakdown = questions.map((question) => {
    const correct = gradeAnswer(question, answers[question.id]);
    return {
      questionId: question.id,
      correct,
      earned: correct === true ? question.points : 0,
      possible: question.points,
    };
  });
  return {
    score: breakdown.reduce((sum, item) => sum + item.earned, 0),
    maxScore: breakdown.reduce((sum, item) => sum + item.possible, 0),
    breakdown,
  };
}

export function percentOf(score: number | null, maxScore: number | null): number | null {
  if (score === null || maxScore === null || maxScore <= 0) return null;
  return score / maxScore;
}

export function completionRate(assigned: number, submitted: number): number {
  if (assigned <= 0) return 1;
  return Math.min(1, Math.max(0, submitted / assigned));
}

export function averagePct(items: { score: number; maxScore: number }[]): number | null {
  const usable = items.filter((item) => item.maxScore > 0);
  if (usable.length === 0) return null;
  const total = usable.reduce((sum, item) => sum + item.score / item.maxScore, 0);
  return total / usable.length;
}

export interface SubjectMastery {
  subject: string;
  pct: number;
  count: number;
}

/** Average score per subject, highest first. */
export function masteryBySubject(
  items: { subject: string; score: number; maxScore: number }[],
): SubjectMastery[] {
  const bySubject = new Map<string, { score: number; maxScore: number; count: number }>();
  for (const item of items) {
    if (item.maxScore <= 0) continue;
    const entry = bySubject.get(item.subject) ?? { score: 0, maxScore: 0, count: 0 };
    entry.score += item.score;
    entry.maxScore += item.maxScore;
    entry.count += 1;
    bySubject.set(item.subject, entry);
  }
  return [...bySubject.entries()]
    .map(([subject, entry]) => ({
      subject,
      pct: entry.score / entry.maxScore,
      count: entry.count,
    }))
    .sort((a, b) => b.pct - a.pct);
}

/** Compare the latest half of the scores with the earlier half. */
export function scoreTrend(points: { date: string; pct: number }[]): "improving" | "steady" | "declining" {
  if (points.length < 4) return "steady";
  const sorted = [...points].sort((a, b) => a.date.localeCompare(b.date));
  const half = Math.floor(sorted.length / 2);
  const mean = (list: { pct: number }[]) => list.reduce((s, p) => s + p.pct, 0) / list.length;
  const delta = mean(sorted.slice(half)) - mean(sorted.slice(0, half));
  return delta >= 0.05 ? "improving" : delta <= -0.05 ? "declining" : "steady";
}

/** Questions as a student may see them: no answers, no explanations. */
export function questionsForStudent(questions: Question[]): Question[] {
  return questions.map((question) => ({
    id: question.id,
    type: question.type,
    prompt: question.prompt,
    points: question.points,
    options: question.options,
  }));
}
