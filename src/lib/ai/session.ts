/** Time-limit rules for a tutor session. */

export type SessionState = "ok" | "nudge" | "limit";

export const NUDGE_AT = 0.8;

export interface SessionClock {
  /** Milliseconds since the epoch. */
  startedAt: number;
  now: number;
  limitMinutes: number;
}

/** The space's limit plus any minutes a teacher has added for this session. */
export function effectiveLimitMinutes(spaceLimit: number, extraMinutes: number): number {
  return Math.max(0, spaceLimit) + Math.max(0, extraMinutes);
}

export function elapsedSeconds(startedAt: number, now: number): number {
  return Math.max(0, Math.floor((now - startedAt) / 1000));
}

/** `nudge` from 80% of the limit; `limit` at the limit. */
export function sessionState(clock: SessionClock): SessionState {
  if (clock.limitMinutes <= 0) return "ok";
  const elapsedMinutes = (clock.now - clock.startedAt) / 60_000;
  if (elapsedMinutes >= clock.limitMinutes) return "limit";
  if (elapsedMinutes >= clock.limitMinutes * NUDGE_AT) return "nudge";
  return "ok";
}

export function minutesLeft(clock: SessionClock): number {
  const remaining = clock.limitMinutes - (clock.now - clock.startedAt) / 60_000;
  return Math.max(1, Math.ceil(remaining));
}

export function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  return `${hours} h ${minutes % 60} min`;
}
