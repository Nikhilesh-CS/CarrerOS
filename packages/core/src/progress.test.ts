import { describe, expect, it } from "vitest";
import { evaluateAchievementProgress, type Achievement, type RoadmapItem } from ".";

const roadmap: RoadmapItem[] = [
  { id: "linux", semester: 1, title: "Linux Foundations", kind: "skill", description: "", skillIds: ["linux"], prerequisiteIds: [], status: "not-started" },
  { id: "project", semester: 1, title: "Linux Project", kind: "project", description: "", skillIds: ["linux"], prerequisiteIds: ["linux"], status: "not-started" }
];

function achievement(overrides: Partial<Achievement> = {}): Achievement {
  return { id: "evidence-1", source: "Official Connector", title: "Linux course", category: "course", occurredAt: "2026-07-27", verification: "verified", evidence: [{ id: "proof-1", kind: "url", label: "Official record", capturedAt: "2026-07-27" }], skills: [{ skillId: "linux", confidence: 0.9, contribution: 30 }], metadata: {}, createdAt: "2026-07-27", ...overrides };
}

describe("evaluateAchievementProgress", () => {
  it("completes a matching roadmap skill only for strong verified evidence", () => {
    const result = evaluateAchievementProgress(achievement(), roadmap);
    expect(result.roadmap.find((item) => item.id === "linux")?.status).toBe("complete");
    expect(result.updates).toEqual([expect.objectContaining({ roadmapItemId: "linux", outcome: "completed", confidence: 27 })]);
  });

  it("sends user-confirmed matching evidence to review instead of auto-completing", () => {
    const result = evaluateAchievementProgress(achievement({ verification: "user-confirmed" }), roadmap);
    expect(result.roadmap.find((item) => item.id === "linux")?.status).toBe("not-started");
    expect(result.updates).toEqual([expect.objectContaining({ roadmapItemId: "linux", outcome: "review" })]);
  });

  it("never lets a course complete a project just because the skill overlaps", () => {
    const result = evaluateAchievementProgress(achievement(), roadmap);
    expect(result.roadmap.find((item) => item.id === "project")?.status).toBe("not-started");
  });

  it("does not complete a multi-skill step from partial evidence", () => {
    const multiSkill: RoadmapItem[] = [{ id: "web-security", semester: 2, title: "Web Security", kind: "skill", description: "", skillIds: ["cybersecurity", "networking"], prerequisiteIds: [], status: "not-started" }];
    const result = evaluateAchievementProgress(achievement({ skills: [{ skillId: "networking", confidence: 0.9, contribution: 30 }] }), multiSkill);
    expect(result.roadmap[0].status).toBe("not-started");
    expect(result.updates).toEqual([expect.objectContaining({ outcome: "review", reason: expect.stringContaining("part") })]);
  });
});
