import type { Achievement } from "./domain";

export interface LinkedInDraft {
  achievementId: string;
  text: string;
  status: "draft";
  approvalRequired: true;
}

export function generateLinkedInDraft(achievement: Achievement): LinkedInDraft {
  const skills = achievement.skills.map((skill) => skill.skillId.replace(/-/g, " ")).slice(0, 4);
  const skillLine = skills.length ? ` It strengthened my knowledge of ${skills.join(", ")}.` : "";
  return { achievementId: achievement.id, status: "draft", approvalRequired: true, text: `I’m excited to share a new milestone in my professional journey: ${achievement.title}.${skillLine}\n\nEvery documented step represents consistent learning and hands-on practice. Looking forward to building on it.\n\n#CareerGrowth #Learning #${achievement.source.replace(/\s+/g, "")}` };
}
