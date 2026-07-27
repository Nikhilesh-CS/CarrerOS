import type { SkillSnapshot } from "./domain";
import { nextBestAction, type RoadmapItem } from "./roadmap";
import type { SemesterPlanGuardrail } from "./semester";

export interface MentorGuidance {
  headline: string;
  explanation: string;
  nextActionId?: string;
  weakSkills: string[];
}

export function generateMentorGuidance(roadmap: RoadmapItem[], skills: SkillSnapshot[], semesterGuardrail?: SemesterPlanGuardrail): MentorGuidance {
  const next = nextBestAction(roadmap);
  const weakSkills = skills.filter((skill) => skill.score < 45).map((skill) => skill.name).slice(0, 3);
  if (!next) return { headline: "Your current roadmap is complete.", explanation: "Review your evidence, choose a specialization, and let CareerOS create the next focused plan.", weakSkills };
  const foundations = next.prerequisiteIds.length ? "Its required roadmap foundations are complete." : "It is a foundation that unlocks later roadmap work.";
  const gap = weakSkills.length ? ` Keep strengthening ${weakSkills.join(", ")} with documented practice.` : " Your current evidence shows a balanced foundation for this step.";
  const semester = semesterGuardrail ? ` Semester plan: up to ${semesterGuardrail.maxCareerHours} career hours this week. ${semesterGuardrail.reason}` : "";
  return { headline: `Focus on ${next.title} next.`, explanation: `${foundations}${gap}${semester}`, nextActionId: next.id, weakSkills };
}
