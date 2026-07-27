import { describe, expect, it } from "vitest";
import { generatePortfolio, generateResume } from ".";
import type { Achievement, LearnerProfile, SkillSnapshot } from "../../core/src";

const profile: LearnerProfile = { id: "primary", goal: "cybersecurity", interests: ["security"], studyHours: 10, createdAt: "2026-07-27" };
const achievement: Achievement = { id: "project", source: "GitHub", title: "<Safe Project>", category: "project", occurredAt: "2026-07-27", verification: "verified", evidence: [{ id: "proof", kind: "url", label: "project", uri: "https://example.com/?x=<tag>", capturedAt: "2026-07-27" }], skills: [{ skillId: "python", confidence: 1, contribution: 30 }], metadata: {}, createdAt: "2026-07-27" };
const skills: SkillSnapshot[] = [{ id: "python", name: "Python", score: 70, level: "Demonstrated", evidenceCount: 1, sources: ["GitHub"] }];

describe("career output generators", () => {
  it("creates a resume only from recorded career evidence", () => {
    const resume = generateResume(profile, [achievement], skills);
    expect(resume.content).toContain("<Safe Project>");
    expect(resume.content).toContain("Review before sharing");
  });
  it("escapes generated portfolio content", () => {
    const portfolio = generatePortfolio(profile, [achievement], skills);
    expect(portfolio.content).toContain("&lt;Safe Project&gt;");
    expect(portfolio.content).not.toContain("<Safe Project>");
  });
});
