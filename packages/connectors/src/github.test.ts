import { describe, expect, it } from "vitest";
import { normalizeGitHubRepository } from "./github";

const baseRepository = { id: 42, name: "portfolio", full_name: "student/portfolio", html_url: "https://github.com/student/portfolio", description: "Career portfolio", language: "TypeScript", fork: false, archived: false, created_at: "2026-07-01T00:00:00Z", pushed_at: "2026-07-20T00:00:00Z", visibility: "public" as const };

describe("GitHub project normalization", () => {
  it("creates verified project evidence with mapped language skills", () => {
    const achievement = normalizeGitHubRepository(baseRepository);
    expect(achievement).toEqual(expect.objectContaining({ source: "GitHub", category: "project", verification: "verified", externalId: "42" }));
    expect(achievement?.skills).toEqual([expect.objectContaining({ skillId: "typescript" })]);
  });

  it("ignores forked and archived repositories", () => {
    expect(normalizeGitHubRepository({ ...baseRepository, fork: true })).toBeUndefined();
    expect(normalizeGitHubRepository({ ...baseRepository, archived: true })).toBeUndefined();
  });
});
