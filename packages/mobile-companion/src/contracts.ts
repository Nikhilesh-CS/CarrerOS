import type { MentorGuidance, RoadmapItem, SkillSnapshot } from "../../core/src";
import type { Achievement, LearnerProfile } from "../../core/src";
import { careerScore, deriveCareerTwin, deriveSkills } from "../../core/src";

export interface CompanionSnapshot {
  generatedAt: string;
  careerScore: number;
  roadmap: Pick<RoadmapItem, "id" | "title" | "status" | "semester">[];
  skills: Pick<SkillSnapshot, "id" | "name" | "score" | "level">[];
  mentor: MentorGuidance;
}

export interface ApprovalRequest {
  id: string;
  type: "linkedin-draft" | "roadmap-review";
  title: string;
  requiresExplicitApproval: true;
}

export function createCompanionSnapshot(profile: LearnerProfile, roadmap: RoadmapItem[], achievements: Achievement[]): CompanionSnapshot {
  const skills = deriveSkills(achievements);
  const twin = deriveCareerTwin(profile, roadmap, achievements, skills);
  return { generatedAt: new Date().toISOString(), careerScore: careerScore(skills), roadmap: roadmap.map(({ id, title, status, semester }) => ({ id, title, status, semester })), skills: skills.map(({ id, name, score, level }) => ({ id, name, score, level })), mentor: { headline: twin.nextAction?.title ?? "Roadmap complete", explanation: twin.nextAction?.reason ?? "Choose a new specialization.", nextActionId: twin.nextAction?.id, weakSkills: twin.developingSkills.map((skill) => skill.name) } };
}
