/**
 * When a coding mock stops accepting submissions (SPEC §8: the test locks at time-up). Pure.
 * The hall's timer finishes the test in the browser; these rules make the server agree even if that request never
 * arrives, the tab was closed, or a submission was sent late.
 */

/** Allowance for network latency on a submission sent in the last second. Judging time is not counted (see receivedAt). */
export const SUBMIT_GRACE_MS = 5_000;

/** The moment the mock closed or will close: Finish pressed, or start + duration (+ grace), whichever is first. */
export function codingMockEnd(m: { startedAt: Date; submittedAt: Date | null; durationMinutes: number }): Date {
  const timeUp = m.startedAt.getTime() + m.durationMinutes * 60_000 + SUBMIT_GRACE_MS;
  return new Date(m.submittedAt ? Math.min(m.submittedAt.getTime(), timeUp) : timeUp);
}

/** A submission counts towards the mock only if the request arrived before the mock closed. */
export function countsTowardMock(receivedAt: Date, m: { startedAt: Date; submittedAt: Date | null; durationMinutes: number }): boolean {
  return receivedAt.getTime() <= codingMockEnd(m).getTime();
}
