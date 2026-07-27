import type { Achievement } from "./domain";
import type { RoadmapItem } from "./roadmap";

export interface CareerAnalytics {
  totalEvidence: number;
  verifiedEvidence: number;
  projects: number;
  certificates: number;
  roadmapCompletion: number;
  activeDays: number;
  sources: number;
}

export function deriveCareerAnalytics(achievements: Achievement[], roadmap: RoadmapItem[]): CareerAnalytics {
  const activityDays = new Set(achievements.map((achievement) => achievement.occurredAt.slice(0, 10)));
  const completed = roadmap.filter((item) => item.status === "complete").length;
  return {
    totalEvidence: achievements.length,
    verifiedEvidence: achievements.filter((achievement) => achievement.verification === "verified").length,
    projects: achievements.filter((achievement) => achievement.category === "project").length,
    certificates: achievements.filter((achievement) => achievement.category === "certificate").length,
    roadmapCompletion: roadmap.length ? Math.round((completed / roadmap.length) * 100) : 0,
    activeDays: activityDays.size,
    sources: new Set(achievements.map((achievement) => achievement.source)).size
  };
}
