import type { Achievement, SkillSnapshot } from "./domain";
import { deriveCareerAnalytics } from "./analytics";
import { generateMentorGuidance } from "./mentor";
import type { LearnerProfile, RoadmapItem } from "./roadmap";
import { deriveSemesterGuardrail, type SemesterContext } from "./semester";

export interface CareerTwin {
  goal: string;
  readiness: "starting" | "building-foundations" | "developing" | "career-ready";
  strengths: SkillSnapshot[];
  developingSkills: SkillSnapshot[];
  evidenceGaps: string[];
  portfolioStrength: number;
  interviewReadiness: number;
  nextAction?: { id: string; title: string; reason: string };
  assumptions: string[];
}

export function deriveCareerTwin(profile: LearnerProfile, roadmap: RoadmapItem[], achievements: Achievement[], skills: SkillSnapshot[], semesterContext?: SemesterContext): CareerTwin {
  const analytics = deriveCareerAnalytics(achievements, roadmap);
  const mentor = generateMentorGuidance(roadmap, skills, semesterContext ? deriveSemesterGuardrail(semesterContext) : undefined);
  const strengths = skills.filter((skill) => skill.score >= 45).slice(0, 4);
  const developingSkills = skills.filter((skill) => skill.score < 45).slice(0, 4);
  const portfolioStrength = Math.min(100, analytics.projects * 20 + analytics.verifiedEvidence * 8);
  const interviewReadiness = Math.min(100, Math.round((strengths.length * 15) + (analytics.projects * 15) + (analytics.roadmapCompletion * 0.3)));
  const readiness = analytics.roadmapCompletion >= 75 && portfolioStrength >= 40 ? "career-ready" : analytics.roadmapCompletion >= 35 ? "developing" : achievements.length ? "building-foundations" : "starting";
  return { goal: profile.goal, readiness, strengths, developingSkills, evidenceGaps: roadmap.filter((item) => item.status !== "complete").slice(0, 3).map((item) => item.title), portfolioStrength, interviewReadiness, nextAction: mentor.nextActionId ? { id: mentor.nextActionId, title: mentor.headline.replace("Focus on ", "").replace(" next.", ""), reason: mentor.explanation } : undefined, assumptions: ["Readiness is a planning signal derived from local evidence and roadmap completion.", "CareerOS does not estimate job-offer probability.", "Portfolio and interview signals improve when documented projects and verified evidence are added."] };
}
