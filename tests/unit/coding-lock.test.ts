import { describe, expect, it } from "vitest";
import { codingMockEnd, countsTowardMock, SUBMIT_GRACE_MS } from "@/lib/mocks/coding-lock";

const start = new Date("2027-01-01T10:00:00Z");
const at = (ms: number) => new Date(start.getTime() + ms);
const H = 60 * 60_000;

describe("coding mock lock", () => {
  it("closes at start + duration + grace when Finish never arrives", () => {
    const m = { startedAt: start, submittedAt: null, durationMinutes: 180 };
    expect(codingMockEnd(m).getTime()).toBe(at(3 * H + SUBMIT_GRACE_MS).getTime());
    expect(countsTowardMock(at(3 * H), m)).toBe(true);
    expect(countsTowardMock(at(3 * H + SUBMIT_GRACE_MS), m)).toBe(true);
    expect(countsTowardMock(at(3 * H + SUBMIT_GRACE_MS + 1), m)).toBe(false);
  });
  it("closes when Finish was pressed, if that came first", () => {
    const m = { startedAt: start, submittedAt: at(H), durationMinutes: 180 };
    expect(codingMockEnd(m).getTime()).toBe(at(H).getTime());
    expect(countsTowardMock(at(H - 1), m)).toBe(true);
    expect(countsTowardMock(at(H + 1), m)).toBe(false);
  });
  it("a Finish recorded after time-up does not extend the test", () => {
    const m = { startedAt: start, submittedAt: at(5 * H), durationMinutes: 180 };
    expect(codingMockEnd(m).getTime()).toBe(at(3 * H + SUBMIT_GRACE_MS).getTime());
    expect(countsTowardMock(at(4 * H), m)).toBe(false);
  });
});
