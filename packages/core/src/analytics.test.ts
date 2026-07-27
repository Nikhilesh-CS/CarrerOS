import { describe, expect, it } from "vitest";
import { deriveCareerAnalytics, type Achievement, type RoadmapItem } from ".";

const achievement = (id: string, date: string, category: Achievement["category"], verification: Achievement["verification"]): Achievement => ({ id, source: "GitHub", title: id, category, occurredAt: date, verification, evidence: [], skills: [], metadata: {}, createdAt: date });

describe("career analytics", () => {
  it("counts evidence, sources, activity and roadmap completion deterministically", () => {
    const result = deriveCareerAnalytics([achievement("one", "2026-07-01", "project", "verified"), achievement("two", "2026-07-01", "certificate", "user-confirmed")], [{ id: "a", semester: 1, title: "a", kind: "skill", description: "", skillIds: [], prerequisiteIds: [], status: "complete" }, { id: "b", semester: 1, title: "b", kind: "skill", description: "", skillIds: [], prerequisiteIds: [], status: "not-started" }]);
    expect(result).toMatchObject({ totalEvidence: 2, verifiedEvidence: 1, projects: 1, certificates: 1, roadmapCompletion: 50, activeDays: 1, sources: 1 });
  });
});
