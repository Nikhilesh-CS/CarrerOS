import type { CareerGoal, RoadmapItem } from "./roadmap";

export type ResourceType = "course" | "documentation" | "practice" | "project-guide" | "reading" | "interview";

export interface LearningResource {
  id: string;
  roadmapItemId: string;
  title: string;
  provider: string;
  type: ResourceType;
  estimatedHours: number;
  description: string;
  verificationHint: string;
}

export interface SkillPack {
  id: string;
  version: string;
  goal: CareerGoal;
  name: string;
  description: string;
  resources: LearningResource[];
  interviewFocus: string[];
  certificationMilestones: string[];
}

export interface NextStepGuidance {
  item: RoadmapItem;
  resources: LearningResource[];
  readiness: "ready" | "build-evidence";
  explanation: string;
}

export function guideNextStep(roadmap: RoadmapItem[], pack: SkillPack): NextStepGuidance | undefined {
  const complete = new Set(roadmap.filter((item) => item.status === "complete").map((item) => item.id));
  const item = roadmap.find((candidate) => candidate.status !== "complete" && candidate.prerequisiteIds.every((id) => complete.has(id)));
  if (!item) return undefined;
  return {
    item,
    resources: pack.resources.filter((resource) => resource.roadmapItemId === item.id),
    readiness: item.prerequisiteIds.length ? "ready" : "build-evidence",
    explanation: item.prerequisiteIds.length
      ? "Your roadmap prerequisites are complete, so this is the highest-leverage next step."
      : "This foundation unlocks several later skills and projects in your roadmap."
  };
}
