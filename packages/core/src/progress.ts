import type { Achievement } from "./domain";
import type { RoadmapItem } from "./roadmap";

export interface RoadmapProgressUpdate {
  roadmapItemId: string;
  achievementId: string;
  outcome: "completed" | "review" | "ignored";
  matchedSkills: string[];
  confidence: number;
  reason: string;
}

export interface ProgressEvaluation {
  updates: RoadmapProgressUpdate[];
  roadmap: RoadmapItem[];
}

const completionThreshold = 20;

function categoryMatches(item: RoadmapItem, achievement: Achievement): boolean {
  if (item.kind === "project") return achievement.category === "project";
  if (item.kind === "practice") return ["lab", "coding", "badge", "course"].includes(achievement.category);
  if (item.kind === "certificate") return achievement.category === "certificate";
  return ["certificate", "course", "badge", "lab", "coding"].includes(achievement.category);
}

function evidenceConfidence(achievement: Achievement, matchingSkills: string[]): number {
  const values = achievement.skills.filter((skill) => matchingSkills.includes(skill.skillId)).map((skill) => skill.confidence * skill.contribution);
  return Math.round(Math.min(...values));
}

/**
 * Deterministically maps one normalized achievement to roadmap progress.
 * Only a verified, category-compatible, sufficiently strong evidence record can auto-complete a step.
 * User-confirmed or weaker evidence is retained as a review recommendation rather than silently advancing progress.
 */
export function evaluateAchievementProgress(achievement: Achievement, roadmap: RoadmapItem[]): ProgressEvaluation {
  const updates: RoadmapProgressUpdate[] = [];
  const changed = roadmap.map((item) => {
    if (item.status === "complete" || !categoryMatches(item, achievement)) return item;
    const matchedSkills = item.skillIds.filter((skillId) => achievement.skills.some((skill) => skill.skillId === skillId));
    if (!matchedSkills.length) return item;
    const confidence = evidenceConfidence(achievement, matchedSkills);
    if (matchedSkills.length !== item.skillIds.length) {
      updates.push({ roadmapItemId: item.id, achievementId: achievement.id, outcome: "review", matchedSkills, confidence, reason: "Evidence covers only part of this roadmap step's required skill set." });
      return item;
    }
    if (achievement.verification === "verified" && confidence >= completionThreshold) {
      updates.push({ roadmapItemId: item.id, achievementId: achievement.id, outcome: "completed", matchedSkills, confidence, reason: "Verified, category-compatible evidence meets the automatic completion threshold." });
      return { ...item, status: "complete" as const };
    }
    updates.push({ roadmapItemId: item.id, achievementId: achievement.id, outcome: "review", matchedSkills, confidence, reason: achievement.verification !== "verified" ? "Evidence matches, but its source has not been independently verified." : "Evidence matches, but its strength is below the automatic completion threshold." });
    return item;
  });
  return { updates, roadmap: changed };
}
