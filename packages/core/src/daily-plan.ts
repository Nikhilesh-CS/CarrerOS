import { nextBestAction, type RoadmapItem } from "./roadmap";
import type { SemesterPlanGuardrail } from "./semester";

export interface DailyPlan {
  title: string;
  estimatedMinutes: number;
  reason: string;
  unlocks: string;
}

export function deriveDailyPlan(roadmap: RoadmapItem[], guardrail?: SemesterPlanGuardrail): DailyPlan | undefined {
  const next = nextBestAction(roadmap);
  if (!next) return undefined;
  const estimatedMinutes = Math.min(120, Math.max(30, (guardrail?.maxCareerHours ?? 10) * 12));
  return { title: next.title, estimatedMinutes, reason: guardrail ? guardrail.reason : "This is the next prerequisite-safe roadmap step.", unlocks: next.kind === "project" ? "a portfolio-ready project" : "the next roadmap skill or project" };
}
