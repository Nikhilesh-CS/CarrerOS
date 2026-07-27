import type { Achievement } from "./domain";
import type { RoadmapProgressUpdate } from "./progress";

export interface ActionMeaning {
  title: string;
  skillEffects: Array<{ skillId: string; confidencePoints: number }>;
  roadmapEffects: string[];
  readinessEffects: string[];
}

export function explainAchievementImpact(achievement: Achievement, updates: RoadmapProgressUpdate[]): ActionMeaning {
  const skillEffects = achievement.skills.map((skill) => ({ skillId: skill.skillId, confidencePoints: Math.round(skill.confidence * skill.contribution) }));
  const completed = updates.filter((update) => update.outcome === "completed");
  const review = updates.filter((update) => update.outcome === "review");
  const readinessEffects = [achievement.category === "project" ? "Portfolio strength improved through documented project evidence." : "Career evidence record strengthened.", achievement.verification === "verified" ? "Verified evidence improved readiness confidence." : "Evidence is awaiting independent verification."];
  return { title: achievement.title, skillEffects, roadmapEffects: [...completed.map((update) => `Roadmap step completed: ${update.roadmapItemId}.`), ...review.map((update) => `Roadmap review suggested: ${update.roadmapItemId}.`)], readinessEffects };
}
