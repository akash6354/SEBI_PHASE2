import { describe, expect, it } from "vitest";
import { normalizeUsername } from "@/lib/identity-rules";

describe("normalizeUsername", () => {
  it("trims and lowercases", () => expect(normalizeUsername("  Akash_1 ")).toBe("akash_1"));
  it("accepts 3..32 of [a-z0-9_-]", () => {
    expect(normalizeUsername("abc")).toBe("abc");
    expect(normalizeUsername("a".repeat(32))).toBe("a".repeat(32));
    expect(normalizeUsername("a-b_c9")).toBe("a-b_c9");
  });
  it("rejects too short, too long and bad characters", () => {
    expect(normalizeUsername("ab")).toBeNull();
    expect(normalizeUsername("a".repeat(33))).toBeNull();
    expect(normalizeUsername("bad name")).toBeNull();
    expect(normalizeUsername("émile")).toBeNull();
    expect(normalizeUsername("a.b.c")).toBeNull();
  });
});
